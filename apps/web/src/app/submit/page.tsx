"use client";

import { useState } from "react";

export default function SubmitPage() {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("saas");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, title, category, notes }),
    });
    const json = (await res.json()) as { ok?: boolean; id?: string; error?: { message: string } };
    if (!res.ok) {
      setError(json.error?.message ?? "Submission failed.");
      return;
    }
    setMessage(`Submitted (${json.id?.slice(0, 8)}). Queued for rights review before extraction.`);
    setUrl("");
    setTitle("");
    setNotes("");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Submit Design Inspiration</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Recommend a public website for review. Submissions undergo permission checks, original synthesis, and human approval—never auto-published.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div>
          <label htmlFor="sub-url" className="block text-xs font-medium">Website URL *</label>
          <input
            id="sub-url"
            type="url"
            required
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="sub-title" className="block text-xs font-medium">Design Title / Studio *</label>
          <input
            id="sub-title"
            type="text"
            required
            placeholder="Minimal SaaS Landing Concept"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="sub-cat" className="block text-xs font-medium">Category</label>
          <select
            id="sub-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          >
            {["saas", "agency", "portfolio", "ecommerce", "editorial", "bento-grid", "pricing", "animations"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sub-notes" className="block text-xs font-medium">Why is it notable?</label>
          <textarea
            id="sub-notes"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
        </div>

        {error ? <p role="alert" className="text-xs text-rose-600">{error}</p> : null}
        {message ? <p role="status" className="text-xs text-emerald-600">{message}</p> : null}

        <button
          type="submit"
          className="rounded-md bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--surface)]"
        >
          Submit for Review
        </button>
      </form>
    </div>
  );
}
