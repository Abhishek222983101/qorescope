/**
 * Verdict records: the draft → signed → paid → published state machine (docs/03-SYSTEM/SYSTEM-ARCHITECTURE.md §7.6).
 * Every transition is a guarded UPDATE (`where status = <expected>`), so two concurrent requests cannot both advance a draft.
 */
import { sql } from "drizzle-orm";
import type { Executor } from "./rate-input";

export type VerdictStatus = "draft" | "signed" | "paid" | "published" | "refused" | "expired";

export interface VerdictRow {
  id: string;
  rollupId: string;
  batchIndex: number;
  verdict: "VALID" | "INVALID";
  receiptHash: string;
  signerQor: string;
  signerEvm: string;
  nonce: number;
  issuedAt: number;
  expiresAt: number;
  text: string;
  signature: string | null;
  feeTxHash: string | null;
  evmTxHash: string | null;
  onchainId: string | null;
  blockNumber: number | null;
  status: VerdictStatus;
  refusal: string | null;
  source: string;
  createdAt: number;
  publishedAt: number | null;
}

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const SELECT = sql`id, rollup_id, batch_index, verdict, receipt_hash, signer_qor, signer_evm, nonce, issued_at, expires_at, text, signature,
  fee_tx_hash, evm_tx_hash, onchain_id, block_number, status, refusal, source, extract(epoch from created_at)::bigint created, extract(epoch from fee_confirmed_at)::bigint paid_at`;

function map(x: Record<string, unknown>): VerdictRow {
  return {
    id: String(x.id),
    rollupId: String(x.rollup_id),
    batchIndex: Number(x.batch_index),
    verdict: x.verdict as "VALID" | "INVALID",
    receiptHash: String(x.receipt_hash),
    signerQor: String(x.signer_qor),
    signerEvm: String(x.signer_evm),
    nonce: Number(x.nonce),
    issuedAt: Number(x.issued_at),
    expiresAt: Number(x.expires_at),
    text: String(x.text),
    signature: (x.signature as string | null) ?? null,
    feeTxHash: (x.fee_tx_hash as string | null) ?? null,
    evmTxHash: (x.evm_tx_hash as string | null) ?? null,
    onchainId: (x.onchain_id as string | null) ?? null,
    blockNumber: num(x.block_number),
    status: x.status as VerdictStatus,
    refusal: (x.refusal as string | null) ?? null,
    source: String(x.source),
    createdAt: Number(x.created),
    publishedAt: num(x.paid_at),
  };
}

export async function insertDraft(db: Executor, d: Pick<VerdictRow, "rollupId" | "batchIndex" | "verdict" | "receiptHash" | "signerQor" | "signerEvm" | "nonce" | "issuedAt" | "expiresAt" | "text">): Promise<string> {
  const res = await db.execute(sql`
    insert into verdicts (rollup_id, batch_index, verdict, receipt_hash, signer_qor, signer_evm, nonce, issued_at, expires_at, text, status, source)
    values (${d.rollupId}, ${d.batchIndex}::int, ${d.verdict}, ${d.receiptHash}, ${d.signerQor}, ${d.signerEvm}, ${d.nonce}::bigint, ${d.issuedAt}::bigint, ${d.expiresAt}::bigint, ${d.text}, 'draft', 'user')
    returning id`);
  return String((res.rows as { id: string }[])[0]!.id);
}

export async function getVerdict(db: Executor, id: string): Promise<VerdictRow | null> {
  const res = await db.execute(sql`select ${SELECT} from verdicts where id = ${id}::uuid`);
  const x = (res.rows as Record<string, unknown>[])[0];
  return x ? map(x) : null;
}

/** draft → signed. Returns false if the draft was not in `draft` (already advanced, expired or refused). */
export async function markSigned(db: Executor, id: string, signatureHex: string): Promise<boolean> {
  const res = await db.execute(sql`update verdicts set status = 'signed', signature = ${signatureHex}, sig_verified_at = now() where id = ${id}::uuid and status = 'draft' returning id`);
  return res.rows.length === 1;
}

/** signed → paid, recording the fee transaction. Throws `fee-reused` when another verdict already used that hash. */
export async function markPaid(db: Executor, id: string, feeTxHash: string): Promise<boolean> {
  try {
    const res = await db.execute(sql`update verdicts set status = 'paid', fee_tx_hash = ${feeTxHash}, fee_confirmed_at = now() where id = ${id}::uuid and status = 'signed' returning id`);
    return res.rows.length === 1;
  } catch (e) {
    if (/verdicts_fee_tx_uq|duplicate key/i.test(String((e as Error)?.message) + String((e as { cause?: unknown })?.cause))) throw new Error("fee-reused");
    throw e;
  }
}

export async function markPublished(db: Executor, id: string, p: { evmTxHash: string; onchainId: string; blockNumber: number }): Promise<boolean> {
  const res = await db.execute(sql`update verdicts set status = 'published', evm_tx_hash = ${p.evmTxHash}, onchain_id = ${p.onchainId}, block_number = ${p.blockNumber}::bigint where id = ${id}::uuid and status = 'paid' returning id`);
  return res.rows.length === 1;
}

export async function markRefused(db: Executor, id: string, refusal: string): Promise<void> {
  await db.execute(sql`update verdicts set status = 'refused', refusal = ${refusal} where id = ${id}::uuid and status in ('draft','signed','paid')`);
}

export async function markExpired(db: Executor, id: string): Promise<void> {
  await db.execute(sql`update verdicts set status = 'expired' where id = ${id}::uuid and status in ('draft','signed')`);
}

/** Verdicts the relayer has put on chain since 00:00 UTC (for the daily cap). */
export async function relayedToday(db: Executor): Promise<number> {
  const res = await db.execute(sql`select count(*)::int n from verdicts where evm_tx_hash is not null and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'`);
  return Number((res.rows as { n: number }[])[0]?.n ?? 0);
}

export async function publishedFor(db: Executor, rollupId: string, batch: number, signerEvm: string): Promise<boolean> {
  const res = await db.execute(sql`select 1 from verdicts where rollup_id = ${rollupId} and batch_index = ${batch}::int and signer_evm = ${signerEvm} and status = 'published' limit 1`);
  return res.rows.length > 0;
}

export interface FeedItem extends VerdictRow {}

/** Published verdicts, newest first. `before` is a created-at epoch for keyset paging. */
export async function verdictFeed(db: Executor, o: { rollupId?: string; before?: number; limit?: number } = {}): Promise<{ items: FeedItem[]; next: number | null }> {
  const limit = Math.min(Math.max(o.limit ?? 30, 1), 100);
  const rid = o.rollupId ?? null;
  const before = o.before ?? null;
  const res = await db.execute(sql`
    select ${SELECT} from verdicts
    where status = 'published' and (${rid}::text is null or rollup_id = ${rid}::text) and (${before}::bigint is null or extract(epoch from created_at)::bigint < ${before}::bigint)
    order by created_at desc, id limit ${limit + 1}`);
  const rows = (res.rows as Record<string, unknown>[]).map(map);
  const more = rows.length > limit;
  const items = more ? rows.slice(0, limit) : rows;
  return { items, next: more ? items[items.length - 1]!.createdAt : null };
}

export async function verdictCounts(db: Executor): Promise<{ published: number; valid: number; invalid: number; signers: number }> {
  const res = await db.execute(sql`select count(*)::int n, (count(*) filter (where verdict = 'VALID'))::int v, (count(*) filter (where verdict = 'INVALID'))::int i, count(distinct signer_evm)::int s from verdicts where status = 'published'`);
  const x = (res.rows as Record<string, number>[])[0] ?? { n: 0, v: 0, i: 0, s: 0 };
  return { published: x.n ?? 0, valid: x.v ?? 0, invalid: x.i ?? 0, signers: x.s ?? 0 };
}

export async function upsertUser(db: Executor, address: string, evm: string, pqcRegistered: boolean | null): Promise<void> {
  await db.execute(sql`insert into users (address, evm, pqc_registered) values (${address}, ${evm}, ${pqcRegistered}) on conflict (address) do update set last_seen = now(), evm = excluded.evm, pqc_registered = coalesce(excluded.pqc_registered, users.pqc_registered)`);
}
