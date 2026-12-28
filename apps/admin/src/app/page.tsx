import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDashboardStats, listWebsites } from "@dpp/db";
import { StatusBadge } from "@dpp/ui";

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  const stats = getDashboardStats();
  const recentWebsites = listWebsites().slice(0, 8) as Array<{
    id: string;
    domain: string;
    title: string;
    category_slug: string;
    processing_status: string;
    section_count: number;
    prompt_count: number;
    discovered_at: string;
  }>;

  const cards = [
    { label: "Websites Discovered", value: stats.websitesDiscovered },
    { label: "Ready / Approved", value: stats.websitesProcessed },
    { label: "Sections Extracted", value: stats.sectionsExtracted },
    { label: "Prompts Generated", value: stats.promptsGenerated },
    { label: "Failed Jobs", value: stats.failedJobs },
    { label: "AI Tokens Used", value: stats.aiTotalTokens.toLocaleString() },
    { label: "AI Spend (USD)", value: `$${stats.aiTotalCostUsd.toFixed(4)}` },
    { label: "Avg Analysis Latency", value: `${stats.avgProcessingMs} ms` },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Internal Production Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Phase 1 Proof-of-Concept telemetry for website capture, section detection, and 17-section prompt generation.
          </p>
        </div>
        <Link
          href="/extractor"
          className="inline-flex items-center gap-2 rounded-md bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--surface)]"
        >
          Open Website Extractor
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <section aria-label="Production metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <p className="text-xs text-[var(--text-secondary)]">{card.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight">{card.value}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Recent Extracted Websites</h2>
          <Link href="/websites" className="text-xs font-medium underline">
            View all
          </Link>
        </div>

        <div className="table-wrapper rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          <table>
            <caption className="sr-only">Recent extracted websites</caption>
            <thead>
              <tr className="border-b border-[var(--border)] text-left font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                <th scope="col" className="px-4 py-2.5">
                  Website
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Category
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Sections
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Prompts
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Status
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Inspect
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-sm">
              {recentWebsites.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
                    No websites extracted yet. Launch the Website Extractor to begin Phase 1 validation.
                  </td>
                </tr>
              ) : (
                recentWebsites.map((site) => (
                  <tr key={site.id} className="hover:bg-[var(--surface-muted)]">
                    <td className="px-4 py-3">
                      <p className="font-medium">{site.title || site.domain}</p>
                      <p className="font-mono text-xs text-[var(--text-secondary)]">{site.domain}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{site.category_slug}</td>
                    <td className="px-4 py-3 font-mono text-xs">{site.section_count}</td>
                    <td className="px-4 py-3 font-mono text-xs">{site.prompt_count}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={site.processing_status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/websites/${site.id}`}
                        className="rounded border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--surface)]"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
