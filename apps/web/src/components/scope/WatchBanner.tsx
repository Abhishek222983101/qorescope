"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { useSession } from "./SessionProvider";

/** Shown to a signed-in person when a rollup they watch changed stage or grade since they last looked. */
export function WatchBanner() {
  const { changed, error, address } = useSession();
  const path = usePathname();
  // A failed star or sign-in must never be silent: say what happened where the person is looking.
  if (error && !path.startsWith("/watchlist") && (address || /QoreX|sign|watch/i.test(error))) {
    return (
      <div role="alert" className="border-b border-hairline px-4 py-2.5 text-[13.5px] text-[var(--risk)] md:px-8">
        {error}
      </div>
    );
  }
  if (changed === 0 || path.startsWith("/watchlist")) return null;
  return (
    <div role="status" className="border-b border-hairline bg-[var(--warn-soft,transparent)] px-4 py-2.5 text-[13.5px] md:px-8">
      <Bell className="mr-2 inline size-4 align-text-bottom" strokeWidth={1.75} aria-hidden />
      {changed === 1 ? "A rollup you watch changed" : `${changed} rollups you watch changed`} since your last visit.{" "}
      <Link href="/watchlist" className="font-medium underline underline-offset-4">
        See what changed
      </Link>
    </div>
  );
}
