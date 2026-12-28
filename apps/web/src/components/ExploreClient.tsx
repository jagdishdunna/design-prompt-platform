"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Search, SlidersHorizontal, X } from "lucide-react";
import { DesignCard, type DesignCardData } from "./DesignCard";

export function ExploreClient({
  initialDesigns,
  initialSavedIds = [],
  initialScope = "all",
  initialQuery = "",
  initialCategory = "all",
  title = "Explore Design Inspiration",
  subtitle = "Discover curated interfaces, test interactive viewports, and copy structured AI implementation prompts.",
}: {
  initialDesigns: DesignCardData[];
  initialSavedIds?: string[];
  initialScope?: string;
  initialQuery?: string;
  initialCategory?: string;
  title?: string;
  subtitle?: string;
}) {
  const [designs, setDesigns] = useState<DesignCardData[]>(initialDesigns);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set(initialSavedIds));
  const [q, setQ] = useState(initialQuery);
  const [scope, setScope] = useState(initialScope);
  const [category, setCategory] = useState(initialCategory);
  const [style, setStyle] = useState("all");
  const [theme, setTheme] = useState("all");
  const [animation, setAnimation] = useState("all");
  const [complexity, setComplexity] = useState("all");
  const [tier, setTier] = useState("all");
  const [verifiedTool, setVerifiedTool] = useState("all");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [quickPreviewDesign, setQuickPreviewDesign] = useState<DesignCardData | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (quickPreviewDesign && !dialog.open) {
      dialog.showModal();
    } else if (!quickPreviewDesign && dialog.open) {
      dialog.close();
    }
  }, [quickPreviewDesign]);

  async function applyFilters(overrides?: Partial<Record<string, string>>) {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: overrides?.q ?? q,
        scope: overrides?.scope ?? scope,
        category: overrides?.category ?? category,
        style: overrides?.style ?? style,
        theme: overrides?.theme ?? theme,
        animation: overrides?.animation ?? animation,
        complexity: overrides?.complexity ?? complexity,
        tier: overrides?.tier ?? tier,
        verified_tool: overrides?.verifiedTool ?? verifiedTool,
        sort: overrides?.sort ?? sort,
      });
      const res = await fetch(`/api/designs?${params.toString()}`);
      if (res.ok) {
        const json = (await res.json()) as { designs: DesignCardData[] };
        setDesigns(json.designs);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleSave(designId: string, nextSaved: boolean) {
    const res = await fetch(`/api/designs/${designId}/save`, {
      method: nextSaved ? "POST" : "DELETE",
    });
    if (res.status === 401) {
      setToast("Sign in on /login to save designs to your library.");
      setTimeout(() => setToast(null), 3000);
      return;
    }
    if (!res.ok) {
      const err = (await res.json()) as { error?: { message: string } };
      setToast(err.error?.message ?? "Could not update save.");
      setTimeout(() => setToast(null), 3000);
      return;
    }
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (nextSaved) next.add(designId);
      else next.delete(designId);
      return next;
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter gallery by keyword"
              placeholder="Search titles, tags, tech..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                void applyFilters({ q: e.target.value });
              }}
              className="w-56 rounded-md border border-[var(--border)] bg-[var(--surface)] py-1.5 pl-8 pr-3 text-xs"
            />
          </div>

          <label className="sr-only" htmlFor="explore-sort">
            Sort designs
          </label>
          <select
            id="explore-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              void applyFilters({ sort: e.target.value });
            }}
            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium"
          >
            <option value="featured">Sort: Featured</option>
            <option value="popular">Sort: Popular</option>
            <option value="saved">Sort: Most Saved</option>
            <option value="copied">Sort: Most Copied</option>
            <option value="latest">Sort: Latest</option>
          </select>
        </div>
      </div>

      {/* Scope quick bar */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {(
          [
            ["all", "All"],
            ["website", "Websites"],
            ["section", "Sections"],
            ["animation", "Animations"],
            ["component", "Components"],
            ["background", "Backgrounds"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => {
              setScope(val);
              void applyFilters({ scope: val });
            }}
            className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
              scope === val
                ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--surface)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {toast ? (
        <div
          role="status"
          className="mt-4 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium"
        >
          {toast}
        </div>
      ) : null}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr]">
        {/* Faceted Filter Sidebar */}
        <aside aria-label="Design filters" className="space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Filters
            </span>
            <button
              type="button"
              onClick={() => {
                setScope("all");
                setCategory("all");
                setStyle("all");
                setTheme("all");
                setAnimation("all");
                setComplexity("all");
                setTier("all");
                setVerifiedTool("all");
                setQ("");
                void applyFilters({
                  q: "",
                  scope: "all",
                  category: "all",
                  style: "all",
                  theme: "all",
                  animation: "all",
                  complexity: "all",
                  tier: "all",
                  verifiedTool: "all",
                });
              }}
              className="text-[11px] font-normal underline"
            >
              Reset
            </button>
          </div>

          {(
            [
              ["Style", style, setStyle, "style", ["all", "minimal", "dark", "light", "editorial", "brutalist", "futuristic", "swiss", "luxury"]],
              ["Theme", theme, setTheme, "theme", ["all", "light", "dark"]],
              ["Animation", animation, setAnimation, "animation", ["all", "hover", "scroll-animation", "micro-interaction", "marquee", "3d-animation", "text-reveal"]],
              ["Complexity", complexity, setComplexity, "complexity", ["all", "beginner", "intermediate", "advanced"]],
              ["Plan Tier", tier, setTier, "tier", ["all", "FREE", "PRO"]],
              ["Verified Tool", verifiedTool, setVerifiedTool, "verifiedTool", ["all", "claude_code", "cursor", "v0", "lovable", "bolt", "chatgpt_codex"]],
            ] as const
          ).map(([label, val, setter, key, opts]) => (
            <div key={label} className="space-y-1">
              <label htmlFor={`filter-${key}`} className="block text-xs font-medium text-[var(--text-secondary)]">
                {label}
              </label>
              <select
                id={`filter-${key}`}
                value={val}
                onChange={(e) => {
                  setter(e.target.value);
                  void applyFilters({ [key]: e.target.value });
                }}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
              >
                {opts.map((o) => (
                  <option key={o} value={o}>
                    {o === "all" ? `All ${label}` : o.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </aside>

        {/* Gallery Grid */}
        <div>
          {loading ? (
            <p className="text-xs text-[var(--text-secondary)]" role="status">
              Updating gallery...
            </p>
          ) : null}

          {designs.length === 0 ? (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
              <p className="text-sm font-medium">No matching designs found.</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Try clearing one or more filters to view all published designs.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {designs.map((d) => (
                <DesignCard
                  key={d.id}
                  design={d}
                  isSaved={savedIds.has(d.id)}
                  onToggleSave={handleToggleSave}
                  onQuickPreview={(item) => setQuickPreviewDesign(item)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Native Quick Preview Modal Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="quick-preview-title"
        onClose={() => setQuickPreviewDesign(null)}
        onClick={(e) => {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const r = dialog.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
            setQuickPreviewDesign(null);
          }
        }}
        className="m-auto w-[min(94vw,64rem)] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--text-primary)] shadow-2xl"
      >
        {quickPreviewDesign ? (
          <div className="flex flex-col">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
              <div>
                <h2 id="quick-preview-title" className="text-sm font-semibold">
                  {quickPreviewDesign.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">{quickPreviewDesign.short_description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/design/${quickPreviewDesign.slug}`}
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--surface)]"
                >
                  Open Prompt & Details
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setQuickPreviewDesign(null)}
                  aria-label="Close quick preview"
                  className="rounded-md border border-[var(--border)] p-1.5 hover:bg-[var(--surface-muted)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="h-[65vh] bg-[var(--surface-muted)]">
              <iframe
                title={`Interactive preview of ${quickPreviewDesign.title}`}
                src={`/preview-frame/${quickPreviewDesign.slug}`}
                sandbox="allow-scripts"
                className="h-full w-full border-0"
              />
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
