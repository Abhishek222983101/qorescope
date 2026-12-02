/** Chain constants. Source of truth: docs/03-SYSTEM/CANON.md §2. */
export const CHAIN_ID = "qorechain-diana" as const;
export const EVM_CHAIN_ID = 9800 as const;
export const DENOM = "uqor" as const;
export const UQOR_PER_QOR = 1_000_000n;

/** Written lowercase, as Solidity needs. */
export const PQC_VERIFY_PRECOMPILE = "0x0000000000000000000000000000000000000a01" as const;
export const PQC_KEY_STATUS_PRECOMPILE = "0x0000000000000000000000000000000000000a02" as const;

/** Prefix the wallet and the contract put in front of every signed message. */
export const MSG_DOMAIN = "qorechain-msg-v1|" as const;

export const ENDPOINTS = {
  rest: "https://api-testnet.qore.host",
  rpc: "https://rpc-testnet.qore.host",
  evm: "https://evm-testnet.qore.host",
  explorerTx: (hash: string) => `https://dashboard.qorechain.io/explorer/tx/${hash}`,
} as const;

export const METHOD_VERSION = "m1" as const;

export function uqorToQor(uqor: bigint | string | number): string {
  const v = BigInt(uqor);
  const whole = v / UQOR_PER_QOR;
  const frac = (v % UQOR_PER_QOR).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}
