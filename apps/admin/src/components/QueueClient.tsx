"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, RefreshCw } from "lucide-react";
import { StatusBadge } from "@dpp/ui";

export interface JobItem {
  id: string;
  website_id: string;
  domain: string;
  website_title: string;
  job_type: string;
  status: string;
  current_stage: string;
  priority: number;
  attempts: number;
  error_message: string | null;
  created_at: string;
}

export function QueueClient({ initialJobs }: { initialJobs: JobItem[] }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/admin/jobs");
    if (res.ok) {
      const json = (await res.json()) as { jobs: JobItem[] };
      setJobs(json.jobs);
    }
  }

  async function handleRetry(id: string) {
    setBusyId(id);
    setBannerError(null);
    try {
      const res = await fetch(`/api/admin/jobs/${id}/retry`, { method: "POST" });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        setBannerError(err.error?.message ?? "Retry failed.");
      }
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(id: string) {
    setBusyId(id);
    try {
      await fetch(`/api/admin/jobs/${id}/cancel`, { method: "POST" });
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Processing Queue</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track extraction stages, retry failed jobs idempotently, and inspect failure logs.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {bannerError ? (
        <div
          role="alert"
          className="rounded-md border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 font-mono text-xs text-rose-700 dark:text-rose-300"
        >
          {bannerError}
        </div>
      ) : null}

      <div className="table-wrapper rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table>
          <caption className="sr-only">Extraction processing queue</caption>
          <thead>
            <tr className="border-b border-[var(--border)] text-left font-mono text-[11px] uppercase text-[var(--text-secondary)]">
              <th scope="col" className="px-4 py-2.5">
                Website
              </th>
              <th scope="col" className="px-4 py-2.5">
                Stage
              </th>
              <th scope="col" className="px-4 py-2.5">
                Status
              </th>
              <th scope="col" className="px-4 py-2.5">
                Attempts
              </th>
              <th scope="col" className="px-4 py-2.5">
                Error
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] text-sm">
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
                  No jobs in queue yet.
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.id} className="hover:bg-[var(--surface-muted)]">
                  <td className="px-4 py-3">
                    <Link href={`/websites/${job.website_id}`} className="font-medium hover:underline">
                      {job.website_title || job.domain}
                    </Link>
                    <p className="font-mono text-xs text-[var(--text-secondary)]">{job.id.slice(0, 8)}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{job.current_stage}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{job.attempts}</td>
                  <td className="max-w-xs truncate px-4 py-3 font-mono text-xs text-rose-600 dark:text-rose-400">
                    {job.error_message ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === job.id}
                        onClick={() => handleRetry(job.id)}
                        className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-xs hover:bg-[var(--surface)]"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        Retry
                      </button>
                      {job.status === "QUEUED" || job.status === "CAPTURING" ? (
                        <button
                          type="button"
                          disabled={busyId === job.id}
                          onClick={() => handleCancel(job.id)}
                          className="inline-flex items-center gap-1 rounded border border-rose-500/30 px-2 py-1 text-xs text-rose-600 hover:bg-rose-500/10"
                        >
                          <Ban className="h-3 w-3" aria-hidden="true" />
                          Cancel
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
