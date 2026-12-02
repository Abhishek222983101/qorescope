import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Opens the REST URL or explorer page a value came from. Always says where it goes. */
export function SourceLink({ href, label = "source", className }: { href: string; label?: string; className?: string }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      aria-label={`${label}${external ? " (opens in a new tab)" : ""}`}
      className={cn("inline-flex items-center gap-0.5 text-[12px] text-muted-foreground underline decoration-hairline-strong underline-offset-4 hover:text-foreground", className)}
    >
      {label}
      <ArrowUpRight className="size-3" strokeWidth={1.75} aria-hidden />
    </a>
  );
}
