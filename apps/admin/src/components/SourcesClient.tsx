"use client";

import { useState } from "react";

export interface SourceRow {
  id: string;
  name: string;
  base_url: string;
  source_type: string;
  is_allowlisted: number;
  daily_limit: number;
  allow_automated_crawl: number | null;
  requires_attribution: number | null;
}

export function SourcesClient({ initialSources }: { initialSources: SourceRow[] }) {
  const [sources, setSources] = useState(initialSources);
  const [name, setName] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [sourceType, setSourceType] = useState("manual");
  const [dailyLimit, setDailyLimit] = useState(10);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !baseUrl.trim()) return;
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, baseUrl, sourceType, isAllowlisted: true, dailyLimit }),
    });
    if (res.ok) {
      const listRes = await fetch("/api/admin/sources");
      if (listRes.ok) {
        const json = (await listRes.json()) as { sources: SourceRow[] };
        setSources(json.sources);
      }
      setName("");
      setBaseUrl("");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Inspiration Sources & Allowlist</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Configurable approved sources, daily discovery limits, and rights policies.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-5"
      >
        <input
          type="text"
          required
          placeholder="Source name"
          aria-label="Source name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm"
        />
        <input
          type="url"
          required
          placeholder="https://source.example"
          aria-label="Source base URL"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm sm:col-span-2"
        />
        <select
          aria-label="Source type"
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm"
        >
          <option value="manual">manual</option>
          <option value="rss">rss</option>
          <option value="api">api</option>
          <option value="crawl">crawl</option>
          <option value="community">community</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            min={1}
            max={500}
            aria-label="Daily limit"
            value={dailyLimit}
            onChange={(e) => setDailyLimit(Number(e.target.value) || 10)}
            className="w-20 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="flex-1 rounded bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--surface)]"
          >
            Add
          </button>
        </div>
      </form>

      <div className="table-wrapper rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table>
          <caption className="sr-only">Configured inspiration sources</caption>
          <thead>
            <tr className="border-b border-[var(--border)] text-left font-mono text-[11px] uppercase text-[var(--text-secondary)]">
              <th scope="col" className="px-4 py-2.5">
                Name
              </th>
              <th scope="col" className="px-4 py-2.5">
                Base URL
              </th>
              <th scope="col" className="px-4 py-2.5">
                Type
              </th>
              <th scope="col" className="px-4 py-2.5">
                Allowlisted
              </th>
              <th scope="col" className="px-4 py-2.5">
                Daily Limit
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] text-sm">
            {sources.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">{s.base_url}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.source_type}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.is_allowlisted ? "YES" : "NO"}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.daily_limit}/day</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
