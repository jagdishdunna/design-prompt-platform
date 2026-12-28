import { notFound } from "next/navigation";
import { getDb, getPublishedDesignBySlug } from "@dpp/db";
import { DesignPreviewCanvas } from "@/components/DesignPreviewCanvas";

export const dynamic = "force-dynamic";

export default async function PreviewFramePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ viewport?: string }>;
}) {
  const { slug } = await params;
  const { viewport } = await searchParams;
  const design = getPublishedDesignBySlug(slug);
  if (!design) notFound();

  let capturedImageUrl: string | undefined;
  let capturedVideoUrl: string | undefined;
  const isMobile = viewport === "mobile";

  if (design.custom_video_key && !isMobile) {
    capturedVideoUrl = `/api/captures/${design.custom_video_key}`;
  }
  if (design.custom_thumbnail_key && !isMobile) {
    capturedImageUrl = `/api/captures/${design.custom_thumbnail_key}`;
  } else if (design.preview_template.startsWith("captured:")) {
    const websiteId = design.preview_template.slice("captured:".length);
    const db = getDb();
    const cap = db
      .prepare(
        isMobile
          ? `SELECT storage_key FROM website_captures
             WHERE website_id = ? AND viewport_name IN ('mobile', 'mobile_full', 'desktop')
             ORDER BY CASE viewport_name WHEN 'mobile' THEN 1 WHEN 'mobile_full' THEN 2 ELSE 3 END, captured_at DESC
             LIMIT 1`
          : `SELECT storage_key FROM website_captures
             WHERE website_id = ? AND viewport_name IN ('desktop', 'full_page')
             ORDER BY CASE viewport_name WHEN 'desktop' THEN 1 ELSE 2 END, captured_at DESC
             LIMIT 1`
      )
      .get(websiteId) as { storage_key: string } | undefined;
    if (cap?.storage_key) {
      capturedImageUrl = `/api/captures/${cap.storage_key}`;
    } else if (design.custom_thumbnail_key) {
      capturedImageUrl = `/api/captures/${design.custom_thumbnail_key}`;
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip">
      <DesignPreviewCanvas
        template={design.preview_template}
        capturedImageUrl={capturedImageUrl}
        capturedVideoUrl={capturedVideoUrl}
        title={design.title}
      />
    </div>
  );
}
