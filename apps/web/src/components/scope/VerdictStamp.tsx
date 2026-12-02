import { cn } from "@/lib/utils";

/** The result as a stamp: words first, colour second. Lands with a small settle; reduced motion skips it. */
export function VerdictStamp({ valid, passed, total = 6, className }: { valid: boolean; passed: number; total?: number; className?: string }) {
  return (
    <div
      role="status"
      aria-label={valid ? `Valid. ${passed} of ${total} checks pass.` : `Not valid. ${passed} of ${total} checks pass.`}
      className={cn(
        "stamp-land inline-flex flex-col items-center justify-center rounded-[6px] border-[2.5px] px-6 py-3 text-center",
        valid ? "border-[var(--verdict-valid)] text-[var(--verdict-valid)]" : "border-[var(--verdict-invalid)] text-[var(--verdict-invalid)]",
        className,
      )}
    >
      <span className="font-display text-[40px] leading-none tracking-[0.02em]">{valid ? "VALID" : "NOT VALID"}</span>
      <span className="mt-1.5 font-mono text-[12px] tracking-[0.04em]">
        {passed} OF {total} CHECKS PASS
      </span>
    </div>
  );
}
