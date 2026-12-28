import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "How PromptCanvas bridges design inspiration and reproducible AI frontend engineering.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">About PromptCanvas</h1>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        PromptCanvas bridges the gap between visual web design inspiration and AI-assisted frontend implementation. Every published concept includes an original interactive React/TypeScript preview alongside a structured 17-section implementation prompt.
      </p>
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 text-xs leading-relaxed text-[var(--text-secondary)]">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Originality & Quality Pipeline</h2>
        <p className="mt-2">
          We never clone proprietary brand assets or redistribute third-party source code. Every candidate design passes automated clean-room prompt reproducibility testing, security scanning, and mandatory human approval before publication.
        </p>
      </div>
    </div>
  );
}
