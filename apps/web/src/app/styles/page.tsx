import Link from "next/link";
import type { Metadata } from "next";
import { queryPublishedDesigns } from "@dpp/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Design Styles" };

const STYLES = [
  "minimal",
  "dark",
  "light",
  "editorial",
  "brutalist",
  "futuristic",
  "swiss",
  "luxury",
  "experimental",
] as const;

export default function StylesPage() {
  const all = queryPublishedDesigns({});
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Design Styles</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Explore visual directions from architectural minimalism to editorial serif and swiss grids.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STYLES.map((style) => {
          const count = all.filter((d) => (JSON.parse(d.styles_json) as string[]).includes(style)).length;
          return (
            <Link
              key={style}
              href={`/explore?style=${style}`}
              className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--text-primary)]"
            >
              <span className="text-base font-medium capitalize">{style}</span>
              <span className="font-mono text-xs text-[var(--text-secondary)]">{count} designs</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
