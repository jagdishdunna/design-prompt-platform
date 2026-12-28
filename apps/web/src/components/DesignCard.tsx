"use client";

import Link from "next/link";
import { Bookmark, ExternalLink, Eye } from "lucide-react";
import { DesignPreviewCanvas } from "./DesignPreviewCanvas";

export interface DesignCardData {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  design_scope: string;
  category_slug: string;
  styles_json: string;
  access_tier: "FREE" | "PRO";
  preview_template: string;
  source_url?: string;
  captured_image_key?: string;
  custom_thumbnail_key?: string;
  custom_video_key?: string;
  saves_count: number;
  copies_count: number;
}

export function DesignCard({
  design,
  isSaved = false,
  onToggleSave,
  onQuickPreview,
}: {
  design: DesignCardData;
  isSaved?: boolean;
  onToggleSave?: (designId: string, nextSaved: boolean) => void;
  onQuickPreview?: (design: DesignCardData) => void;
}) {
  const imageKey = design.custom_thumbnail_key || design.captured_image_key;
  const videoKey = design.custom_video_key;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--text-secondary)]">
      <div className="relative aspect-[16/10] overflow-hidden border-b border-[var(--border)] bg-[var(--surface-muted)]">
        <Link href={`/design/${design.slug}`} aria-label={`View ${design.title}`} className="block h-full w-full">
          {videoKey ? (
            <video
              src={`/api/captures/${videoKey}`}
              poster={imageKey ? `/api/captures/${imageKey}` : undefined}
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.015]"
            />
          ) : imageKey ? (
            <img
              src={`/api/captures/${imageKey}`}
              alt={`Preview of ${design.title}`}
              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.015]"
              loading="lazy"
            />
          ) : (
            <div className="pointer-events-none h-[200%] w-[200%] origin-top-left scale-50">
              <DesignPreviewCanvas template={design.preview_template} compact />
            </div>
          )}
        </Link>

        <div className="absolute right-3 top-3 flex items-center gap-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          {design.source_url ? (
            <a
              href={design.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 text-xs font-medium shadow-sm backdrop-blur-sm hover:bg-[var(--surface-muted)]"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              Preview
            </a>
          ) : onQuickPreview ? (
            <button
              type="button"
              onClick={() => onQuickPreview(design)}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 text-xs font-medium shadow-sm backdrop-blur-sm hover:bg-[var(--surface-muted)]"
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              Preview
            </button>
          ) : null}
          {onToggleSave ? (
            <button
              type="button"
              aria-pressed={isSaved}
              aria-label={isSaved ? `Remove ${design.title} from saved` : `Save ${design.title}`}
              onClick={() => onToggleSave(design.id, !isSaved)}
              className={`inline-flex items-center rounded-md border p-1.5 shadow-sm backdrop-blur-sm ${
                isSaved
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--surface)]"
                  : "border-[var(--border)] bg-[var(--surface)]/95 text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <Link href={`/design/${design.slug}`} className="truncate text-sm font-medium tracking-tight hover:underline">
          {design.title}
        </Link>
        <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)]">
          {design.category_slug}
        </span>
      </div>
    </article>
  );
}
