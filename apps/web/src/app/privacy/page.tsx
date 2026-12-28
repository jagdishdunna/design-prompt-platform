import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        PromptCanvas collects only the account details, saved library items, and prompt copy telemetry necessary to operate user collections and enforce plan permissions. We do not collect credentials or personal information from inspected public websites.
      </p>
    </div>
  );
}
