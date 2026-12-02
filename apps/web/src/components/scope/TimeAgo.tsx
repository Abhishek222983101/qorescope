"use client";

import { useEffect, useState } from "react";
import { span, utc } from "@/lib/format";

/** "3 h ago" from an epoch, computed after mount so server and client markup match; the absolute UTC time is the fallback and the tooltip. */
export function TimeAgo({ epoch, never = "never" }: { epoch: number | null; never?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Math.floor(Date.now() / 1000));
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 30_000);
    return () => clearInterval(t);
  }, []);
  if (epoch === null) return <>{never}</>;
  return <time dateTime={new Date(epoch * 1000).toISOString()} title={utc(epoch)}>{now === null ? utc(epoch) : `${span(Math.max(0, now - epoch))} ago`}</time>;
}
