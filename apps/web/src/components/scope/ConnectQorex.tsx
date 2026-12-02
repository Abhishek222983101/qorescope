"use client";

import { Wallet } from "lucide-react";
import { short } from "@/lib/format";
import { INSTALL_URL } from "@/lib/qorex";
import { useQorex } from "./QorexProvider";
import { useSession } from "./SessionProvider";

/** The header control: Connect when disconnected, the short address when connected. Install help only when it is needed. */
export function ConnectQorex() {
  const { status, address, error, connect, disconnect, hasWallet } = useQorex();
  const session = useSession();
  if (session.address) {
    return (
      <button type="button" onClick={() => void session.signOut().then(disconnect)} title={`Signed in as ${session.address}\nClick to sign out`} className="inline-flex h-8 items-center gap-2 rounded-md border border-hairline-strong px-2.5 font-mono text-[12px] hover:bg-muted">
        <span className="size-1.5 rounded-full bg-[var(--good)]" aria-hidden />
        {short(session.address, 8, 4)}
        <span className="sr-only">Signed in. Click to sign out.</span>
      </button>
    );
  }
  if (status === "connected" && address) {
    return (
      <button type="button" onClick={disconnect} title={`${address}\nClick to disconnect`} className="inline-flex h-8 items-center gap-2 rounded-md border border-hairline-strong px-2.5 font-mono text-[12px] hover:bg-muted">
        <span className="size-1.5 rounded-full bg-[var(--good)]" aria-hidden />
        {short(address, 8, 4)}
      </button>
    );
  }
  if (!hasWallet && !error) {
    return (
      <a href={INSTALL_URL} target="_blank" rel="noreferrer noopener" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline-strong px-2.5 text-[13px] hover:bg-muted" aria-label="Get QoreX (opens in a new tab)">
        <Wallet className="size-3.5" strokeWidth={1.75} aria-hidden /> Get QoreX
      </a>
    );
  }
  return (
    <button type="button" onClick={() => void connect()} disabled={status === "connecting"} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
      <Wallet className="size-3.5" strokeWidth={1.75} aria-hidden /> {status === "connecting" ? "Check QoreX…" : "Connect QoreX"}
    </button>
  );
}
