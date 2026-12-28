"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  GitMerge,
  History,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { SECTION_TYPES, type SectionType } from "@dpp/shared-types";
import { ProcessingTimeline, StatusBadge } from "@dpp/ui";

export interface InspectorPayload {
  website: {
    id: string;
    canonical_url: string;
    domain: string;
    title: string;
    source_name: string;
    category_slug: string;
    industry: string;
    designer_attribution: string;
    permission_status: string;
    processing_status: string;
    custom_thumbnail_key?: string;
    custom_video_key?: string;
    last_processed_at: string | null;
  };
  jobs: Array<{
    id: string;
    status: string;
    current_stage: string;
    completed_stages_json: string;
    error_message: string | null;
    created_at: string;
  }>;
  jobLogs: Array<{
    id: string;
    stage: string;
    level: string;
    message: string;
    created_at: string;
  }>;
  captures: Array<{
    id: string;
    viewport_name: string;
    viewport_width: number;
    viewport_height: number;
    storage_key: string;
    byte_size: number;
    http_status: number | null;
    load_time_ms: number | null;
    fonts_loaded: string;
    computed_styles_summary: string | null;
  }>;
  sections: Array<{
    id: string;
    section_type: SectionType;
    section_order: number;
    is_manually_adjusted: number;
    bounding_box_json: string;
    design_properties_json: string;
    classification_confidence: number;
    assets: Array<{ id: string; asset_type: string; storage_key: string; width: number; height: number }>;
  }>;
  analyses: Array<{
    id: string;
    provider: string;
    model_name: string;
    observed_data_json: string;
    inferred_analysis_json: string;
    raw_validated_json: string;
    confidence_score: number;
  }>;
  prompts: Array<{
    id: string;
    prompt_type: "QUICK" | "DETAILED" | "DEVELOPER";
    tool_target: string;
    active_version_id: string | null;
    version_number: number | null;
    rendered_markdown: string | null;
    sections_json: string | null;
    model_name: string | null;
    edited_by: string | null;
  }>;
  promptVersions: Array<{
    id: string;
    prompt_id: string;
    prompt_type: string;
    version_number: number;
    model_name: string;
    edited_by: string;
    created_at: string;
  }>;
}

type TabId = "captures" | "sections" | "analysis" | "prompts" | "logs";

export function WebsiteInspector({
  initialData,
  onRefresh,
}: {
  initialData: InspectorPayload;
  onRefresh: () => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("captures");
  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const [editingMarkdown, setEditingMarkdown] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);

  const latestJob = initialData.jobs[0];
  const completedStages: string[] = latestJob
    ? (JSON.parse(latestJob.completed_stages_json || "[]") as string[])
    : [];

  const latestAnalysis = initialData.analyses[0];
  const observed = latestAnalysis ? JSON.parse(latestAnalysis.observed_data_json) : null;
  const inferred = latestAnalysis ? JSON.parse(latestAnalysis.inferred_analysis_json) : null;

  const activePrompt = initialData.prompts[selectedPromptIdx];

  async function handleCopy(text: string, id: string) {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function handleSectionAction(payload: Record<string, unknown>) {
    setBusyMessage("Updating section...");
    try {
      await fetch(`/api/admin/websites/${initialData.website.id}/sections`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  async function handleSavePromptEdit() {
    if (!activePrompt || editingMarkdown === null) return;
    setBusyMessage("Saving new prompt version...");
    try {
      await fetch(`/api/admin/prompts/${activePrompt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ renderedMarkdown: editingMarkdown }),
      });
      setEditingMarkdown(null);
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  async function handleRestoreVersion(promptId: string, versionId: string) {
    setBusyMessage("Restoring prompt version...");
    try {
      await fetch(`/api/admin/prompts/${promptId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restoreFromVersionId: versionId }),
      });
      setEditingMarkdown(null);
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  async function handleReviewDecision(decision: "APPROVE" | "REJECT") {
    setBusyMessage(`Recording ${decision}...`);
    try {
      await fetch(`/api/admin/websites/${initialData.website.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  async function handleReExtract() {
    setBusyMessage("Re-running Playwright extraction...");
    try {
      await fetch(`/api/admin/websites/${initialData.website.id}/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  async function handlePublishToWebsite() {
    setBusyMessage("Publishing to Public Website...");
    try {
      const res = await fetch(`/api/admin/websites/${initialData.website.id}/publish`, {
        method: "POST",
      });
      if (res.ok) {
        const json = (await res.json()) as { slug: string };
        setPublishedSlug(json.slug);
      }
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  async function handleMediaUpload(field: "thumbnailImage" | "thumbnailVideo", file: File | null) {
    if (!file) return;
    setBusyMessage(`Uploading ${field === "thumbnailImage" ? "thumbnail image" : "thumbnail video"}...`);
    try {
      const fd = new FormData();
      fd.append(field, file);
      await fetch(`/api/admin/websites/${initialData.website.id}/media`, {
        method: "POST",
        body: fd,
      });
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  async function handleClearMedia(which: "clearImage" | "clearVideo") {
    setBusyMessage("Removing media...");
    try {
      const fd = new FormData();
      fd.append(which, "true");
      await fetch(`/api/admin/websites/${initialData.website.id}/media`, {
        method: "POST",
        body: fd,
      });
      await onRefresh();
    } finally {
      setBusyMessage(null);
    }
  }

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: "captures", label: `Captures (${initialData.captures.length})` },
    { id: "sections", label: `Sections (${initialData.sections.length})` },
    { id: "analysis", label: "AI Analysis" },
    { id: "prompts", label: `Prompts (${initialData.prompts.length})` },
    { id: "logs", label: `Job Logs (${initialData.jobLogs.length})` },
  ];

  return (
    <section
      aria-label="Extraction inspector"
      className="space-y-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      {/* Header summary */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-tight">
              {initialData.website.title || initialData.website.domain}
            </h2>
            <StatusBadge status={initialData.website.processing_status} />
            <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
              {initialData.website.permission_status}
            </span>
          </div>
          <p className="font-mono text-xs text-[var(--text-secondary)]">
            {initialData.website.canonical_url} · Source: {initialData.website.source_name} · Category:{" "}
            {initialData.website.category_slug}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {busyMessage ? (
            <span className="text-xs text-[var(--text-secondary)]" role="status">
              {busyMessage}
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleReExtract}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Re-extract
          </button>
          <button
            type="button"
            onClick={() => handleReviewDecision("APPROVE")}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
          >
            Approve Phase 1
          </button>
          <button
            type="button"
            onClick={() => handleReviewDecision("REJECT")}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={handlePublishToWebsite}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--surface)]"
          >
            Publish to Website
          </button>
        </div>
      </div>

      {publishedSlug ? (
        <div
          role="status"
          className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
        >
          Published! View live on the Public Website:{" "}
          <a
            href={`http://localhost:3020/design/${publishedSlug}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono font-semibold underline"
          >
            http://localhost:3020/design/{publishedSlug}
          </a>
        </div>
      ) : null}

      {/* Custom Thumbnail Image & Video Panel */}
      <div className="grid grid-cols-1 gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor={`thumb-img-${initialData.website.id}`} className="text-xs font-semibold">
              Thumbnail Image (Custom Override)
            </label>
            {initialData.website.custom_thumbnail_key ? (
              <button
                type="button"
                onClick={() => handleClearMedia("clearImage")}
                className="text-[11px] text-rose-600 underline dark:text-rose-400"
              >
                Remove
              </button>
            ) : null}
          </div>
          <input
            id={`thumb-img-${initialData.website.id}`}
            type="file"
            accept="image/*"
            onChange={(e) => void handleMediaUpload("thumbnailImage", e.target.files?.[0] ?? null)}
            className="block w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs file:mr-2 file:rounded file:border-0 file:bg-[var(--surface-muted)] file:px-2 file:py-1 file:text-xs"
          />
          {initialData.website.custom_thumbnail_key ? (
            <img
              src={`/api/admin/captures/${initialData.website.custom_thumbnail_key}`}
              alt="Custom thumbnail preview"
              className="max-h-36 w-full rounded border border-[var(--border)] object-cover object-top"
            />
          ) : (
            <p className="text-[11px] text-[var(--text-secondary)]">
              Optional: defaults to Playwright Desktop capture if empty.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor={`thumb-vid-${initialData.website.id}`} className="text-xs font-semibold">
              Thumbnail Video (MP4 / WebM)
            </label>
            {initialData.website.custom_video_key ? (
              <button
                type="button"
                onClick={() => handleClearMedia("clearVideo")}
                className="text-[11px] text-rose-600 underline dark:text-rose-400"
              >
                Remove
              </button>
            ) : null}
          </div>
          <input
            id={`thumb-vid-${initialData.website.id}`}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            onChange={(e) => void handleMediaUpload("thumbnailVideo", e.target.files?.[0] ?? null)}
            className="block w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs file:mr-2 file:rounded file:border-0 file:bg-[var(--surface-muted)] file:px-2 file:py-1 file:text-xs"
          />
          {initialData.website.custom_video_key ? (
            <video
              src={`/api/admin/captures/${initialData.website.custom_video_key}`}
              controls
              muted
              loop
              playsInline
              className="max-h-36 w-full rounded border border-[var(--border)] bg-black"
            />
          ) : (
            <p className="text-[11px] text-[var(--text-secondary)]">
              Optional: plays as an animated video thumbnail on public cards & previews.
            </p>
          )}
        </div>
      </div>

      {/* Pipeline timeline */}
      {latestJob ? (
        <div className="space-y-2">
          <ProcessingTimeline
            currentStage={latestJob.current_stage}
            completedStages={completedStages}
            status={latestJob.status}
          />
          {latestJob.error_message ? (
            <p
              role="alert"
              className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-mono text-xs text-rose-700 dark:text-rose-300"
            >
              {latestJob.error_message}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Accessible Tablist */}
      <div className="border-b border-[var(--border)]">
        <div role="tablist" aria-label="Inspector views" className="flex gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`relative shrink-0 px-3.5 py-2 text-sm font-medium transition-colors ${
                  selected
                    ? "text-[var(--text-primary)] after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels */}
      <div role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="pt-1">
        {activeTab === "captures" ? (
          <div className="space-y-6">
            {initialData.captures.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">No screenshots captured yet.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {initialData.captures.map((cap) => (
                  <figure
                    key={cap.id}
                    className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
                      <span className="font-mono font-medium uppercase">{cap.viewport_name}</span>
                      <span className="font-mono text-[var(--text-secondary)]">
                        {cap.viewport_width}×{cap.viewport_height} · {(cap.byte_size / 1024).toFixed(1)} KB
                      </span>
                    </div>
                    <div className="max-h-96 overflow-auto p-2">
                      <img
                        src={`/api/admin/captures/${cap.storage_key}`}
                        alt={`${cap.viewport_name} capture of ${initialData.website.domain}`}
                        className="h-auto w-full rounded border border-[var(--border)]"
                        loading="lazy"
                      />
                    </div>
                  </figure>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {activeTab === "sections" ? (
          <div className="space-y-4">
            {initialData.sections.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">No sections detected.</p>
            ) : (
              initialData.sections.map((sec, idx) => {
                const box = JSON.parse(sec.bounding_box_json) as {
                  x: number;
                  y: number;
                  width: number;
                  height: number;
                };
                const props = JSON.parse(sec.design_properties_json) as Record<string, unknown>;
                const nextSec = initialData.sections[idx + 1];
                const crop = sec.assets[0];

                return (
                  <div
                    key={sec.id}
                    className="grid grid-cols-1 gap-4 rounded-lg border border-[var(--border)] p-4 lg:grid-cols-[260px_1fr]"
                  >
                    <div className="overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-muted)]">
                      {crop ? (
                        <img
                          src={`/api/admin/captures/${crop.storage_key}`}
                          alt={`Section ${sec.section_order} (${sec.section_type})`}
                          className="max-h-48 w-full object-cover object-top"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-32 items-center justify-center text-xs text-[var(--text-secondary)]">
                          No crop image
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-[var(--text-secondary)]">
                              #{sec.section_order}
                            </span>
                            <label className="sr-only" htmlFor={`sec-type-${sec.id}`}>
                              Section type
                            </label>
                            <select
                              id={`sec-type-${sec.id}`}
                              value={sec.section_type}
                              onChange={(e) =>
                                handleSectionAction({
                                  action: "update",
                                  sectionId: sec.id,
                                  sectionType: e.target.value,
                                })
                              }
                              className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium"
                            >
                              {SECTION_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                              conf: {(sec.classification_confidence * 100).toFixed(0)}%
                            </span>
                            {sec.is_manually_adjusted ? (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                                EDITED
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {nextSec ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSectionAction({
                                    action: "merge",
                                    sectionId: sec.id,
                                    targetSectionId: nextSec.id,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-xs hover:bg-[var(--surface-muted)]"
                              >
                                <GitMerge className="h-3 w-3" aria-hidden="true" />
                                Merge Next
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() =>
                                handleSectionAction({
                                  action: "delete",
                                  sectionId: sec.id,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded border border-rose-500/30 px-2 py-1 text-xs text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Remove
                            </button>
                          </div>
                        </div>

                        <p className="font-mono text-xs text-[var(--text-secondary)]">
                          BBox: x={box.x}, y={box.y}, w={box.width}, h={box.height} · Display:{" "}
                          {String(props.display ?? "block")} · Bg: {String(props.backgroundColor ?? "—")}
                        </p>
                        {props.rationale ? (
                          <p className="text-xs text-[var(--text-secondary)]">{String(props.rationale)}</p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : null}

        {activeTab === "analysis" ? (
          !latestAnalysis ? (
            <p className="text-sm text-[var(--text-secondary)]">No AI analysis stored yet.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                <span className="font-mono">
                  Model: {latestAnalysis.provider}/{latestAnalysis.model_name}
                </span>
                <span className="font-mono">
                  Confidence: {(latestAnalysis.confidence_score * 100).toFixed(0)}%
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Observed DOM Truth (Deterministic)
                  </h3>
                  <pre className="mt-2 max-h-96 overflow-auto font-mono text-xs leading-relaxed">
                    {JSON.stringify(observed, null, 2)}
                  </pre>
                </div>

                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    AI Inferred Design Structure
                  </h3>
                  <pre className="mt-2 max-h-96 overflow-auto font-mono text-xs leading-relaxed">
                    {JSON.stringify(inferred, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )
        ) : null}

        {activeTab === "prompts" ? (
          initialData.prompts.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No prompts generated yet.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {initialData.prompts.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPromptIdx(idx);
                        setEditingMarkdown(null);
                      }}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selectedPromptIdx === idx
                          ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--surface)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {p.prompt_type} (v{p.version_number ?? 1})
                    </button>
                  ))}
                </div>

                {activePrompt?.rendered_markdown ? (
                  <div className="flex items-center gap-2">
                    {editingMarkdown === null ? (
                      <button
                        type="button"
                        onClick={() => setEditingMarkdown(activePrompt.rendered_markdown ?? "")}
                        className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
                      >
                        Edit Prompt
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSavePromptEdit}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--surface)]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        Save Version
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          editingMarkdown ?? activePrompt.rendered_markdown ?? "",
                          activePrompt.id
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
                    >
                      {copiedId === activePrompt.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy Prompt
                        </>
                      )}
                    </button>
                  </div>
                ) : null}
              </div>

              {activePrompt ? (
                editingMarkdown !== null ? (
                  <textarea
                    aria-label="Edit prompt markdown"
                    value={editingMarkdown}
                    onChange={(e) => setEditingMarkdown(e.target.value)}
                    rows={20}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4 font-mono text-xs leading-relaxed"
                  />
                ) : (
                  <pre className="max-h-[540px] overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4 font-mono text-xs leading-relaxed">
                    {activePrompt.rendered_markdown}
                  </pre>
                )
              ) : null}

              {initialData.promptVersions.length > 0 && activePrompt ? (
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    Version History ({activePrompt.prompt_type})
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {initialData.promptVersions
                      .filter((v) => v.prompt_id === activePrompt.id)
                      .map((v) => (
                        <li
                          key={v.id}
                          className="flex items-center justify-between rounded bg-[var(--surface-muted)] px-2.5 py-1.5 font-mono"
                        >
                          <span>
                            v{v.version_number} · {v.edited_by} · {v.model_name}
                          </span>
                          {v.id !== activePrompt.active_version_id ? (
                            <button
                              type="button"
                              onClick={() => handleRestoreVersion(activePrompt.id, v.id)}
                              className="underline hover:text-[var(--text-primary)]"
                            >
                              Restore
                            </button>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">ACTIVE</span>
                          )}
                        </li>
                      ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )
        ) : null}

        {activeTab === "logs" ? (
          <div className="table-wrapper rounded-lg border border-[var(--border)]">
            <table>
              <caption className="sr-only">Processing job execution logs</caption>
              <thead>
                <tr className="border-b border-[var(--border)] text-left font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                  <th scope="col" className="px-3 py-2">
                    Time
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Stage
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Level
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Message
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono text-xs">
                {initialData.jobLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-3 py-2 text-[var(--text-secondary)]">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{log.stage}</td>
                    <td className="whitespace-nowrap px-3 py-2 uppercase">{log.level}</td>
                    <td className="px-3 py-2">{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
}
