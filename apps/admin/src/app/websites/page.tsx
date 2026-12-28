import Link from "next/link";
import { listWebsites } from "@dpp/db";
import { StatusBadge } from "@dpp/ui";

export const dynamic = "force-dynamic";

export default function WebsitesPage() {
  const websites = listWebsites() as Array<{
    id: string;
    canonical_url: string;
    domain: string;
    title: string;
    source_name: string;
    category_slug: string;
    permission_status: string;
    processing_status: string;
    section_count: number;
    prompt_count: number;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Discovered Websites</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            All submitted inspirations, extracted sections, AI analyses, and Phase 1 review statuses.
          </p>
        </div>
        <Link
          href="/extractor"
          className="rounded-md bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--surface)]"
        >
          + Extract New Website
        </Link>
      </div>

      <div className="table-wrapper rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table>
          <caption className="sr-only">Discovered websites inventory</caption>
          <thead>
            <tr className="border-b border-[var(--border)] text-left font-mono text-[11px] uppercase text-[var(--text-secondary)]">
              <th scope="col" className="px-4 py-2.5">
                Title / URL
              </th>
              <th scope="col" className="px-4 py-2.5">
                Source
              </th>
              <th scope="col" className="px-4 py-2.5">
                Rights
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
                Review
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] text-sm">
            {websites.map((w) => (
              <tr key={w.id} className="hover:bg-[var(--surface-muted)]">
                <td className="px-4 py-3">
                  <p className="font-medium">{w.title || w.domain}</p>
                  <p className="font-mono text-xs text-[var(--text-secondary)]">{w.canonical_url}</p>
                </td>
                <td className="px-4 py-3 text-xs">{w.source_name}</td>
                <td className="px-4 py-3 font-mono text-xs">{w.permission_status}</td>
                <td className="px-4 py-3 font-mono text-xs">{w.section_count}</td>
                <td className="px-4 py-3 font-mono text-xs">{w.prompt_count}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={w.processing_status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/websites/${w.id}`}
                    className="rounded border border-[var(--border)] px-3 py-1 text-xs font-medium hover:bg-[var(--surface)]"
                  >
                    Open Inspector
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
