/**
 * "Change one digit": flips the last hex digit of a receipt's anchored state root. Pure and tiny so the browser can do it
 * instantly; packages/core/src/receipt.ts has the same logic and a test pins the two together.
 */
export function tamperReceipt<T extends { stateRoot: string }>(receipt: T): { receipt: T; index: number; from: string; to: string } {
  const value = receipt.stateRoot;
  const index = value.length - 1;
  const from = value[index]!;
  const to = from === "0" ? "1" : "0";
  return { receipt: { ...receipt, stateRoot: value.slice(0, index) + to }, index, from, to };
}
