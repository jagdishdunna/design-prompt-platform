import type { Metadata } from "next";

export const metadata: Metadata = { title: "Licensing & Attribution" };

export default function LicensingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Licensing & Attribution</h1>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        PromptCanvas maintains strict separation between internal design research and published original implementations. All public previews use original copy, original layout code, and open/licensed assets. Attribution alone is never treated as permission to redistribute third-party copyrighted media.
      </p>
    </div>
  );
}
