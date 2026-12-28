import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Terms of Service</h1>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        Prompts and original preview implementations are provided for lawful software development. Users may not use the platform to clone protected brand identities, bypass access controls, or scrape restricted sites.
      </p>
    </div>
  );
}
