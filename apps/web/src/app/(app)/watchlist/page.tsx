import type { Metadata } from "next";
import { WatchlistView } from "@/components/scope/WatchlistView";

export const metadata: Metadata = {
  title: "My watchlist",
  description: "The rollups you watch, and whether their stage or grade changed since your last visit.",
  robots: { index: false },
};

export default function WatchlistPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8 md:py-10">
      <h1 className="font-display text-[40px] leading-[1] md:text-[52px]">My watchlist</h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-muted-foreground">The rollups you starred. If one changes stage or grade, a banner tells you the next time you visit, and Telegram can tell you straight away.</p>
      <div className="mt-8">
        <WatchlistView />
      </div>
    </div>
  );
}
