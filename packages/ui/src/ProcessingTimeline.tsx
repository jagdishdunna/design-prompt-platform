import { CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";

const PHASE1_STAGES = [
  { id: "QUEUED", label: "Queued" },
  { id: "CAPTURING", label: "Playwright Capture" },
  { id: "CAPTURED", label: "DOM & Assets Stored" },
  { id: "SEGMENTING", label: "Section Detection" },
  { id: "ANALYSING", label: "AI Visual Analysis" },
  { id: "GENERATING_PROMPT", label: "17-Section Prompts" },
  { id: "PENDING_REVIEW", label: "Ready for Review" },
] as const;

export function ProcessingTimeline({
  currentStage,
  completedStages,
  status,
}: {
  currentStage: string;
  completedStages: string[];
  status: string;
}) {
  const doneSet = new Set(completedStages);
  const failed = status === "FAILED";

  return (
    <ol
      aria-label="Extraction pipeline progress"
      className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7"
    >
      {PHASE1_STAGES.map((stage) => {
        const isDone = doneSet.has(stage.id);
        const isCurrent = currentStage === stage.id && !isDone;
        const isFailedHere = failed && isCurrent;

        return (
          <li
            key={stage.id}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs ${
              isFailedHere
                ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                : isDone
                  ? "border-emerald-500/30 bg-emerald-500/5 text-[var(--text-primary)]"
                  : isCurrent
                    ? "border-[var(--text-primary)] bg-[var(--surface-muted)] text-[var(--text-primary)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
            }`}
          >
            {isFailedHere ? (
              <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" aria-hidden="true" />
            ) : isDone ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : isCurrent ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 opacity-40" aria-hidden="true" />
            )}
            <span className="truncate font-medium">{stage.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
