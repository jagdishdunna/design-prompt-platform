"use client";

import { useState } from "react";
import { Loader2, Play } from "lucide-react";
import { PERMISSION_STATUSES } from "@dpp/shared-types";
import { WebsiteInspector, type InspectorPayload } from "./WebsiteInspector";

interface SourceOption {
  id: string;
  name: string;
}

export function ExtractorWorkbench({
  sources,
  initialWebsiteId,
  initialInspector,
}: {
  sources: SourceOption[];
  initialWebsiteId?: string;
  initialInspector?: InspectorPayload | null;
}) {
  const [url, setUrl] = useState("");
  const [attribution, setAttribution] = useState("");
  const [permissionStatus, setPermissionStatus] = useState<string>("APPROVED_SOURCE");
  const [category, setCategory] = useState("landing-page");
  const [industry, setIndustry] = useState("technology");
  const [priority, setPriority] = useState(5);

  const [options, setOptions] = useState({
    captureDesktop: true,
    captureLaptop: false,
    captureTablet: true,
    captureMobile: true,
    captureFullPage: true,
    detectSections: true,
    analyseTypography: true,
    analyseColors: true,
    analyseSpacing: true,
    analyseAnimations: true,
    generatePrompts: true,
    generateDesign: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [inspector, setInspector] = useState<InspectorPayload | null>(initialInspector ?? null);
  const [activeWebsiteId, setActiveWebsiteId] = useState<string | null>(initialWebsiteId ?? null);

  function validateUrlField(val: string) {
    if (!val.trim()) {
      setUrlError("Enter an approved http:// or https:// website URL.");
      return false;
    }
    try {
      const parsed = new URL(val.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setUrlError("Only http:// and https:// URLs are supported.");
        return false;
      }
      setUrlError(null);
      return true;
    } catch {
      setUrlError("Enter a valid URL including https://");
      return false;
    }
  }

  async function refreshInspector(targetId?: string) {
    const id = targetId ?? activeWebsiteId;
    if (!id) return;
    const res = await fetch(`/api/admin/websites/${id}`);
    if (res.ok) {
      const data = (await res.json()) as InspectorPayload;
      setInspector(data);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validateUrlField(url)) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          sourceName: "Manual Submission",
          attribution: attribution.trim(),
          permissionStatus,
          category,
          industry,
          priority,
          options,
          runSync: true,
        }),
      });
      const json = (await res.json()) as {
        website?: { id: string };
        error?: { code: string; message: string };
      };
      if (!res.ok) {
        setSubmitError(json.error ? `${json.error.code}: ${json.error.message}` : "Extraction failed.");
        return;
      }
      if (json.website?.id) {
        setActiveWebsiteId(json.website.id);
        await refreshInspector(json.website.id);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Network error submitting extraction.");
    } finally {
      setSubmitting(false);
    }
  }

  const toggleOption = (key: keyof typeof options) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="extractor-form-title"
        className="space-y-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
          <div>
            <h1 id="extractor-form-title" className="text-xl font-semibold tracking-tight">
              Website Extractor
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Submit an approved URL to capture multi-viewport renders, segment sections, run structured AI analysis, and generate 17-section prompts.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="md:col-span-2">
            <label htmlFor="extractor-url" className="block text-xs font-medium">
              Website URL <span aria-hidden="true">*</span>
            </label>
            <input
              id="extractor-url"
              name="url"
              type="url"
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="https://example.com"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (urlError) setUrlError(null);
              }}
              onBlur={(e) => validateUrlField(e.target.value)}
              aria-invalid={Boolean(urlError)}
              aria-describedby="extractor-url-help"
              className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            />
            <p
              id="extractor-url-help"
              className={`mt-1 text-xs ${
                urlError ? "text-rose-600 dark:text-rose-400" : "text-[var(--text-secondary)]"
              }`}
            >
              {urlError ?? "SSRF-protected: localhost, private IPs, and metadata endpoints are strictly blocked."}
            </p>
          </div>

          <div>
            <label htmlFor="extractor-permission" className="block text-xs font-medium">
              Permission Status
            </label>
            <select
              id="extractor-permission"
              value={permissionStatus}
              onChange={(e) => setPermissionStatus(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            >
              {PERMISSION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="extractor-category" className="block text-xs font-medium">
              Category
            </label>
            <select
              id="extractor-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            >
              {[
                "landing-page",
                "saas",
                "agency",
                "portfolio",
                "ecommerce",
                "editorial",
                "startup",
                "technology",
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="extractor-attribution" className="block text-xs font-medium">
              Designer / Studio Attribution
            </label>
            <input
              id="extractor-attribution"
              type="text"
              placeholder="Optional designer or studio"
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="extractor-industry" className="block text-xs font-medium">
              Industry
            </label>
            <input
              id="extractor-industry"
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="extractor-priority" className="block text-xs font-medium">
              Processing Priority (1–10)
            </label>
            <input
              id="extractor-priority"
              type="number"
              min={1}
              max={10}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value) || 5)}
              className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <fieldset className="rounded-md border border-[var(--border)] p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Extraction & Analysis Options
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-4">
            {(
              [
                ["captureDesktop", "Capture Desktop (1440×900)"],
                ["captureLaptop", "Capture Laptop (1280×800)"],
                ["captureTablet", "Capture Tablet (768×1024)"],
                ["captureMobile", "Capture Mobile (390×844)"],
                ["captureFullPage", "Capture Full Page"],
                ["detectSections", "Detect Sections"],
                ["analyseTypography", "Analyse Typography"],
                ["analyseColors", "Analyse Colours"],
                ["analyseSpacing", "Analyse Spacing"],
                ["analyseAnimations", "Analyse Animations"],
                ["generatePrompts", "Generate 17-Section Prompts"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={() => toggleOption(key)}
                  className="h-4 w-4 accent-[var(--text-primary)]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {submitError ? (
          <div
            role="alert"
            className="rounded-md border border-rose-500/40 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-700 dark:text-rose-300"
          >
            {submitError}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Captures are isolated in <code className="font-mono">internal-captures/</code> and never auto-published.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-md bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--surface)] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Extracting & Analysing...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                Run Phase 1 Extraction
              </>
            )}
          </button>
        </div>
      </form>

      {inspector ? (
        <WebsiteInspector initialData={inspector} onRefresh={() => refreshInspector()} />
      ) : null}
    </div>
  );
}
