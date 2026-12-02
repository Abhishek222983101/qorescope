import { Suspense } from "react";
import { AppShell } from "@/components/app/AppShell";
import { getStats } from "@/lib/data";

async function Shell({ children }: { children: React.ReactNode }) {
  // Cached stats carry the last good indexer run; the shell computes "how old" on the client.
  const s = await getStats();
  const at = s?.lastIndexedAt ? Math.floor(new Date(s.lastIndexedAt).getTime() / 1000) : null;
  return <AppShell lastIndexedAt={at}>{children}</AppShell>;
}

/** The product pages share one shell: sidebar, breadcrumb and a data-freshness chip. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
