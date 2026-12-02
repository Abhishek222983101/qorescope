"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Check, Send } from "lucide-react";

interface Status {
  enabled: boolean;
  bot: string | null;
  linked: boolean;
}

const drain = (r: Response) => r.text().then(() => undefined, () => undefined);

/** Connect or disconnect Telegram alerts for the signed-in person. Opens the bot with a single-use link, then waits for it. */
export function TelegramCard() {
  const [s, setS] = useState<Status | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/v1/telegram", { cache: "no-store" });
      if (!r.ok) {
        await drain(r);
        return null;
      }
      const j = (await r.json()) as Status;
      setS(j);
      return j;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await fetch("/api/v1/telegram", { cache: "no-store" });
        if (!r.ok) return void (await drain(r));
        const j = (await r.json()) as Status;
        if (live) setS(j);
      } catch {
        /* offline: the card simply stays hidden */
      }
    })();
    return () => {
      live = false;
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  async function connect() {
    setErr(null);
    setBusy(true);
    try {
      const r = await fetch("/api/v1/telegram/link", { method: "POST" });
      const j = (await r.json().catch(() => ({}))) as { url?: string; detail?: string; title?: string };
      if (!r.ok || !j.url) throw new Error(j.detail ?? j.title ?? "Could not create the link.");
      window.open(j.url, "_blank", "noopener,noreferrer");
      setWaiting(true);
      let tries = 0;
      timer.current = setInterval(async () => {
        tries++;
        const st = await load();
        if (st?.linked || tries > 200) {
          if (timer.current) clearInterval(timer.current);
          setWaiting(false);
        }
      }, 3000);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/v1/telegram", { method: "DELETE" });
      await drain(r);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!s?.enabled) return null;
  return (
    <section aria-labelledby="tg-h" className="mb-6 max-w-[70ch] rounded-[10px] border border-hairline bg-surface p-5">
      <h2 id="tg-h" className="flex items-center gap-2 text-[16px] font-medium">
        <Bell className="size-4" strokeWidth={1.75} aria-hidden /> Alerts in Telegram
      </h2>
      {s.linked ? (
        <>
          <p className="mt-2 flex items-start gap-2 text-[14px] leading-6">
            <Check className="mt-1 size-4 shrink-0 text-[var(--good)]" strokeWidth={2.25} aria-hidden /> Connected. @{s.bot} will message you when a rollup you watch changes stage or grade, or a fraud challenge is upheld against it.
          </p>
          <button type="button" onClick={() => void disconnect()} disabled={busy} className="mt-3 inline-flex h-10 items-center rounded-[3px] border border-hairline-strong px-4 text-[14px] hover:bg-muted disabled:opacity-60">
            Turn alerts off
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 text-[14px] leading-6 text-muted-foreground">Get a message when a rollup you watch changes stage or grade, or when the chain upholds a fraud challenge against it. You press Start once in Telegram; nothing else is shared.</p>
          {waiting && <p role="status" className="mt-2 text-[13.5px] text-muted-foreground">Waiting for you to press Start in Telegram…</p>}
          {err && <p role="alert" className="mt-2 text-[13.5px] text-[var(--risk)]">{err}</p>}
          <button type="button" onClick={() => void connect()} disabled={busy} className="mt-3 inline-flex h-11 items-center gap-2 rounded-[3px] bg-foreground px-5 text-[14.5px] font-medium text-background hover:opacity-90 disabled:opacity-60">
            <Send className="size-4" strokeWidth={1.75} aria-hidden /> {waiting ? "Open Telegram again" : "Connect Telegram"}
          </button>
        </>
      )}
    </section>
  );
}
