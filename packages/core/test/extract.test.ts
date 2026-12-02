import { readFileSync } from "node:fs";
import { postedDataHash } from "@qorechain/rdk";
import { describe, expect, it } from "vitest";
import { extractDeposits, extractIncidents, extractPosted, extractSubmissions, extractWithdrawals, flattenMessages, pairs, stripDenom, type Json } from "../src";

const load = (n: string) => pairs(JSON.parse(readFileSync(new URL(`./fixtures/tx_${n}.json`, import.meta.url), "utf8")) as Json)[0]!;

describe("extract (real testnet transactions)", () => {
  it("unwraps authz MsgExec and finds the submit inside a challenge tx", () => {
    const p = load("MsgChallengeBatch");
    const types = flattenMessages(p).map((m) => m.msg["@type"]);
    expect(types).toEqual(["/qorechain.rdk.v1.MsgSubmitBatch", "/qorechain.rdk.v1.MsgChallengeBatch"]);
    const subs = extractSubmissions(p);
    expect(subs).toHaveLength(1);
    expect(subs[0]).toMatchObject({ rollupId: "bergwacht-1", batchIndex: 8, anchorSigned: false });
    expect(subs[0]!.sender).toBe("qor1ydnclwx5e88lsetuxfvku9ttejhxpys5h85h3x");
  });

  it("classifies a same-tx submit+challenge as a drill, with slash and reward", () => {
    const inc = extractIncidents(load("MsgChallengeBatch"));
    expect(inc).toHaveLength(1);
    expect(inc[0]).toMatchObject({
      rollupId: "bergwacht-1",
      batchIndex: 8,
      challengerKind: "drill",
      slashedUqor: "1000000000",
      rewardUqor: "500000000",
    });
  });

  it("reads a signed batch submission as anchorSigned", () => {
    const subs = extractSubmissions(load("MsgSubmitBatch"));
    expect(subs[0]).toMatchObject({ rollupId: "sealed-scouts-1", batchIndex: 3821, anchorSigned: true });
  });

  it("reads withdrawals and deposits from events", () => {
    expect(extractWithdrawals(load("MsgExecuteWithdrawal"))[0]).toMatchObject({ rollupId: "vigil-pay-1", batchIndex: 62, amountUqor: "20000" });
    expect(extractDeposits(load("MsgDepositToRollup"))[0]).toMatchObject({ rollupId: "turnstile-1", amountUqor: "1000000" });
  });

  it("reads an inbox post with its payload, sequence and hash", () => {
    const page = JSON.parse(readFileSync(new URL("./fixtures/tx_MsgPostRollupData.json", import.meta.url), "utf8")) as Json;
    const rows = pairs(page).flatMap(extractPosted);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ rollupId: "sealed-scouts-1", sequence: 40159, size: 84 });
    expect(rows[0]!.payload).toHaveLength(84);
    expect(rows[0]!.dataHash).toMatch(/^392e4b2e640858a548f4fe53302bfbcaaf77b369[0-9a-f]{24}$/);
    // Integrity: every archived payload hashes to the data_hash the chain recorded for it.
    for (const r of rows) expect(Buffer.from(postedDataHash(r.payload)).toString("hex")).toBe(r.dataHash);
  });

  it("ignores failed transactions", () => {
    const p = load("MsgSubmitBatch");
    p.response = { ...p.response, code: 11 };
    expect(extractSubmissions(p)).toEqual([]);
  });

  it("strips the denom", () => {
    expect(stripDenom("1000000000uqor")).toBe("1000000000");
    expect(stripDenom(null)).toBeNull();
  });
});
