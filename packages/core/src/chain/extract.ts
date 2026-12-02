/**
 * Pure extraction of RDK activity from `/cosmos/tx/v1beta1/txs` search results.
 * Messages can be wrapped in authz `MsgExec`; events are the reliable source for outcomes.
 * Event and message shapes observed 2 Dec 2026 (see test/fixtures).
 */

export type Json = Record<string, unknown>;

export interface TxPair {
  response: Json; // tx_responses[i]
  tx: Json | undefined; // txs[i] (decoded tx), may be missing
}

export interface Submission {
  txHash: string;
  msgIndex: number;
  rollupId: string;
  batchIndex: number;
  sequencer: string;
  /** Account that signed the transaction: the sequencer, or an authz grantee acting for it. */
  sender: string;
  height: number;
  time: Date;
  txCount: number | null;
  /** The batch message carried an ML-DSA anchor signature. */
  anchorSigned: boolean;
}

export type ChallengerKind = "independent" | "operator" | "drill";

export interface IncidentRow {
  txHash: string;
  msgIndex: number;
  rollupId: string;
  batchIndex: number | null;
  challenger: string;
  submitter: string | null;
  height: number;
  time: Date;
  slashedUqor: string | null;
  rewardUqor: string | null;
  /** operator: challenger is the submitter. drill: the same tx also submitted that batch. */
  challengerKind: ChallengerKind;
}

export interface WithdrawalRow {
  txHash: string;
  msgIndex: number;
  rollupId: string;
  batchIndex: number | null;
  recipient: string | null;
  amountUqor: string;
  height: number;
  time: Date;
}

export interface DepositRow {
  txHash: string;
  msgIndex: number;
  rollupId: string;
  depositor: string | null;
  amountUqor: string;
  height: number;
  time: Date;
}

const asObj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const s = (v: unknown): string | null => (typeof v === "string" ? v : typeof v === "number" ? String(v) : null);

/** "1000000000uqor" → "1000000000". */
export function stripDenom(v: string | null): string | null {
  if (!v) return null;
  const m = /^(\d+)/.exec(v);
  return m ? m[1]! : null;
}

export function txMeta(p: TxPair): { hash: string; height: number; time: Date; ok: boolean } {
  const r = p.response;
  return { hash: String(r.txhash), height: Number(r.height), time: new Date(String(r.timestamp)), ok: Number(r.code ?? 0) === 0 };
}

/** Flatten messages, unwrapping `/cosmos.authz.v1beta1.MsgExec`. Each keeps who signed the tx. */
export function flattenMessages(p: TxPair): { msg: Json; index: number; execGrantee: string | null }[] {
  const body = asObj(p.tx ? p.tx.body : asObj(asObj(p.response.tx).body));
  const out: { msg: Json; index: number; execGrantee: string | null }[] = [];
  let i = 0;
  for (const m of asArr(body.messages)) {
    const o = asObj(m);
    if (o["@type"] === "/cosmos.authz.v1beta1.MsgExec") {
      const grantee = s(o.grantee);
      for (const inner of asArr(o.msgs)) out.push({ msg: asObj(inner), index: i++, execGrantee: grantee });
    } else {
      out.push({ msg: o, index: i++, execGrantee: null });
    }
  }
  return out;
}

export function eventsOf(p: TxPair, type: string): Record<string, string>[] {
  const out: Record<string, string>[] = [];
  for (const e of asArr(p.response.events)) {
    const o = asObj(e);
    if (o.type !== type) continue;
    const attrs: Record<string, string> = {};
    for (const a of asArr(o.attributes)) {
      const ao = asObj(a);
      if (typeof ao.key === "string") attrs[ao.key] = typeof ao.value === "string" ? ao.value : "";
    }
    out.push(attrs);
  }
  return out;
}

const RDK = "/qorechain.rdk.v1.";

export function extractSubmissions(p: TxPair): Submission[] {
  const m = txMeta(p);
  if (!m.ok) return [];
  const out: Submission[] = [];
  for (const { msg, index, execGrantee } of flattenMessages(p)) {
    if (msg["@type"] !== RDK + "MsgSubmitBatch") continue;
    const rollupId = s(msg.rollup_id);
    const bi = s(msg.batch_index);
    if (!rollupId || bi === null) continue;
    const sequencer = s(msg.sequencer) ?? "";
    out.push({
      txHash: m.hash,
      msgIndex: index,
      rollupId,
      batchIndex: Number(bi),
      sequencer,
      sender: execGrantee ?? sequencer,
      height: m.height,
      time: m.time,
      txCount: s(msg.tx_count) === null ? null : Number(s(msg.tx_count)),
      anchorSigned: typeof msg.anchor_signature === "string" && msg.anchor_signature.length > 0,
    });
  }
  return out;
}

export function extractIncidents(p: TxPair): IncidentRow[] {
  const m = txMeta(p);
  if (!m.ok) return [];
  const submitted = new Set(
    flattenMessages(p)
      .filter((x) => x.msg["@type"] === RDK + "MsgSubmitBatch")
      .map((x) => `${s(x.msg.rollup_id)}#${s(x.msg.batch_index)}`),
  );
  return eventsOf(p, "rdk_fraud_upheld").map((e, i) => {
    const rollupId = e.rollup_id ?? "";
    const batchIndex = e.batch_index === undefined ? null : Number(e.batch_index);
    const challenger = e.challenger ?? "";
    const submitter = e.submitter ?? null;
    const kind: ChallengerKind = submitted.has(`${rollupId}#${e.batch_index}`)
      ? "drill"
      : submitter !== null && submitter === challenger
        ? "operator"
        : "independent";
    return {
      txHash: m.hash,
      msgIndex: Number(e.msg_index ?? i),
      rollupId,
      batchIndex,
      challenger,
      submitter,
      height: m.height,
      time: m.time,
      slashedUqor: stripDenom(e.slashed ?? null),
      rewardUqor: stripDenom(e.challenger_reward ?? null),
      challengerKind: kind,
    };
  });
}

export function extractWithdrawals(p: TxPair): WithdrawalRow[] {
  const m = txMeta(p);
  if (!m.ok) return [];
  return eventsOf(p, "rdk_withdrawal_executed").map((e, i) => ({
    txHash: m.hash,
    msgIndex: Number(e.msg_index ?? i),
    rollupId: e.rollup_id ?? "",
    batchIndex: e.batch_index === undefined ? null : Number(e.batch_index),
    recipient: e.recipient ?? null,
    amountUqor: stripDenom(e.amount ?? null) ?? "0",
    height: m.height,
    time: m.time,
  }));
}

export function extractDeposits(p: TxPair): DepositRow[] {
  const m = txMeta(p);
  if (!m.ok) return [];
  return eventsOf(p, "rdk_rollup_deposit").map((e, i) => ({
    txHash: m.hash,
    msgIndex: Number(e.msg_index ?? i),
    rollupId: e.rollup_id ?? "",
    depositor: e.depositor ?? null,
    amountUqor: stripDenom(e.amount ?? null) ?? "0",
    height: m.height,
    time: m.time,
  }));
}

export interface PostedRow {
  rollupId: string;
  /** The rollup's inbox sequence number (unique per rollup). Stored in `posted_data.idx`. */
  sequence: number;
  height: number;
  poster: string;
  payload: Buffer;
  dataHash: string | null;
  size: number;
}

/**
 * Inbox posts (`MsgPostRollupData`) with their payload bytes. QoreChain prunes this data after about 10 days,
 * so Qorescope keeps its own copy: it is what a later replay of a batch needs. Messages pair with `rdk_data_posted`
 * events in order (the event carries the inbox sequence and the data hash).
 */
export function extractPosted(p: TxPair): PostedRow[] {
  const m = txMeta(p);
  if (!m.ok) return [];
  const msgs = flattenMessages(p).filter((x) => x.msg["@type"] === RDK + "MsgPostRollupData");
  const events = eventsOf(p, "rdk_data_posted");
  const out: PostedRow[] = [];
  msgs.forEach(({ msg }, i) => {
    const ev = events[i];
    const data = s(msg.data);
    const rollupId = s(msg.rollup_id);
    if (!ev || data === null || !rollupId || ev.sequence === undefined) return;
    const payload = Buffer.from(data, "base64");
    out.push({
      rollupId,
      sequence: Number(ev.sequence),
      height: m.height,
      poster: s(msg.poster) ?? ev.poster ?? "",
      payload,
      dataHash: ev.data_hash ?? null,
      size: payload.length,
    });
  });
  return out;
}

/** Pair `tx_responses[i]` with `txs[i]` from a search page. */
export function pairs(page: Json): TxPair[] {
  const responses = asArr(page.tx_responses).map(asObj);
  const txs = asArr(page.txs).map(asObj);
  return responses.map((response, i) => ({ response, tx: txs[i] }));
}
