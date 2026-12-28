import { NextResponse } from "next/server";
import { getDb, newId, writeAuditLog } from "@dpp/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: promptId } = await params;
  const body = (await req.json()) as {
    renderedMarkdown?: string;
    restoreFromVersionId?: string;
  };
  const db = getDb();
  const prompt = db.prepare("SELECT * FROM prompts WHERE id = ?").get(promptId) as
    | { id: string; website_id: string; active_version_id: string }
    | undefined;
  if (!prompt) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Prompt not found" } },
      { status: 404 }
    );
  }

  let sectionsJson = "{}";
  let negativesJson = "[]";
  let markdown = body.renderedMarkdown ?? "";

  if (body.restoreFromVersionId) {
    const oldVer = db
      .prepare("SELECT * FROM prompt_versions WHERE id = ? AND prompt_id = ?")
      .get(body.restoreFromVersionId, promptId) as
      | { sections_json: string; rendered_markdown: string; negative_instructions_json: string }
      | undefined;
    if (!oldVer) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Source version not found" } },
        { status: 404 }
      );
    }
    sectionsJson = oldVer.sections_json;
    negativesJson = oldVer.negative_instructions_json;
    markdown = oldVer.rendered_markdown;
  } else {
    const curVer = db
      .prepare("SELECT * FROM prompt_versions WHERE id = ?")
      .get(prompt.active_version_id) as
      | { sections_json: string; negative_instructions_json: string }
      | undefined;
    sectionsJson = curVer?.sections_json ?? "{}";
    negativesJson = curVer?.negative_instructions_json ?? "[]";
  }

  const maxRow = db
    .prepare("SELECT COALESCE(MAX(version_number), 0) as mv FROM prompt_versions WHERE prompt_id = ?")
    .get(promptId) as { mv: number };
  const nextVersion = maxRow.mv + 1;
  const newVersionId = newId();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO prompt_versions (
      id, prompt_id, version_number, sections_json, rendered_markdown,
      negative_instructions_json, model_name, edited_by, is_published_immutable, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'human-edited', 'admin-curator', 0, ?)`
  ).run(newVersionId, promptId, nextVersion, sectionsJson, markdown, negativesJson, now);

  db.prepare("UPDATE prompts SET active_version_id = ? WHERE id = ?").run(newVersionId, promptId);

  writeAuditLog(
    "admin-curator",
    body.restoreFromVersionId ? "RESTORE_PROMPT_VERSION" : "EDIT_PROMPT",
    "website",
    prompt.website_id,
    { promptId, newVersionId, versionNumber: nextVersion }
  );

  return NextResponse.json({ ok: true, versionId: newVersionId, versionNumber: nextVersion });
}
