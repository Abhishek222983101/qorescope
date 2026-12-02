// P5.2: registers the publisher's ML-KEM-1024 encryption key (MsgRegisterKEMKey) via QoreSeal.
// The key pair is derived from the account's mnemonic (spec section 4), so it is recoverable and nothing extra is stored.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deriveSealKeys } from "@qorechain/qoreseal";
import { KEM_ALGORITHM_ML_KEM_1024, msg as sdkMsg, validateKemPublicKey } from "@qorechain/sdk";
import { KEYS_DIR, NET, account, broadcast, explorerTx, recordEvidence } from "./lib.mjs";

const role = process.argv[2] ?? "publisher";
const acc = await account(role);
const have = await fetch(`${NET.rest}/qorechain/pqc/v1/kem/${acc.cosmos}`).then((r) => r.json());
if (have.found !== false && have.key) {
  console.log(`${role} already has a KEM key; nothing to do.`);
} else {
  const mnemonic = JSON.parse(readFileSync(join(KEYS_DIR, `${role}.json`), "utf8")).mnemonic;
  const keys = deriveSealKeys({ mnemonic });
  // QoreSeal derives the key; the SDK message composer encodes it with the signer's own type registry.
  validateKemPublicKey(keys.mlkemPublicKey, KEM_ALGORITHM_ML_KEM_1024);
  const msg = sdkMsg.pqc.registerKemKey({ sender: acc.cosmos, algorithmId: KEM_ALGORITHM_ML_KEM_1024, publicKey: keys.mlkemPublicKey });
  const hash = await broadcast(acc, "hybrid", [msg]);
  console.log(`registered KEM key for ${role}: ${hash}\n${explorerTx(hash)}`);
  if (role === "publisher") recordEvidence({ id: "E-08", claim: "Publisher's ML-KEM-1024 key registered (MsgRegisterKEMKey, QoreSeal)", address: acc.cosmos, tx: hash, link: explorerTx(hash) });
}
