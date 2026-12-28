import { NextResponse } from "next/server";
import { getDb, writeAuditLog } from "@dpp/db";
import { UpdateSectionPatchSchema } from "@dpp/schemas";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: websiteId } = await params;
    const body = await req.json();
    const patch = UpdateSectionPatchSchema.parse(body);
    const db = getDb();
    const now = new Date().toISOString();

    if (patch.action === "delete") {
      db.prepare("DELETE FROM website_sections WHERE id = ? AND website_id = ?").run(
        patch.sectionId,
        websiteId
      );
      writeAuditLog("admin-studio", "DELETE_SECTION", "website", websiteId, {
        sectionId: patch.sectionId,
      });
      return NextResponse.json({ ok: true });
    }

    if (patch.action === "merge" && patch.targetSectionId) {
      const source = db
        .prepare("SELECT * FROM website_sections WHERE id = ? AND website_id = ?")
        .get(patch.sectionId, websiteId) as { bounding_box_json: string } | undefined;
      const target = db
        .prepare("SELECT * FROM website_sections WHERE id = ? AND website_id = ?")
        .get(patch.targetSectionId, websiteId) as { bounding_box_json: string } | undefined;
      if (!source || !target) {
        return NextResponse.json(
          { error: { code: "NOT_FOUND", message: "Sections to merge not found." } },
          { status: 404 }
        );
      }
      const b1 = JSON.parse(source.bounding_box_json);
      const b2 = JSON.parse(target.bounding_box_json);
      const mergedBox = {
        x: Math.min(b1.x, b2.x),
        y: Math.min(b1.y, b2.y),
        width: Math.max(b1.x + b1.width, b2.x + b2.width) - Math.min(b1.x, b2.x),
        height: Math.max(b1.y + b1.height, b2.y + b2.height) - Math.min(b1.y, b2.y),
        viewportWidth: b1.viewportWidth ?? 1440,
      };
      db.prepare(
        "UPDATE website_sections SET bounding_box_json = ?, is_manually_adjusted = 1, updated_at = ? WHERE id = ?"
      ).run(JSON.stringify(mergedBox), now, patch.sectionId);
      db.prepare("DELETE FROM website_sections WHERE id = ? AND website_id = ?").run(
        patch.targetSectionId,
        websiteId
      );
      writeAuditLog("admin-studio", "MERGE_SECTIONS", "website", websiteId, {
        kept: patch.sectionId,
        removed: patch.targetSectionId,
      });
      return NextResponse.json({ ok: true, mergedBox });
    }

    // update or reorder
    const existing = db
      .prepare("SELECT * FROM website_sections WHERE id = ? AND website_id = ?")
      .get(patch.sectionId, websiteId) as
      | { section_type: string; section_order: number; bounding_box_json: string }
      | undefined;

    if (!existing) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Section not found." } },
        { status: 404 }
      );
    }

    db.prepare(
      `UPDATE website_sections
       SET section_type = ?, section_order = ?, bounding_box_json = ?, is_manually_adjusted = 1, updated_at = ?
       WHERE id = ? AND website_id = ?`
    ).run(
      patch.sectionType ?? existing.section_type,
      patch.sectionOrder ?? existing.section_order,
      patch.boundingBox ? JSON.stringify(patch.boundingBox) : existing.bounding_box_json,
      now,
      patch.sectionId,
      websiteId
    );

    writeAuditLog("admin-studio", "UPDATE_SECTION", "website", websiteId, {
      sectionId: patch.sectionId,
      sectionType: patch.sectionType,
      sectionOrder: patch.sectionOrder,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid section patch";
    return NextResponse.json({ error: { code: "BAD_REQUEST", message } }, { status: 400 });
  }
}
