"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { signText } from "@/lib/qorex";
import { walletError } from "@/lib/verdict-logic";
import { useQorex } from "./QorexProvider";

interface Ctx {
  address: string | null;
  /** True once the first check of the session cookie has finished. */
  ready: boolean;
  watching: ReadonlySet<string>;
  changed: number;
  busy: boolean;
  error: string | null;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;
  toggle: (rollupId: string) => Promise<void>;
  refresh: () => Promise<void>;
  clearChanged: () => Promise<void>;
}

const SessionContext = createContext<Ctx | null>(null);

/** Reads and discards a response body. An unread body leaves the request open in the browser. */
const drain = (r: Response) => r.text().then(() => undefined, () => undefined);

const json = (method: string, body?: unknown): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });

/** Sign-in with QoreX and the signed-in person's watchlist. The cookie is HttpOnly: the page only learns the address. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const q = useQorex();
  const [address, setAddress] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [watching, setWatching] = useState<ReadonlySet<string>>(new Set());
  const [changed, setChanged] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/v1/watchlist", { cache: "no-store" });
      if (!r.ok) {
        await drain(r);
        setWatching(new Set());
        setChanged(0);
        return r.status !== 401;
      }
      const j = (await r.json()) as { items: { rollupId: string }[]; changed: number };
      setWatching(new Set(j.items.map((i) => i.rollupId)));
      setChanged(j.changed);
      return true;
    } catch {
      return true;
    }
  }, []);

  // On first load: is there a valid session cookie? If so, fetch the list.
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await fetch("/api/auth/me", { cache: "no-store" });
        if (!live) return;
        if (r.ok) {
          setAddress(((await r.json()) as { address: string }).address);
          await load();
        } else await drain(r);
      } catch {
        /* offline: stay signed out */
      } finally {
        if (live) setReady(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [load]);

  // A different wallet account must not keep acting as the old one.
  useEffect(() => {
    if (address && q.status === "connected" && q.address && q.address !== address) {
      void fetch("/api/auth/logout", json("POST")).then(drain).finally(() => {
        setAddress(null);
        setWatching(new Set());
        setChanged(0);
      });
    }
  }, [address, q.address, q.status]);

  const signIn = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      const who = q.address ?? (await q.connect());
      if (!who) return false;
      const n = await fetch("/api/auth/nonce", json("POST", { address: who }));
      if (!n.ok) throw new Error(((await n.json().catch(() => ({}))) as { detail?: string }).detail ?? "Could not start sign-in.");
      const { message } = (await n.json()) as { message: string };
      const signature = await signText(who, message);
      const v = await fetch("/api/auth/verify", json("POST", { message, signature }));
      if (!v.ok) {
        const p = (await v.json().catch(() => ({}))) as { title?: string; detail?: string };
        throw new Error(p.detail ?? p.title ?? "Sign-in was refused.");
      }
      setAddress(who);
      await load();
      return true;
    } catch (e) {
      setError(walletError(e).message);
      return false;
    } finally {
      setBusy(false);
    }
  }, [q, load]);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", json("POST")).then(drain).catch(() => undefined);
    setAddress(null);
    setWatching(new Set());
    setChanged(0);
  }, []);

  const toggle = useCallback(
    async (rollupId: string) => {
      setError(null);
      if (!address && !(await signIn())) return;
      const on = watching.has(rollupId);
      // Optimistic, then settled by the server's answer.
      setWatching((cur) => {
        const next = new Set(cur);
        if (on) next.delete(rollupId);
        else next.add(rollupId);
        return next;
      });
      const r = await fetch(`/api/v1/watchlist/${rollupId}`, json(on ? "DELETE" : "PUT"));
      if (!r.ok) {
        const p = (await r.json().catch(() => ({}))) as { detail?: string; title?: string };
        setError(p.detail ?? p.title ?? "Could not update your watchlist.");
        if (r.status === 401) setAddress(null);
        await load();
      }
    },
    [address, signIn, watching, load],
  );

  const clearChanged = useCallback(async () => {
    const r = await fetch("/api/v1/watchlist/seen", json("POST"));
    await drain(r);
    if (r.ok) setChanged(0);
  }, []);

  const value = useMemo(() => ({ address, ready, watching, changed, busy, error, signIn, signOut, toggle, refresh: async () => void (await load()), clearChanged }), [address, ready, watching, changed, busy, error, signIn, signOut, toggle, load, clearChanged]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Ctx {
  const c = useContext(SessionContext);
  if (!c) throw new Error("useSession must be used inside SessionProvider");
  return c;
}
