"use client";

import { span, utc } from "@/lib/format";
import { useNow } from "@/lib/use-now";

/** "3 h ago" from an epoch. Server and first client render show the absolute UTC time (also the tooltip); the relative form follows. */
export function TimeAgo({ epoch, never = "never" }: { epoch: number | null; never?: string }) {
  const now = useNow();
  if (epoch === null) return <>{never}</>;
  return (
    <time dateTime={new Date(epoch * 1000).toISOString()} title={utc(epoch)}>
      {now === 0 ? utc(epoch) : `${span(Math.max(0, now - epoch))} ago`}
    </time>
  );
}
