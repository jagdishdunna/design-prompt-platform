import Link from "next/link";
import type { Metadata } from "next";
import { queryPublishedDesigns } from "@dpp/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Industries" };

export default function IndustriesPage() {
  const all = queryPublishedDesigns({});
  const map = new Map<string, number>();
  for (const d of all) map.set(d.industry, (map.get(d.industry) ?? 0) + 1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Industries</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Browse design patterns organized by product vertical and domain.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from(map.entries()).map(([industry, count]) => (
          <Link
            key={industry}
            href={`/explore?q=${encodeURIComponent(industry)}`}
            className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--text-primary)]"
          >
            <span className="text-base font-medium capitalize">{industry.replace(/-/g, " ")}</span>
            <span className="font-mono text-xs text-[var(--text-secondary)]">{count} designs</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
