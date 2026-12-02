"use client";

import { useSyncExternalStore } from "react";

/**
 * "Now" in epoch seconds, refreshed every 30 s, as a shared external store. The server snapshot is 0, so server and client
 * markup agree on first render (callers show an absolute time while it is 0) and there is no setState inside an effect.
 */
const listeners = new Set<() => void>();
let current = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const nowSec = () => Math.floor(Date.now() / 1000);

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) {
    timer = setInterval(() => {
      current = nowSec();
      listeners.forEach((l) => l());
    }, 30_000);
  }
  current = nowSec();
  queueMicrotask(cb); // tell this subscriber the first real value
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Epoch seconds, or 0 before the first client tick (and always 0 on the server). */
export function useNow(): number {
  return useSyncExternalStore(subscribe, () => current, () => 0);
}
