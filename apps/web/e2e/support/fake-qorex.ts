/**
 * A stand-in for the QoreX wallet for tests. It speaks the same `window.qorex.native` API, but behind it real keys sign real
 * messages and send real hybrid (secp256k1 + ML-DSA-87) transactions to the testnet from Node. That exercises the whole path
 * (UI, API, signature check against the on-chain key, fee check, relayer, contract) without a human clicking in a wallet.
 *
 * TEST ONLY. It uses the publisher account from $QS_KEYS_DIR/publisher.json as the "user", and refuses to run without it.
 * The real wallet is checked by hand (docs/04-DELIVERY/BUILD-PLAN.md P7.4).
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { StargateClient } from "@cosmjs/stargate";
import { classicalKeyFromPrivate, signMessage } from "@qorechain/qoresign";
import { EthNativeSigner, deriveUnifiedAccount, type UnifiedAccount } from "@qorechain/sdk";
import type { Page } from "@playwright/test";
import { MsgSend } from "cosmjs-types/cosmos/bank/v1beta1/tx";

const REST = "https://api-testnet.qore.host";
const RPC = "https://rpc-testnet.qore.host";
const CHAIN = "qorechain-diana";

import { existsSync } from "node:fs";
export const haveTestAccount = () => existsSync(join(process.env.QS_KEYS_DIR ?? join(homedir(), ".config", "qorescope"), "publisher.json"));
export const chainTestsEnabled = () => process.env.E2E_CHAIN === "1";

export async function loadTestAccount(): Promise<UnifiedAccount> {
  const file = join(process.env.QS_KEYS_DIR ?? join(homedir(), ".config", "qorescope"), "publisher.json");
  const j = JSON.parse(readFileSync(file, "utf8")) as { mnemonic: string };
  return deriveUnifiedAccount(j.mnemonic, 0);
}

const hexToBytes = (h: string) => Uint8Array.from(Buffer.from(h.replace(/^0x/, ""), "hex"));

export interface FakeWalletLog {
  calls: string[];
}

/** Installs `window.qorex.native` in the page, backed by `acc`. Returns a log of the wallet calls the page made. */
export async function installFakeQorex(page: Page, acc: UnifiedAccount): Promise<FakeWalletLog> {
  const log: FakeWalletLog = { calls: [] };
  await page.exposeFunction("__qs_getKey", async () => {
    log.calls.push("getKey");
    return { bech32Address: acc.cosmos, name: "e2e account", algo: "ethsecp256k1" };
  });
  await page.exposeFunction("__qs_signArbitrary", async (chainId: string, signer: string, data: string) => {
    log.calls.push("signArbitrary");
    if (chainId !== CHAIN) throw Object.assign(new Error(`QoreX: unsupported chain ${chainId}`), { code: 4902 });
    if (signer !== acc.cosmos) throw Object.assign(new Error("QoreX: unknown account"), { code: 4100 });
    return signMessage({ chainId, signer, data, classicalKey: classicalKeyFromPrivate(hexToBytes(acc.privateKey), "eth_secp256k1"), pqKey: { secretKey: acc.pqc.secretKey } });
  });
  await page.exposeFunction("__qs_signAndBroadcast", async (req: { chainId: string; memo?: string; gasLimit?: number; messages: { typeUrl: string; value: number[] }[] }) => {
    log.calls.push("signAndBroadcast");
    if (req.chainId !== CHAIN) throw Object.assign(new Error(`QoreX: chainId ${req.chainId} must equal the wallet's active network ${CHAIN}`), { code: 4100 });
    const messages = req.messages.map((m) => {
      if (m.typeUrl !== "/cosmos.bank.v1beta1.MsgSend") throw new Error(`QoreX cannot show what ${m.typeUrl} does, so it will not sign it`);
      return { typeUrl: m.typeUrl, value: MsgSend.decode(Uint8Array.from(m.value)) };
    });
    const a = (await fetch(`${REST}/cosmos/auth/v1beta1/accounts/${acc.cosmos}`).then((r) => r.json())) as { account: { base_account?: Record<string, string> } & Record<string, string> };
    const base = a.account.base_account ?? a.account;
    const signer = new EthNativeSigner(acc, { signMode: "hybrid", rest: REST });
    const transport = await StargateClient.connect(RPC);
    try {
      const res = await signer.signAndBroadcast(transport, {
        chainId: CHAIN,
        accountNumber: BigInt(base.account_number ?? "0"),
        sequence: BigInt(base.sequence ?? "0"),
        fee: { amount: [{ denom: "uqor", amount: "100000" }], gas: String(req.gasLimit ?? 400_000) },
        messages,
        memo: req.memo,
      });
      return { txHash: res.transactionHash, code: 0, shield: "shielded" };
    } finally {
      transport.disconnect();
    }
  });
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown> & { __qs_getKey: () => Promise<unknown>; __qs_signArbitrary: (c: string, s: string, d: string) => Promise<unknown>; __qs_signAndBroadcast: (r: unknown) => Promise<unknown> };
    w.qorex = {
      native: {
        isQoreX: true,
        capabilities: ["signAndBroadcast", "signArbitrary"],
        enable: async () => null,
        getKey: () => w.__qs_getKey(),
        signArbitrary: (c: string, s: string, d: string) => w.__qs_signArbitrary(c, s, d),
        signAndBroadcast: (r: { messages: { typeUrl: string; value: Uint8Array }[] }) => w.__qs_signAndBroadcast({ ...r, messages: r.messages.map((m) => ({ typeUrl: m.typeUrl, value: Array.from(m.value) })) }),
      },
    };
  });
  return log;
}
