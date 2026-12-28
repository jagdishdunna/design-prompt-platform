"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  FolderPlus,
  Lock,
  Maximize2,
  Monitor,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import { DesignCard, type DesignCardData } from "./DesignCard";

export interface GatedPromptItem {
  id: string;
  promptType: "QUICK" | "DETAILED" | "DEVELOPER";
  toolTarget: string;
  accessTier: "FREE" | "PRO";
  locked: boolean;
  renderedMarkdown: string | null;
}

export interface DesignDetailData {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  design_scope: string;
  category_slug: string;
  industry: string;
  styles_json: string;
  theme_mode: string;
  animation_type: string;
  primary_colors_json: string;
  recommended_tech_json: string;
  verified_tools_json: string;
  complexity: string;
  access_tier: "FREE" | "PRO";
  preview_template: string;
  source_url?: string;
  captured_image_key?: string;
  typography_json: string;
  layout_json: string;
  animations_json: string;
  quality_score: number;
  saves_count: number;
  copies_count: number;
  attribution: string;
  license: string;
}

const TOOL_LABELS: Array<{ id: string; label: string }> = [
  { id: "claude_code", label: "Claude Code" },
  { id: "cursor", label: "Cursor" },
  { id: "v0", label: "v0" },
  { id: "lovable", label: "Lovable" },
  { id: "bolt", label: "Bolt" },
  { id: "chatgpt_codex", label: "ChatGPT & Codex" },
];

export function DesignDetailClient({
  design,
  prompts,
  related,
  initialSaved,
  userCollections,
  isAuthenticated,
}: {
  design: DesignDetailData;
  prompts: GatedPromptItem[];
  related: DesignCardData[];
  initialSaved: boolean;
  userCollections: Array<{ id: string; name: string }>;
  isAuthenticated: boolean;
}) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [frameKey, setFrameKey] = useState(0);
  const [selectedPromptType, setSelectedPromptType] = useState<"QUICK" | "DETAILED" | "DEVELOPER">(
    prompts.find((p) => !p.locked)?.promptType ?? "QUICK"
  );
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(initialSaved);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState(userCollections[0]?.id ?? "");

  const colors = JSON.parse(design.primary_colors_json) as string[];
  const styles = JSON.parse(design.styles_json) as string[];
  const tech = JSON.parse(design.recommended_tech_json) as string[];
  const verifiedTools = new Set(JSON.parse(design.verified_tools_json) as string[]);
  const typography = JSON.parse(design.typography_json) as {
    headingFont: string;
    headingWeight: number;
    headingSizePx: number;
    bodyFont: string;
    bodySizePx: number;
  };
  const layout = JSON.parse(design.layout_json) as { type: string; maxWidth: number; alignment: string };
  const animations = JSON.parse(design.animations_json) as Array<{
    type: string;
    trigger: string;
    durationMs: number | null;
    mode: "measured" | "inferred";
  }>;

  const activePrompt = prompts.find((p) => p.promptType === selectedPromptType) ?? prompts[0];

  async function handleCopyPrompt() {
    if (!activePrompt || activePrompt.locked || !activePrompt.renderedMarkdown) return;
    await navigator.clipboard.writeText(activePrompt.renderedMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    await fetch(`/api/designs/${design.id}/copy-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promptType: activePrompt.promptType, toolTarget: "universal" }),
    });
  }

  async function handleToggleSave() {
    const res = await fetch(`/api/designs/${design.id}/save`, {
      method: saved ? "DELETE" : "POST",
    });
    if (res.status === 401) {
      setStatusMsg("Please sign in on /login to save designs.");
      return;
    }
    const json = (await res.json()) as { saved?: boolean; error?: { message: string } };
    if (!res.ok) {
      setStatusMsg(json.error?.message ?? "Save failed");
      return;
    }
    setSaved(Boolean(json.saved));
    setStatusMsg(json.saved ? "Saved to your library." : "Removed from saved.");
  }

  async function handleAddToCollection() {
    if (!selectedCollectionId) return;
    const res = await fetch(`/api/collections/${selectedCollectionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addDesignId: design.id }),
    });
    if (res.ok) {
      setStatusMsg("Added to collection.");
    }
  }

  const frameWidthClass = device === "desktop" ? "w-full" : "w-[390px] max-w-full";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumbs & Title */}
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[var(--text-secondary)]">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/explore" className="hover:text-[var(--text-primary)]">Explore</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={`/category/${design.category_slug}`} className="hover:text-[var(--text-primary)]">{design.category_slug}</Link></li>
          <li aria-hidden="true">/</li>
          <li className="text-[var(--text-primary)]">{design.title}</li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{design.title}</h1>
            <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px]">
              {design.access_tier}
            </span>
            <span className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
              QA {design.quality_score}/100
            </span>
          </div>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{design.short_description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSave}
            aria-pressed={saved}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
              saved
                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--surface)]"
                : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            {saved ? "Saved" : "Save design"}
          </button>

          {isAuthenticated && userCollections.length > 0 ? (
            <div className="inline-flex items-center overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)]">
              <select
                aria-label="Select collection"
                value={selectedCollectionId}
                onChange={(e) => setSelectedCollectionId(e.target.value)}
                className="bg-transparent px-2.5 py-2 text-xs outline-none"
              >
                {userCollections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddToCollection}
                className="border-l border-[var(--border)] px-2.5 py-2 text-xs font-medium hover:bg-[var(--surface-muted)]"
                title="Add to collection"
              >
                <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {design.source_url ? (
            <a
              href={design.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text-primary)] px-3 py-2 text-xs font-medium text-[var(--surface)]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Preview Original Website
            </a>
          ) : (
            <Link
              href={`/preview/${design.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-muted)]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Fullscreen preview
            </Link>
          )}
        </div>
      </div>

      {statusMsg ? (
        <p role="status" className="mt-4 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
          {statusMsg}
        </p>
      ) : null}

      {/* Main Desktop Split: Interactive Preview (Left) + Prompt Panel (Right) */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Interactive Preview Frame */}
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
              <div role="group" aria-label="Preview viewport" className="inline-flex items-center gap-1">
                {(
                  [
                    ["desktop", "Desktop 1440", Monitor],
                    ["mobile", "Mobile 390", Smartphone],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={device === id}
                    onClick={() => setDevice(id)}
                    className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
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
                {design.source_url ? (
                  <a
                    href={design.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium hover:border-[var(--text-primary)]"
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    Original Website Preview
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => setFrameKey((k) => k + 1)}
                  aria-label="Refresh preview"
                  className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-xs hover:bg-[var(--surface-muted)]"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Refresh
                </button>
              </div>
            </div>

            <div className="flex justify-center overflow-auto bg-[var(--surface-muted)] p-4">
              <div className={`${frameWidthClass} overflow-hidden rounded-lg border border-[var(--border)] bg-white shadow-sm transition-all duration-200`}>
                <iframe
                  key={`${frameKey}-${device}`}
                  title={`Sandboxed preview of ${design.title}`}
                  src={`/preview-frame/${design.slug}?viewport=${device}`}
                  sandbox="allow-scripts"
                  loading="lazy"
                  className="h-[480px] w-full border-0"
                />
              </div>
            </div>
          </div>

          {/* Design Properties, Tokens, Typography, Animations & Licensing */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Colour Palette
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {colors.map((hex) => (
                  <div
                    key={hex}
                    className="flex items-center gap-2 rounded-md border border-[var(--border)] px-2 py-1 font-mono text-xs"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-sm border border-black/15"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                    {hex}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Typography & Layout
              </h2>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Heading</dt>
                  <dd className="font-mono">{typography.headingFont} ({typography.headingSizePx}px / {typography.headingWeight})</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Body</dt>
                  <dd className="font-mono">{typography.bodyFont} ({typography.bodySizePx}px)</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Layout</dt>
                  <dd className="font-mono">{layout.type} · {layout.maxWidth}px</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Animation Observations
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                {animations.map((a, idx) => (
                  <li key={idx} className="flex items-center justify-between font-mono">
                    <span>{a.type} ({a.trigger})</span>
                    <span className="text-[var(--text-secondary)]">
                      {a.durationMs !== null ? `${a.durationMs}ms` : "inferred"} · {a.mode}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Technical & Licensing
              </h2>
              <div className="mt-3 space-y-2 text-xs">
                <p><span className="text-[var(--text-secondary)]">Stack:</span> {tech.join(", ")}</p>
                <p><span className="text-[var(--text-secondary)]">Complexity:</span> {design.complexity} · Styles: {styles.join(", ")}</p>
                <p><span className="text-[var(--text-secondary)]">Attribution:</span> {design.attribution}</p>
                <p><span className="text-[var(--text-secondary)]">License:</span> {design.license}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Prompt Information Panel (Right) */}
        <aside aria-label="Implementation prompt" className="lg:col-span-5">
          <div className="sticky top-20 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">AI Implementation Prompt</h2>
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                {design.copies_count} copies
              </span>
            </div>

            {/* Prompt Variant Selector */}
            <div role="tablist" aria-label="Prompt format" className="grid grid-cols-3 gap-1.5 rounded-lg bg-[var(--surface-muted)] p-1">
              {prompts.map((p) => {
                const selected = selectedPromptType === p.promptType;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setSelectedPromptType(p.promptType)}
                    className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {p.locked ? <Lock className="h-3 w-3" aria-hidden="true" /> : null}
                    <span>{p.promptType}</span>
                  </button>
                );
              })}
            </div>

            {/* Prompt Body or Server-Side Pro Gate */}
            {activePrompt?.locked ? (
              <div className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-6 text-center">
                <Lock className="mx-auto h-6 w-6 text-[var(--text-secondary)]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">
                    {activePrompt.promptType} Prompt Requires Pro
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Protected server-side: Detailed 17-section specs and Developer React/Next.js prompts are delivered only to Pro subscribers.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    href="/pricing"
                    className="rounded-md bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--surface)]"
                  >
                    View Pro Plan
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium"
                  >
                    Sign in / Demo Pro
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4 font-mono text-xs leading-relaxed">
                  {activePrompt?.renderedMarkdown}
                </pre>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[var(--text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-90"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      Copied {activePrompt?.promptType} Prompt
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy {activePrompt?.promptType} Prompt
                    </>
                  )}
                </button>
              </>
            )}

            {/* Verified AI Tool Compatibility (strictly based on tested records) */}
            <div className="border-t border-[var(--border)] pt-4">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                AI Tool Compatibility
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TOOL_LABELS.map((t) => {
                  const verified = verifiedTools.has(t.id);
                  return (
                    <span
                      key={t.id}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] ${
                        verified
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-[var(--border)] text-[var(--text-secondary)] opacity-70"
                      }`}
                    >
                      {verified ? "✓ Verified:" : "Universal:"} {t.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Designs */}
      {related.length > 0 ? (
        <section aria-labelledby="related-heading" className="mt-14 border-t border-[var(--border)] pt-10">
          <h2 id="related-heading" className="text-lg font-semibold tracking-tight">
            Related Designs
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
            {related.map((item) => (
              <DesignCard key={item.id} design={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
