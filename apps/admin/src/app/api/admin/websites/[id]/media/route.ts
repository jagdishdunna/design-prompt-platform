import path from "node:path";
import { NextResponse } from "next/server";
import { getDb, writeAuditLog, writePrivateAsset } from "@dpp/db";

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

function safeExtension(filename: string, mimeType: string, fallback: string): string {
  const ext = path.extname(filename || "").toLowerCase();
  if (/^\.[a-z0-9]{2,5}$/.test(ext)) return ext;
  if (mimeType.includes("webp")) return ".webp";
  if (mimeType.includes("png")) return ".png";
  if (mimeType.includes("jpeg") || mimeType.includes("jpg")) return ".jpg";
  if (mimeType.includes("webm")) return ".webm";
  if (mimeType.includes("mp4")) return ".mp4";
  return fallback;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: websiteId } = await params;
    const db = getDb();
    const website = db
      .prepare("SELECT id, canonical_url, custom_thumbnail_key, custom_video_key FROM discovered_websites WHERE id = ?")
      .get(websiteId) as
      | { id: string; canonical_url: string; custom_thumbnail_key: string; custom_video_key: string }
      | undefined;

    if (!website) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Website not found." } }, { status: 404 });
    }

    const form = await req.formData();
    let customThumbnailKey = website.custom_thumbnail_key ?? "";
    let customVideoKey = website.custom_video_key ?? "";

    if (form.get("clearImage") === "true") {
      customThumbnailKey = "";
    }
    if (form.get("clearVideo") === "true") {
      customVideoKey = "";
    }

    const imgFile = form.get("thumbnailImage");
    if (imgFile instanceof File && imgFile.size > 0) {
      if (imgFile.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: { code: "TOO_LARGE", message: "Image exceeds 50MB limit." } }, { status: 400 });
      }
      if (imgFile.type && !imgFile.type.startsWith("image/")) {
        return NextResponse.json({ error: { code: "INVALID_TYPE", message: "Thumbnail image must be an image file." } }, { status: 400 });
      }
      const buf = Buffer.from(await imgFile.arrayBuffer());
      const ext = safeExtension(imgFile.name, imgFile.type, ".png");
      const meta = writePrivateAsset(`${websiteId}/custom/thumb_${Date.now()}${ext}`, buf, imgFile.type || "image/png");
      customThumbnailKey = meta.key;
    }

    const vidFile = form.get("thumbnailVideo");
    if (vidFile instanceof File && vidFile.size > 0) {
      if (vidFile.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: { code: "TOO_LARGE", message: "Video exceeds 50MB limit." } }, { status: 400 });
      }
      if (vidFile.type && !vidFile.type.startsWith("video/")) {
        return NextResponse.json({ error: { code: "INVALID_TYPE", message: "Thumbnail video must be a video file." } }, { status: 400 });
      }
      const buf = Buffer.from(await vidFile.arrayBuffer());
      const ext = safeExtension(vidFile.name, vidFile.type, ".mp4");
      const meta = writePrivateAsset(`${websiteId}/custom/video_${Date.now()}${ext}`, buf, vidFile.type || "video/mp4");
      customVideoKey = meta.key;
    }

    db.prepare("UPDATE discovered_websites SET custom_thumbnail_key = ?, custom_video_key = ? WHERE id = ?").run(
      customThumbnailKey,
      customVideoKey,
      websiteId
    );

    // Sync immediately to already-published design row if present
    db.prepare(
      `UPDATE designs
       SET custom_thumbnail_key = ?,
           custom_video_key = ?,
           captured_image_key = CASE WHEN ? != '' THEN ? ELSE captured_image_key END
       WHERE preview_template = ? OR source_url = ?`
    ).run(
      customThumbnailKey,
      customVideoKey,
      customThumbnailKey,
      customThumbnailKey,
      `captured:${websiteId}`,
      website.canonical_url
    );

    writeAuditLog("admin-studio", "UPDATE_THUMBNAIL_MEDIA", "website", websiteId, {
      customThumbnailKey,
      customVideoKey,
    });

    return NextResponse.json({ ok: true, customThumbnailKey, customVideoKey });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "UPLOAD_FAILED", message: err instanceof Error ? err.message : "Upload failed" } },
      { status: 400 }
    );
  }
}
