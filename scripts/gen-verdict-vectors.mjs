// Writes packages/core/fixtures/verdict-vectors.json: the TypeScript side's answer for a set of inputs.
// The Solidity tests (contracts/test/Attestations.t.sol) must reproduce every text and byte string exactly.
import { writeFileSync } from "node:fs";
import { signedBytes, verdictText } from "@qorescope/core";

const zero = "0x" + "00".repeat(32);
const cases = [
  { rollupId: "bergwacht-1", batch: "5", verdict: "VALID", receiptHash: "0x" + "ab".repeat(32), signer: "0x31063c6d94351bd3be58d4dc84f4c5cd5a75feb2", nonce: "0", issuedAt: "1796216998", expiresAt: "1796217598" },
  { rollupId: "wicketgate-pay", batch: "1", verdict: "INVALID", receiptHash: "0x" + "01234567".repeat(8), signer: "0x1295aeb490596d39c7ffdd23265b497d9d79d17b", nonce: "3", issuedAt: "1796300000", expiresAt: "1796300600" },
  { rollupId: "a", batch: "0", verdict: "VALID", receiptHash: zero, signer: "0x" + "00".repeat(20), nonce: "0", issuedAt: "0", expiresAt: "0" },
  { rollupId: "9".repeat(64), batch: "18446744073709551615", verdict: "INVALID", receiptHash: "0x" + "ff".repeat(32), signer: "0x" + "ff".repeat(20), nonce: "18446744073709551615", issuedAt: "18446744073709551615", expiresAt: "18446744073709551615" },
  { rollupId: "rdk-v328-e2e-mwd5v89d", batch: "10", verdict: "VALID", receiptHash: "0x" + "0f".repeat(32), signer: "0x" + "a0".repeat(20), nonce: "10", issuedAt: "1000000000", expiresAt: "1000000600" },
];
const out = cases.map((c) => {
  const f = { ...c, batch: BigInt(c.batch), nonce: BigInt(c.nonce), issuedAt: BigInt(c.issuedAt), expiresAt: BigInt(c.expiresAt) };
  const text = verdictText(f);
  return { ...c, text, signedHex: "0x" + Buffer.from(signedBytes(text)).toString("hex") };
});
writeFileSync(new URL("../packages/core/fixtures/verdict-vectors.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(`wrote ${out.length} vectors`);
