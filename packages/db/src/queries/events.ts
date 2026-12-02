import { sql } from "drizzle-orm";
import type { Executor } from "./rate-input";

/** Something worth telling a person about: a rollup changed stage or grade, or the chain upheld a fraud challenge. */
export type EventRow =
  | { kind: "rating"; key: string; at: number; rollupId: string; from: { stage: string; grade: string | null; score: number }; to: { stage: string; grade: string | null; score: number } }
  | { kind: "incident"; key: string; at: number; rollupId: string; batchIndex: number | null; challenger: string; incidentKind: string; txHash: string; slashedUqor: string | null; secondsToCatch: number | null };

/** The newest events across all rollups, for the public feed. */
export async function recentEvents(db: Executor, limit = 50): Promise<EventRow[]> {
  const lim = Math.min(Math.max(limit, 1), 200);
  const [r, i] = await Promise.all([
    db.execute(sql`
      select id, rollup_id, extract(epoch from computed_at)::bigint at, stage, grade, score, pstage, pgrade, pscore from (
        select id, rollup_id, computed_at, stage, grade, score,
               lag(stage) over w pstage, lag(grade) over w pgrade, lag(score) over w pscore
        from ratings window w as (partition by rollup_id order by computed_at, id)) x
      where pstage is not null and (stage <> pstage or grade is distinct from pgrade)
      order by computed_at desc limit ${lim}`),
    db.execute(sql`select tx_hash, msg_index, rollup_id, batch_index, challenger, challenger_kind kind, extract(epoch from time)::bigint at, slashed_uqor::text slashed, seconds_to_catch from incidents order by time desc limit ${lim}`),
  ]);
  const out: EventRow[] = [
    ...(r.rows as Record<string, unknown>[]).map((x): EventRow => ({ kind: "rating", key: `rating:${x.id}`, at: Number(x.at), rollupId: String(x.rollup_id), from: { stage: String(x.pstage), grade: (x.pgrade as string | null) ?? null, score: Number(x.pscore) }, to: { stage: String(x.stage), grade: (x.grade as string | null) ?? null, score: Number(x.score) } })),
    ...(i.rows as Record<string, unknown>[]).map((x): EventRow => ({ kind: "incident", key: `incident:${x.tx_hash}:${x.msg_index}`, at: Number(x.at), rollupId: String(x.rollup_id), batchIndex: x.batch_index === null ? null : Number(x.batch_index), challenger: String(x.challenger), incidentKind: String(x.kind), txHash: String(x.tx_hash), slashedUqor: (x.slashed as string | null) ?? null, secondsToCatch: x.seconds_to_catch === null ? null : Number(x.seconds_to_catch) })),
  ];
  return out.sort((a, b) => b.at - a.at).slice(0, lim);
}

export interface PendingAlert {
  chatId: number;
  event: EventRow;
}

/**
 * Alerts that should go out now: for every linked chat, events about a rollup on that person's watchlist, that happened after
 * they linked (never a backlog), within the last day, and have not been sent to that chat yet.
 */
export async function pendingAlerts(db: Executor): Promise<PendingAlert[]> {
  const ratings = await db.execute(sql`
    select l.chat_id, x.id, x.rollup_id, extract(epoch from x.computed_at)::bigint at, x.stage, x.grade, x.score, x.pstage, x.pgrade, x.pscore
    from telegram_links l
    join watchlist w on w.address = l.address
    join (
      select id, rollup_id, computed_at, stage, grade, score,
             lag(stage) over w pstage, lag(grade) over w pgrade, lag(score) over w pscore
      from ratings window w as (partition by rollup_id order by computed_at, id)) x on x.rollup_id = w.rollup_id
    where x.pstage is not null and (x.stage <> x.pstage or x.grade is distinct from x.pgrade)
      and x.computed_at > l.linked_at and x.computed_at > now() - interval '1 day'
      and not exists (select 1 from alert_log a where a.chat_id = l.chat_id and a.event_key = 'rating:' || x.id)
    order by x.computed_at`);
  const incidents = await db.execute(sql`
    select l.chat_id, i.tx_hash, i.msg_index, i.rollup_id, i.batch_index, i.challenger, i.challenger_kind kind, extract(epoch from i.time)::bigint at, i.slashed_uqor::text slashed, i.seconds_to_catch
    from telegram_links l
    join watchlist w on w.address = l.address
    join incidents i on i.rollup_id = w.rollup_id
    where i.time > l.linked_at and i.time > now() - interval '1 day'
      and not exists (select 1 from alert_log a where a.chat_id = l.chat_id and a.event_key = 'incident:' || i.tx_hash || ':' || i.msg_index)
    order by i.time`);
  return [
    ...(ratings.rows as Record<string, unknown>[]).map((x): PendingAlert => ({ chatId: Number(x.chat_id), event: { kind: "rating", key: `rating:${x.id}`, at: Number(x.at), rollupId: String(x.rollup_id), from: { stage: String(x.pstage), grade: (x.pgrade as string | null) ?? null, score: Number(x.pscore) }, to: { stage: String(x.stage), grade: (x.grade as string | null) ?? null, score: Number(x.score) } } })),
    ...(incidents.rows as Record<string, unknown>[]).map((x): PendingAlert => ({ chatId: Number(x.chat_id), event: { kind: "incident", key: `incident:${x.tx_hash}:${x.msg_index}`, at: Number(x.at), rollupId: String(x.rollup_id), batchIndex: x.batch_index === null ? null : Number(x.batch_index), challenger: String(x.challenger), incidentKind: String(x.kind), txHash: String(x.tx_hash), slashedUqor: (x.slashed as string | null) ?? null, secondsToCatch: x.seconds_to_catch === null ? null : Number(x.seconds_to_catch) } })),
  ];
}

/** Claims an alert for a chat. True only the first time, so two overlapping runs cannot both send it. */
export async function claimAlert(db: Executor, chatId: number, eventKey: string): Promise<boolean> {
  const r = await db.execute(sql`insert into alert_log (chat_id, event_key) values (${chatId}, ${eventKey}) on conflict do nothing returning chat_id`);
  return r.rows.length === 1;
}
export async function releaseAlert(db: Executor, chatId: number, eventKey: string): Promise<void> {
  await db.execute(sql`delete from alert_log where chat_id = ${chatId} and event_key = ${eventKey}`);
}
