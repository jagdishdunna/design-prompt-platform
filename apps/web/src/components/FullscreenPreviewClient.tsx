"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, Copy, Monitor, RefreshCw, Smartphone } from "lucide-react";

export function FullscreenPreviewClient({
  designId,
  slug,
  title,
  freePromptMarkdown,
}: {
  designId: string;
  slug: string;
  title: string;
  freePromptMarkdown: string | null;
}) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [frameKey, setFrameKey] = useState(0);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!freePromptMarkdown) return;
    await navigator.clipboard.writeText(freePromptMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    await fetch(`/api/designs/${designId}/copy-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promptType: "QUICK", toolTarget: "universal" }),
    });
  }

  const widthClass = device === "desktop" ? "w-full" : "w-[390px] max-w-full";

  return (
    <div className="flex h-screen flex-col bg-[var(--bg)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link
            href={`/design/${slug}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--surface-muted)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Exit preview
          </Link>
          <span className="text-xs font-semibold">{title}</span>
        </div>

        <div role="group" aria-label="Device size" className="inline-flex items-center gap-1">
          {(
            [
              ["desktop", "Desktop", Monitor],
              ["mobile", "Mobile", Smartphone],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={device === id}
              onClick={() => setDevice(id)}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                device === id
                  ? "bg-[var(--text-primary)] text-[var(--surface)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFrameKey((k) => k + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--surface-muted)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
          {freePromptMarkdown ? (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--text-primary)] px-3 py-1 text-xs font-medium text-[var(--surface)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy prompt"}
            </button>
          ) : null}
          <Link
            href={`/design/${slug}`}
            className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--surface-muted)]"
          >
            Open details
          </Link>
        </div>
      </header>

      <div className="flex flex-1 justify-center overflow-auto bg-[var(--surface-muted)] p-4">
        <iframe
          key={frameKey}
          title={`Fullscreen preview of ${title}`}
          src={`/preview-frame/${slug}`}
          sandbox="allow-scripts"
          className={`${widthClass} h-full rounded-lg border border-[var(--border)] bg-white shadow-sm transition-all`}
        />
      </div>
    </div>
  );
}
