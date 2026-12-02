import { createRdkClient, type RdkClient } from "@qorechain/rdk";
import { ENDPOINTS } from "../constants";
import { createThrottledFetch, type ThrottledFetch, type ThrottleOptions } from "./throttle";
import { AnchorSchema, BatchSchema, RollupSchema, type Anchor, type Batch, type Rollup } from "./types";
import { pairs, type Json, type TxPair } from "./extract";

export class RestHttpError extends Error {
  constructor(public status: number, public path: string) {
    super(`REST ${path} → HTTP ${status}`);
  }
}

export type WithRaw<T> = T & { raw: unknown };

export interface Chain {
  fetch: ThrottledFetch;
  /** RDK client sharing the same throttled fetch (receipts, replay). Reads the layer's FULL anchor history. */
  rdk: RdkClient;
  /** RDK client whose `/anchors/{layer}` read is answered with just the latest anchor (cheap; enough for the newest batch). */
  rdkLatest: RdkClient;
  getJson(path: string, params?: Record<string, string | number>): Promise<Json>;
  listRollups(): Promise<WithRaw<Rollup>[]>;
  getRollup(id: string): Promise<Rollup>;
  /** All batches from `startIndex` on, following `next_index`. */
  listBatches(id: string, startIndex?: number): Promise<WithRaw<Batch>[]>;
  getLatestAnchor(layerId: string): Promise<Anchor | null>;
  getPqcAccount(address: string): Promise<Json | null>;
  getKemKey(address: string): Promise<Json | null>;
  /** PQC key status of an account; `found` is false for accounts that never registered (the REST answers 200 with found:false). */
  getPqcStatus(address: string): Promise<{ registered: boolean; possessionProven: boolean; algorithm: string | null }>;
  hasKemKey(address: string): Promise<boolean>;
  getBalanceUqor(address: string): Promise<string>;
  latestHeight(): Promise<number>;
  /** Same search, one page at a time (oldest first), so callers can store progress as they go. */
  iterateTxs(query: string, opts?: { fromHeight?: number; pageLimit?: number; maxPages?: number }): AsyncGenerator<TxPair[]>;
  /** Transactions matching a Tendermint event query, oldest first, from `fromHeight`. */
  searchTxs(query: string, opts?: { fromHeight?: number; maxPages?: number; pageLimit?: number }): Promise<TxPair[]>;
}

export function createChain(opts: ThrottleOptions & { baseUrl?: string } = {}): Chain {
  const base = (opts.baseUrl ?? ENDPOINTS.rest).replace(/\/$/, "");
  const f = createThrottledFetch(opts);
  const rdk = createRdkClient({ network: "testnet", fetch: f as never });
  /** Rewrites `/multilayer/v1/anchors/<layer>` (every anchor, tens of MB for big layers) to `/anchor/<layer>` (latest only). */
  const latestOnly = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const m = /\/qorechain\/multilayer\/v1\/anchors\/([^/?]+)/.exec(url);
    if (!m) return f(input, init);
    const res = await f(url.replace("/multilayer/v1/anchors/", "/multilayer/v1/anchor/"), init);
    if (!res.ok) return res;
    const body = (await res.json()) as Record<string, unknown>;
    return new Response(JSON.stringify({ anchors: [body.anchor ?? body] }), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const rdkLatest = createRdkClient({ network: "testnet", fetch: latestOnly as never });

  async function getJson(path: string, params?: Record<string, string | number>): Promise<Json> {
    const qs = params ? "?" + new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString() : "";
    const res = await f(`${base}${path}${qs}`, { headers: { accept: "application/json" } });
    if (!res.ok) throw new RestHttpError(res.status, path);
    return (await res.json()) as Json;
  }
  async function getOrNull(path: string): Promise<Json | null> {
    try {
      return await getJson(path);
    } catch (e) {
      if (e instanceof RestHttpError && (e.status === 404 || e.status === 501 || e.status === 400)) return null;
      throw e;
    }
  }

  return {
    fetch: f,
    rdk,
    rdkLatest,
    getJson,
    async listRollups() {
      const body = await getJson("/qorechain/rdk/v1/rollups");
      return ((body.rollups as unknown[]) ?? []).map((r) => ({ ...RollupSchema.parse(r), raw: r }));
    },
    async getRollup(id) {
      const body = await getJson(`/qorechain/rdk/v1/rollup/${encodeURIComponent(id)}`);
      return RollupSchema.parse(body.rollup ?? body);
    },
    async listBatches(id, startIndex) {
      const out: WithRaw<Batch>[] = [];
      let start = startIndex;
      for (let page = 0; page < 10_000; page++) {
        const params: Record<string, string | number> = { limit: 100 };
        if (start !== undefined) params.start_index = start;
        const body = await getJson(`/qorechain/rdk/v1/batches/${encodeURIComponent(id)}`, params);
        const items = ((body.batches as unknown[]) ?? []).map((b) => ({ ...BatchSchema.parse(b), raw: b }));
        out.push(...items);
        const next = Number(body.next_index ?? 0);
        if (!next || items.length === 0) break;
        start = next;
      }
      return out;
    },
    async getLatestAnchor(layerId) {
      const body = await getOrNull(`/qorechain/multilayer/v1/anchor/${encodeURIComponent(layerId)}`);
      if (!body) return null;
      const a = (body.anchor ?? body) as unknown;
      return AnchorSchema.safeParse(a).data ?? null;
    },
    getPqcAccount: (address) => getOrNull(`/qorechain/pqc/v1/account/${encodeURIComponent(address)}`),
    getKemKey: (address) => getOrNull(`/qorechain/pqc/v1/kem/${encodeURIComponent(address)}`),
    async getPqcStatus(address) {
      const body = await getOrNull(`/qorechain/pqc/v1/account/${encodeURIComponent(address)}`);
      const a = (body?.account ?? null) as Json | null;
      if (!a) return { registered: false, possessionProven: false, algorithm: null };
      return { registered: true, possessionProven: a.possession_proven === true, algorithm: typeof a.algorithm_name === "string" ? a.algorithm_name : null };
    },
    async hasKemKey(address) {
      const body = await getOrNull(`/qorechain/pqc/v1/kem/${encodeURIComponent(address)}`);
      return Boolean(body && body.found !== false && body.key);
    },
    async getBalanceUqor(address) {
      const body = await getJson(`/cosmos/bank/v1beta1/balances/${encodeURIComponent(address)}/by_denom`, { denom: "uqor" });
      return String((body.balance as Json | undefined)?.amount ?? "0");
    },
    async latestHeight() {
      const body = await getJson("/cosmos/base/node/v1beta1/status");
      const h = Number(body.height);
      if (!Number.isFinite(h) || h <= 0) throw new Error("node did not report its height");
      return h;
    },
    async *iterateTxs(query, o = {}) {
      const limit = o.pageLimit ?? 100;
      const maxPages = o.maxPages ?? 2000;
      const q = o.fromHeight ? `${query} AND tx.height>=${o.fromHeight}` : query;
      let seen = 0;
      for (let page = 1; page <= maxPages; page++) {
        const body = await getJson("/cosmos/tx/v1beta1/txs", { query: q, page, limit, order_by: "ORDER_BY_ASC" });
        const got = pairs(body);
        if (got.length) yield got;
        seen += got.length;
        const total = Number(body.total ?? 0);
        if (got.length < limit || (total > 0 && seen >= total)) return;
      }
      // Never report a truncated read as complete: callers advance a cursor on completion, and a silent cut-off would skip data for good.
      throw new Error(`transaction search was cut off after ${maxPages} pages; raise maxPages or narrow the height range`);
    },
    async searchTxs(query, o = {}) {
      const out: TxPair[] = [];
      for await (const page of this.iterateTxs(query, { fromHeight: o.fromHeight, pageLimit: o.pageLimit, maxPages: o.maxPages })) out.push(...page);
      return out;
    },
  };
}
