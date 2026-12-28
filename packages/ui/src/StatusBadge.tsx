import type { ProcessingStatus } from "@dpp/shared-types";

const STATUS_STYLES: Record<string, string> = {
  PENDING_REVIEW: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  APPROVED: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  PUBLISHED: "border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-200",
  FAILED: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  REJECTED: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  QUEUED: "border-zinc-400/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
  CAPTURING: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  SEGMENTING: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  ANALYSING: "border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  GENERATING_PROMPT: "border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
};

export function StatusBadge({ status }: { status: ProcessingStatus | string }) {
  const cls =
    STATUS_STYLES[status] ??
    "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)]";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tracking-tight ${cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
