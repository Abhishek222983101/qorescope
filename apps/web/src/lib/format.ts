/** "qor1v5npuskzym…q4k" style shortening for addresses and hashes. */
export function short(v: string, head = 10, tail = 6): string {
  return v.length <= head + tail + 1 ? v : `${v.slice(0, head)}…${v.slice(-tail)}`;
}
export const nf = new Intl.NumberFormat("en-US");
export function ago(iso: string | null, now = Date.now()): string {
  if (!iso) return "never";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 90) return `${s}s ago`;
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 172800) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}

/**
 * uqor → "686", "8.45", "0.0085". Exact integer arithmetic (no floats): whole QOR to 2 decimals, balances under 1 QOR
 * to 4 decimals, rounded half up. Anything under 0.00005 QOR says so instead of showing a misleading "0".
 */
export function formatQor(uqor: string | number | bigint): string {
  const v = BigInt(uqor);
  if (v === 0n) return "0";
  if (v >= 1_000_000n) {
    const cents = (v + 5_000n) / 10_000n;
    const frac = (cents % 100n).toString().padStart(2, "0").replace(/0+$/, "");
    return `${(cents / 100n).toLocaleString("en-US")}${frac ? `.${frac}` : ""}`;
  }
  const t = (v + 50n) / 100n;
  if (t === 0n) return "<0.0001";
  if (t >= 10_000n) return "1";
  return `0.${t.toString().padStart(4, "0").replace(/0+$/, "")}`;
}

/** Epoch seconds → "2 Dec 12:39 UTC". Pure string work, identical on server and client. */
export function utc(sec: number | null): string {
  if (sec === null) return "never";
  const d = new Date(sec * 1000);
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
  return `${d.getUTCDate()} ${m} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
}

/** Seconds → "3 h", "12 min", "2 days". */
export function span(sec: number): string {
  if (sec < 90) return `${Math.max(0, Math.round(sec))} s`;
  if (sec < 5400) return `${Math.round(sec / 60)} min`;
  if (sec < 172800) return `${Math.round(sec / 3600)} h`;
  return `${Math.round(sec / 86400)} days`;
}

export const REST_BASE = "https://api-testnet.qore.host";
export const explorerTx = (hash: string) => `https://dashboard.qorechain.io/explorer/tx/${hash}`;
