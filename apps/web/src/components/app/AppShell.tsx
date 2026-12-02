"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, Code2, BadgeCheck, LayoutGrid, Menu, Radar, ScrollText, Star, PanelLeftClose, PanelLeftOpen, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Mark } from "@/components/site/Mark";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { useNow } from "@/lib/use-now";
import { WatchBanner } from "@/components/scope/WatchBanner";
import { ConnectQorex } from "@/components/scope/ConnectQorex";

type Item = { href: string; label: string; icon: typeof LayoutGrid; match?: (p: string) => boolean };

/* Only pages that exist. New pages are added here in the same commit that ships them. */
const GROUPS: { label?: string; items: Item[] }[] = [
  {
    label: "Explore",
    items: [
      { href: "/rollups", label: "Rollups", icon: LayoutGrid, match: (p) => p.startsWith("/rollups") },
      { href: "/watchers", label: "Watchers", icon: Radar },
      { href: "/watchlist", label: "My watchlist", icon: Star },
    ],
  },
  {
    label: "Check",
    items: [
      { href: "/verify", label: "Verify a receipt", icon: ShieldCheck },
      { href: "/verdicts", label: "Signed verdicts", icon: ScrollText },
    ],
  },
  {
    label: "Reference",
    items: [
      { href: "/proof", label: "Proof", icon: BadgeCheck },
      { href: "/method", label: "Method", icon: BookOpen },
      { href: "/developers", label: "Developers", icon: Code2 },
    ],
  },
];

const TITLES: [RegExp, string][] = [
  [/^\/rollups\/.+/, "Rollup"],
  [/^\/rollups/, "Rollups"],
  [/^\/verify/, "Verify a receipt"],
  [/^\/verdicts/, "Signed verdicts"],
  [/^\/watchers/, "Watchers"],
  [/^\/proof/, "Proof"],
  [/^\/watchlist/, "My watchlist"],
];

/** Shows how old the indexer's copy of the chain is. Server and first client render agree; the age follows. */
function DataAge({ lastIndexedAt }: { lastIndexedAt: number | null }) {
  const now = useNow();
  const age = lastIndexedAt === null || now === 0 ? null : Math.max(0, now - lastIndexedAt);
  const stale = age !== null && age > 30 * 60;
  const text = lastIndexedAt === null ? "Data unavailable" : age === null ? "Indexed from chain" : age < 90 ? "Data is fresh" : age < 5400 ? `Data from ${Math.round(age / 60)} min ago` : `Data from ${Math.round(age / 3600)} h ago`;
  return (
    <span
      className="hidden items-center gap-2 rounded-md border border-hairline px-2.5 py-1 font-mono text-[12px] text-muted-foreground sm:inline-flex"
      title={stale ? "The indexer is catching up; values may lag the chain." : "Indexed from QoreChain testnet every ten minutes."}
    >
      <span className={cn("size-1.5 rounded-full", lastIndexedAt === null || stale ? "bg-[var(--warn)]" : "bg-[var(--good)]")} aria-hidden /> {text}
    </span>
  );
}

export function AppShell({ children, lastIndexedAt }: { children: React.ReactNode; lastIndexedAt: number | null }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const title = TITLES.find(([re]) => re.test(path))?.[1] ?? "Qorescope";

  return (
    <div className="flex min-h-dvh bg-background">
      <aside
        className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-hairline bg-surface transition-[width] duration-200 md:flex", collapsed ? "w-[64px]" : "w-[248px]")}
        aria-label="App"
      >
        <SidebarBody collapsed={collapsed} path={path} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button className="fade-in absolute inset-0 bg-black/30 backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="drawer-in relative flex h-full w-[84vw] max-w-[300px] flex-col border-r border-hairline bg-surface" aria-label="App">
            <button className="absolute right-3 top-3.5 inline-flex size-8 items-center justify-center rounded-md hover:bg-muted" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="size-4" />
            </button>
            <SidebarBody collapsed={false} path={path} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-hairline bg-background/85 px-3 backdrop-blur-md md:px-5">
          <button className="inline-flex size-9 items-center justify-center rounded-md hover:bg-muted md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-[18px]" />
          </button>
          <button
            className="hidden size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:inline-flex"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" strokeWidth={1.6} /> : <PanelLeftClose className="size-[18px]" strokeWidth={1.6} />}
          </button>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[14px]">
            <Link href="/" className="hidden text-muted-foreground hover:text-foreground sm:inline">
              Qorescope
            </Link>
            <span className="hidden text-muted-foreground sm:inline">/</span>
            <span className="truncate font-medium">{title}</span>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle className="size-8" />
            <DataAge lastIndexedAt={lastIndexedAt} />
            <ConnectQorex />
          </div>
        </header>
        <main id="main" className="min-w-0 flex-1">
          <WatchBanner />
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarBody({ collapsed, path, onNavigate }: { collapsed: boolean; path: string; onNavigate?: () => void }) {
  return (
    <>
      <div className={cn("flex h-14 items-center border-b border-hairline", collapsed ? "justify-center" : "px-3")}>
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-md p-1.5 hover:bg-muted" onClick={onNavigate}>
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mark className="size-4" />
          </span>
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[14px] font-semibold">Qorescope</span>
              <span className="block truncate text-[12px] text-muted-foreground">QoreChain rollup monitor</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Sections">
        {GROUPS.map((g, gi) => (
          <div key={gi} className={gi > 0 ? "mt-5" : ""}>
            {g.label && !collapsed && <p className="px-2.5 pb-1.5 text-[12px] font-medium text-muted-foreground">{g.label}</p>}
            <ul className="grid gap-0.5">
              {g.items.map((it) => {
                const active = it.match ? it.match(path) : path.startsWith(it.href);
                const Icon = it.icon;
                return (
                  <li key={it.label}>
                    <Link
                      href={it.href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? it.label : undefined}
                      onClick={onNavigate}
                      className={cn(
                        "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[14px] transition-colors",
                        collapsed && "justify-center px-0",
                        active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      <Icon className="size-[17px] shrink-0" strokeWidth={1.6} />
                      {!collapsed && <span className="truncate">{it.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {!collapsed && (
        <div className="m-2 rounded-lg border border-hairline bg-background p-3">
          <p className="text-[13px] font-medium">A heuristic, not an audit</p>
          <p className="mt-0.5 text-[12px] leading-5 text-muted-foreground">Every colour comes from a published rule and links to its source.</p>
          <Link href="/method" onClick={onNavigate} className="mt-2 inline-block text-[12px] underline decoration-hairline-strong underline-offset-4 hover:text-foreground">
            Read method m1
          </Link>
        </div>
      )}
      <div className={cn("flex items-center gap-2.5 border-t border-hairline p-3", collapsed && "justify-center")}>
        <span className="size-2 shrink-0 rounded-full bg-[var(--good)]" aria-hidden />
        {!collapsed && <span className="truncate font-mono text-[12px] text-muted-foreground">qorechain-diana · testnet</span>}
      </div>
    </>
  );
}
