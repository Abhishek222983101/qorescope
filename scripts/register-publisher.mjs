// P5.1: registers the publisher's ML-DSA-87 key with proof of possession (MsgRegisterPQCKeyV2).
// Registration is the one message the chain accepts signed classically. Idempotent: does nothing if already registered.
import { buildRegisterPqcKeyMsg, fetchPqcStatus, signProofOfPossession } from "@qorechain/sdk";
import { NET, account, broadcast, explorerTx, recordEvidence } from "./lib.mjs";

const role = process.argv[2] ?? "publisher";
const acc = await account(role);
const pqc = await fetchPqcStatus({ rest: NET.rest, address: acc.cosmos });
if (pqc.registered) {
  console.log(`${role} already has a PQC key; nothing to do.`);
} else {
  const proofOfPossession = signProofOfPossession({ chainId: NET.chainId, account: acc.cosmos, keypair: acc.pqc });
  const msg = buildRegisterPqcKeyMsg(acc.cosmos, { pqcKeypair: acc.pqc, proofOfPossession });
  const hash = await broadcast(acc, "classical", [msg]);
  console.log(`registered ${role}: ${hash}\n${explorerTx(hash)}`);
  if (role === "publisher") recordEvidence({ id: "E-07", claim: "Publisher's ML-DSA-87 key registered with proof of possession (MsgRegisterPQCKeyV2)", address: acc.cosmos, tx: hash, link: explorerTx(hash) });
}
