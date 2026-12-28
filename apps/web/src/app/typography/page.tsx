import Link from "next/link";
import type { Metadata } from "next";
import { queryPublishedDesigns } from "@dpp/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Typography Systems" };

export default function TypographyPage() {
  const designs = queryPublishedDesigns({});
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Typography Systems</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Inspect font pairings, display weights, and type scales extracted across curated designs.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {designs.map((d) => {
          const t = JSON.parse(d.typography_json) as {
            headingFont: string;
            headingWeight: number;
            headingSizePx: number;
            bodyFont: string;
            bodySizePx: number;
          };
          return (
            <Link
              key={d.id}
              href={`/design/${d.slug}`}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--text-primary)]"
            >
              <p className="font-mono text-xs text-[var(--text-secondary)]">{d.category_slug}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{t.headingFont}</p>
              <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                H1: {t.headingSizePx}px / w{t.headingWeight} · Body: {t.bodyFont} ({t.bodySizePx}px)
              </p>
              <p className="mt-3 text-xs font-medium underline">{d.title}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
