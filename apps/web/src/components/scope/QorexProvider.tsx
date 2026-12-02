"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { connect as qConnect, installed } from "@/lib/qorex";
import { walletError } from "@/lib/verdict-logic";

type Status = "idle" | "connecting" | "connected";
interface Ctx {
  status: Status;
  address: string | null;
  name: string | null;
  error: { kind: string; message: string } | null;
  connect: () => Promise<string | null>;
  disconnect: () => void;
  /** True only after mount: the wallet injects its object after the page loads. */
  hasWallet: boolean;
}

const QorexContext = createContext<Ctx | null>(null);

/** One shared connection to QoreX for the whole app. A site connection is remembered by the wallet, so Connect is one click. */
export function QorexProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("idle");
  const [address, setAddress] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState<Ctx["error"]>(null);
  const [hasWallet, setHasWallet] = useState(false);

  // The extension injects after load: look a few times, then stop.
  useEffect(() => {
    let tries = 0;
    const t = setInterval(() => {
      if (installed()) {
        setHasWallet(true);
        clearInterval(t);
      } else if (++tries > 20) clearInterval(t);
    }, 250);
    return () => clearInterval(t);
  }, []);

  // The wallet announces account and network changes; a changed account must not keep signing as the old one.
  useEffect(() => {
    const reset = () => {
      setStatus("idle");
      setAddress(null);
      setName(null);
    };
    window.addEventListener("qorex_keystorechange", reset);
    return () => window.removeEventListener("qorex_keystorechange", reset);
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    setStatus("connecting");
    try {
      const k = await qConnect();
      setAddress(k.address);
      setName(k.name);
      setStatus("connected");
      return k.address;
    } catch (e) {
      const w = walletError(e);
      setError({ kind: w.kind, message: w.message });
      setStatus("idle");
      return null;
    }
  }, []);

  const disconnect = useCallback(() => {
    setStatus("idle");
    setAddress(null);
    setName(null);
  }, []);

  const value = useMemo(() => ({ status, address, name, error, connect, disconnect, hasWallet }), [status, address, name, error, connect, disconnect, hasWallet]);
  return <QorexContext.Provider value={value}>{children}</QorexContext.Provider>;
}

export function useQorex(): Ctx {
  const c = useContext(QorexContext);
  if (!c) throw new Error("useQorex must be used inside QorexProvider");
  return c;
}
