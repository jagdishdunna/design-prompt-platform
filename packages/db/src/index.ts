import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import {
  DEFAULT_VIEWPORTS,
  INITIAL_INSPIRATION_SOURCES,
  getDatabasePath,
} from "@dpp/configuration";
import { seedPublicPlatformData } from "./public-seed";
import type {
  BoundingBox,
  ExtractionOptions,
  ExtractionSummaryStats,
  PermissionStatus,
  ProcessingStatus,
  Prompt17Sections,
  PromptType,
  SectionType,
  ToolTarget,
} from "@dpp/shared-types";

export * from "./storage";
export * from "./public-repo";

let singletonDb: DatabaseSync | null = null;
let initializedPath: string | null = null;

function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}

function toPlainRow<T extends Record<string, unknown>>(row: T | undefined): T | undefined {
  return row ? { ...row } : undefined;
}

function toPlainRows<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.map((r) => ({ ...r }));
}

export function getDb(customPath?: string): DatabaseSync {
  const dbPath = customPath ?? getDatabasePath();
  if (singletonDb && initializedPath === dbPath) {
    return singletonDb;
  }
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
  const db = new sqlite.DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  runPhase1Schema(db);
  seedDefaults(db);
  singletonDb = db;
  initializedPath = dbPath;
  return db;
}

export function resetDbForTests(): void {
  if (singletonDb) {
    try {
      singletonDb.close();
    } catch {
      // ignore close errors
    }
  }
  singletonDb = null;
  initializedPath = null;
}

function runPhase1Schema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS inspiration_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      base_url TEXT NOT NULL UNIQUE,
      source_type TEXT NOT NULL,
      is_allowlisted INTEGER NOT NULL DEFAULT 1,
      daily_limit INTEGER NOT NULL DEFAULT 10,
      rate_limit_rpm INTEGER NOT NULL DEFAULT 10,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS source_permissions (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL REFERENCES inspiration_sources(id) ON DELETE CASCADE,
      allow_screenshots INTEGER NOT NULL DEFAULT 0,
      allow_recordings INTEGER NOT NULL DEFAULT 0,
      allow_automated_crawl INTEGER NOT NULL DEFAULT 0,
      requires_attribution INTEGER NOT NULL DEFAULT 1,
      notes TEXT,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS discovered_websites (
      id TEXT PRIMARY KEY,
      source_id TEXT REFERENCES inspiration_sources(id) ON DELETE SET NULL,
      source_name TEXT NOT NULL,
      submitted_url TEXT NOT NULL,
      canonical_url TEXT NOT NULL UNIQUE,
      domain TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      category_slug TEXT NOT NULL DEFAULT 'landing-page',
      industry TEXT NOT NULL DEFAULT 'technology',
      designer_attribution TEXT NOT NULL DEFAULT '',
      source_reference_url TEXT NOT NULL DEFAULT '',
      permission_status TEXT NOT NULL DEFAULT 'UNKNOWN',
      processing_status TEXT NOT NULL DEFAULT 'DISCOVERED',
      relevance_score REAL NOT NULL DEFAULT 0.8,
      duplicate_of_id TEXT,
      discovered_at TEXT NOT NULL,
      last_processed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS processing_jobs (
      id TEXT PRIMARY KEY,
      website_id TEXT NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
      job_type TEXT NOT NULL,
      status TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 5,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 3,
      options_json TEXT NOT NULL,
      idempotency_key TEXT UNIQUE,
      current_stage TEXT NOT NULL DEFAULT 'QUEUED',
      completed_stages_json TEXT NOT NULL DEFAULT '[]',
      error_message TEXT,
      started_at TEXT,
      completed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS processing_job_logs (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES processing_jobs(id) ON DELETE CASCADE,
      stage TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'info',
      message TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS website_captures (
      id TEXT PRIMARY KEY,
      website_id TEXT NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
      job_id TEXT NOT NULL REFERENCES processing_jobs(id) ON DELETE CASCADE,
      viewport_name TEXT NOT NULL,
      viewport_width INTEGER NOT NULL,
      viewport_height INTEGER NOT NULL,
      storage_bucket TEXT NOT NULL DEFAULT 'internal-captures',
      storage_key TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      byte_size INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      dom_snapshot_key TEXT,
      computed_styles_summary TEXT,
      http_status INTEGER,
      final_url TEXT,
      load_time_ms INTEGER,
      fonts_loaded TEXT NOT NULL DEFAULT '[]',
      captured_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS website_sections (
      id TEXT PRIMARY KEY,
      website_id TEXT NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
      capture_id TEXT REFERENCES website_captures(id) ON DELETE SET NULL,
      section_type TEXT NOT NULL,
      section_order INTEGER NOT NULL,
      is_manually_adjusted INTEGER NOT NULL DEFAULT 0,
      bounding_box_json TEXT NOT NULL,
      design_properties_json TEXT NOT NULL DEFAULT '{}',
      ai_classification TEXT NOT NULL DEFAULT '',
      classification_confidence REAL NOT NULL DEFAULT 0.75,
      processing_status TEXT NOT NULL DEFAULT 'SEGMENTING',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS section_assets (
      id TEXT PRIMARY KEY,
      section_id TEXT NOT NULL REFERENCES website_sections(id) ON DELETE CASCADE,
      asset_type TEXT NOT NULL,
      storage_key TEXT NOT NULL,
      width INTEGER NOT NULL,
      height INTEGER NOT NULL,
      mime_type TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_analysis_results (
      id TEXT PRIMARY KEY,
      website_id TEXT NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
      section_id TEXT REFERENCES website_sections(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      model_name TEXT NOT NULL,
      schema_version TEXT NOT NULL DEFAULT '1.0.0',
      observed_data_json TEXT NOT NULL,
      inferred_analysis_json TEXT NOT NULL,
      raw_validated_json TEXT NOT NULL,
      confidence_score REAL NOT NULL,
      validation_retries INTEGER NOT NULL DEFAULT 0,
      is_valid INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id TEXT PRIMARY KEY,
      job_id TEXT REFERENCES processing_jobs(id) ON DELETE SET NULL,
      provider TEXT NOT NULL,
      model_name TEXT NOT NULL,
      task_type TEXT NOT NULL,
      prompt_tokens INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      cost_usd REAL NOT NULL DEFAULT 0,
      latency_ms INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prompts (
      id TEXT PRIMARY KEY,
      website_id TEXT NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
      section_id TEXT REFERENCES website_sections(id) ON DELETE SET NULL,
      prompt_type TEXT NOT NULL,
      tool_target TEXT NOT NULL DEFAULT 'universal',
      access_tier TEXT NOT NULL DEFAULT 'FREE',
      active_version_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prompt_versions (
      id TEXT PRIMARY KEY,
      prompt_id TEXT NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      sections_json TEXT NOT NULL,
      rendered_markdown TEXT NOT NULL,
      negative_instructions_json TEXT NOT NULL,
      model_name TEXT NOT NULL DEFAULT 'deterministic-v1',
      edited_by TEXT NOT NULL DEFAULT 'system',
      is_published_immutable INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE(prompt_id, version_number)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      diff_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_by TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      plan_tier TEXT NOT NULL DEFAULT 'FREE',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS designs (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      short_description TEXT NOT NULL,
      design_scope TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      industry TEXT NOT NULL,
      styles_json TEXT NOT NULL,
      theme_mode TEXT NOT NULL,
      animation_type TEXT NOT NULL,
      primary_colors_json TEXT NOT NULL,
      recommended_tech_json TEXT NOT NULL,
      verified_tools_json TEXT NOT NULL,
      complexity TEXT NOT NULL,
      access_tier TEXT NOT NULL DEFAULT 'FREE',
      is_featured INTEGER NOT NULL DEFAULT 0,
      preview_template TEXT NOT NULL,
      typography_json TEXT NOT NULL,
      layout_json TEXT NOT NULL,
      animations_json TEXT NOT NULL,
      quality_score INTEGER NOT NULL DEFAULT 90,
      saves_count INTEGER NOT NULL DEFAULT 0,
      copies_count INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      attribution TEXT NOT NULL DEFAULT '',
      license TEXT NOT NULL DEFAULT 'Original Platform Implementation (MIT Prompt)',
      source_url TEXT NOT NULL DEFAULT '',
      captured_image_key TEXT NOT NULL DEFAULT '',
      custom_thumbnail_key TEXT NOT NULL DEFAULT '',
      custom_video_key TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'PUBLISHED',
      published_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS design_prompts (
      id TEXT PRIMARY KEY,
      design_id TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
      prompt_type TEXT NOT NULL,
      tool_target TEXT NOT NULL DEFAULT 'universal',
      access_tier TEXT NOT NULL DEFAULT 'FREE',
      rendered_markdown TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_designs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      design_id TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, design_id)
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collection_items (
      id TEXT PRIMARY KEY,
      collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      design_id TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(collection_id, design_id)
    );

    CREATE TABLE IF NOT EXISTS prompt_copy_events (
      id TEXT PRIMARY KEY,
      design_id TEXT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
      user_id TEXT,
      prompt_type TEXT NOT NULL,
      tool_target TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS community_submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      submitted_url TEXT NOT NULL,
      title TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_feedback (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      design_id TEXT,
      rating INTEGER NOT NULL DEFAULT 5,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe additive columns for existing Phase 1/2 SQLite databases
  const cols = db.prepare("PRAGMA table_info(designs)").all() as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has("source_url")) {
    db.exec("ALTER TABLE designs ADD COLUMN source_url TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has("captured_image_key")) {
    db.exec("ALTER TABLE designs ADD COLUMN captured_image_key TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has("custom_thumbnail_key")) {
    db.exec("ALTER TABLE designs ADD COLUMN custom_thumbnail_key TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has("custom_video_key")) {
    db.exec("ALTER TABLE designs ADD COLUMN custom_video_key TEXT NOT NULL DEFAULT '';");
  }

  const wCols = db.prepare("PRAGMA table_info(discovered_websites)").all() as Array<{ name: string }>;
  const wColNames = new Set(wCols.map((c) => c.name));
  if (!wColNames.has("custom_thumbnail_key")) {
    db.exec("ALTER TABLE discovered_websites ADD COLUMN custom_thumbnail_key TEXT NOT NULL DEFAULT '';");
  }
  if (!wColNames.has("custom_video_key")) {
    db.exec("ALTER TABLE discovered_websites ADD COLUMN custom_video_key TEXT NOT NULL DEFAULT '';");
  }
}

function seedDefaults(db: DatabaseSync): void {
  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM inspiration_sources").get() as {
    cnt: number;
  };
  if (countRow.cnt === 0) {
    const insertSource = db.prepare(`
      INSERT INTO inspiration_sources (id, name, base_url, source_type, is_allowlisted, daily_limit, rate_limit_rpm, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const insertPerm = db.prepare(`
      INSERT INTO source_permissions (id, source_id, allow_screenshots, allow_recordings, allow_automated_crawl, requires_attribution, notes, reviewed_at)
      VALUES (?, ?, 0, 0, ?, 1, 'Phase 1 default internal research policy (original synthesis only publicly)', ?)
    `);
    const ts = nowIso();
    for (const s of INITIAL_INSPIRATION_SOURCES) {
      const id = newId();
      insertSource.run(id, s.name, s.baseUrl, s.sourceType, s.isAllowlisted ? 1 : 0, s.dailyLimit, 10, ts);
      insertPerm.run(newId(), id, s.sourceType !== "manual" ? 1 : 0, ts);
    }
  }

  const vpRow = db.prepare("SELECT key FROM system_settings WHERE key = 'viewports'").get();
  if (!vpRow) {
    db.prepare(
      "INSERT INTO system_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, 'system', ?)"
    ).run("viewports", JSON.stringify(DEFAULT_VIEWPORTS), nowIso());
  }

  seedPublicPlatformData(db);

  // Sync source_url, captured_image_key, and featured visibility for any websites already published
  const publishedSites = db
    .prepare(
      `SELECT w.id, w.canonical_url,
         (SELECT storage_key FROM website_captures c
          WHERE c.website_id = w.id AND c.viewport_name IN ('desktop', 'full_page')
          ORDER BY CASE c.viewport_name WHEN 'desktop' THEN 1 ELSE 2 END, c.captured_at DESC LIMIT 1) as cap_key
       FROM discovered_websites w WHERE w.processing_status = 'PUBLISHED'`
    )
    .all() as Array<{ id: string; canonical_url: string; cap_key: string | null }>;
  for (const s of publishedSites) {
    db.prepare(
      `UPDATE designs
       SET source_url = CASE WHEN source_url = '' THEN ? ELSE source_url END,
           captured_image_key = CASE WHEN captured_image_key = '' THEN ? ELSE captured_image_key END,
           preview_template = ?,
           is_featured = 1
       WHERE preview_template = ? OR source_url = ?`
    ).run(
      s.canonical_url,
      s.cap_key ?? "",
      `captured:${s.id}`,
      `captured:${s.id}`,
      s.canonical_url
    );
  }
}

// ---------- Repository Functions ----------

export interface WebsiteRow {
  id: string;
  source_id: string | null;
  source_name: string;
  submitted_url: string;
  canonical_url: string;
  domain: string;
  title: string;
  category_slug: string;
  industry: string;
  designer_attribution: string;
  source_reference_url: string;
  permission_status: PermissionStatus;
  processing_status: ProcessingStatus;
  relevance_score: number;
  custom_thumbnail_key?: string;
  custom_video_key?: string;
  discovered_at: string;
  last_processed_at: string | null;
}

export function listSources() {
  const db = getDb();
  return toPlainRows(
    db
      .prepare(
        `SELECT s.*, p.allow_screenshots, p.allow_recordings, p.allow_automated_crawl, p.requires_attribution, p.notes
         FROM inspiration_sources s
         LEFT JOIN source_permissions p ON p.source_id = s.id
         ORDER BY s.name ASC`
      )
      .all()
  );
}

export function upsertSource(input: {
  name: string;
  baseUrl: string;
  sourceType: string;
  isAllowlisted: boolean;
  dailyLimit: number;
}) {
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM inspiration_sources WHERE base_url = ?")
    .get(input.baseUrl) as { id: string } | undefined;
  const ts = nowIso();
  if (existing) {
    db.prepare(
      "UPDATE inspiration_sources SET name = ?, source_type = ?, is_allowlisted = ?, daily_limit = ? WHERE id = ?"
    ).run(input.name, input.sourceType, input.isAllowlisted ? 1 : 0, input.dailyLimit, existing.id);
    return existing.id;
  }
  const id = newId();
  db.prepare(
    `INSERT INTO inspiration_sources (id, name, base_url, source_type, is_allowlisted, daily_limit, rate_limit_rpm, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 10, 1, ?)`
  ).run(id, input.name, input.baseUrl, input.sourceType, input.isAllowlisted ? 1 : 0, input.dailyLimit, ts);
  db.prepare(
    `INSERT INTO source_permissions (id, source_id, allow_screenshots, allow_recordings, allow_automated_crawl, requires_attribution, notes, reviewed_at)
     VALUES (?, ?, 0, 0, ?, 1, 'Configured via Admin Sources', ?)`
  ).run(newId(), id, input.isAllowlisted ? 1 : 0, ts);
  return id;
}

export function createOrReuseWebsite(input: {
  sourceId?: string;
  sourceName: string;
  submittedUrl: string;
  canonicalUrl: string;
  domain: string;
  categorySlug: string;
  industry: string;
  attribution: string;
  permissionStatus: PermissionStatus;
}): { website: WebsiteRow; deduplicated: boolean } {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM discovered_websites WHERE canonical_url = ?")
    .get(input.canonicalUrl) as WebsiteRow | undefined;
  if (existing) {
    db.prepare(
      `UPDATE discovered_websites
       SET category_slug = ?, industry = ?, designer_attribution = ?, permission_status = ?
       WHERE id = ?`
    ).run(
      input.categorySlug,
      input.industry,
      input.attribution || existing.designer_attribution,
      input.permissionStatus,
      existing.id
    );
    const updated = toPlainRow(
      db.prepare("SELECT * FROM discovered_websites WHERE id = ?").get(existing.id)
    ) as unknown as WebsiteRow;
    return { website: updated, deduplicated: true };
  }

  const id = newId();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO discovered_websites (
      id, source_id, source_name, submitted_url, canonical_url, domain,
      title, category_slug, industry, designer_attribution, source_reference_url,
      permission_status, processing_status, relevance_score, discovered_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DISCOVERED', 0.85, ?)`
  ).run(
    id,
    input.sourceId ?? null,
    input.sourceName,
    input.submittedUrl,
    input.canonicalUrl,
    input.domain,
    input.domain,
    input.categorySlug,
    input.industry,
    input.attribution,
    input.submittedUrl,
    input.permissionStatus,
    ts
  );
  const created = toPlainRow(
    db.prepare("SELECT * FROM discovered_websites WHERE id = ?").get(id)
  ) as unknown as WebsiteRow;
  return { website: created, deduplicated: false };
}

export function updateWebsiteStatus(
  websiteId: string,
  status: ProcessingStatus,
  title?: string
): void {
  const db = getDb();
  if (title) {
    db.prepare(
      "UPDATE discovered_websites SET processing_status = ?, title = ?, last_processed_at = ? WHERE id = ?"
    ).run(status, title, nowIso(), websiteId);
  } else {
    db.prepare(
      "UPDATE discovered_websites SET processing_status = ?, last_processed_at = ? WHERE id = ?"
    ).run(status, nowIso(), websiteId);
  }
}

export function createProcessingJob(input: {
  websiteId: string;
  jobType: string;
  priority: number;
  options: ExtractionOptions;
  idempotencyKey?: string;
}) {
  const db = getDb();
  if (input.idempotencyKey) {
    const existing = db
      .prepare("SELECT * FROM processing_jobs WHERE idempotency_key = ?")
      .get(input.idempotencyKey);
    if (existing) return existing as Record<string, unknown>;
  }
  const id = newId();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO processing_jobs (
      id, website_id, job_type, status, priority, attempts, max_attempts,
      options_json, idempotency_key, current_stage, completed_stages_json, created_at
    ) VALUES (?, ?, ?, 'QUEUED', ?, 0, 3, ?, ?, 'QUEUED', '[]', ?)`
  ).run(
    id,
    input.websiteId,
    input.jobType,
    input.priority,
    JSON.stringify(input.options),
    input.idempotencyKey ?? null,
    ts
  );
  updateWebsiteStatus(input.websiteId, "QUEUED");
  appendJobLog(id, "QUEUED", "info", "Extraction job queued for Phase 1 pipeline");
  return toPlainRow(db.prepare("SELECT * FROM processing_jobs WHERE id = ?").get(id)) as Record<
    string,
    unknown
  >;
}

export function appendJobLog(
  jobId: string,
  stage: string,
  level: "info" | "warn" | "error",
  message: string,
  metadata: Record<string, unknown> = {}
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO processing_job_logs (id, job_id, stage, level, message, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(newId(), jobId, stage, level, message, JSON.stringify(metadata), nowIso());
}

export function updateJobStage(
  jobId: string,
  status: ProcessingStatus,
  currentStage: string,
  completedStages: string[],
  errorMessage?: string | null
): void {
  const db = getDb();
  const startedAt = status === "CAPTURING" ? nowIso() : undefined;
  const completedAt =
    status === "PENDING_REVIEW" || status === "FAILED" || status === "APPROVED" || status === "REJECTED"
      ? nowIso()
      : undefined;
  const current = db.prepare("SELECT started_at, attempts FROM processing_jobs WHERE id = ?").get(jobId) as
    | { started_at: string | null; attempts: number }
    | undefined;
  db.prepare(
    `UPDATE processing_jobs
     SET status = ?, current_stage = ?, completed_stages_json = ?, error_message = ?,
         started_at = COALESCE(?, started_at), completed_at = COALESCE(?, completed_at),
         attempts = ?
     WHERE id = ?`
  ).run(
    status,
    currentStage,
    JSON.stringify(completedStages),
    errorMessage ?? null,
    startedAt ?? current?.started_at ?? null,
    completedAt ?? null,
    status === "CAPTURING" ? (current?.attempts ?? 0) + 1 : (current?.attempts ?? 0),
    jobId
  );
}

export function saveCapture(input: {
  websiteId: string;
  jobId: string;
  viewportName: string;
  viewportWidth: number;
  viewportHeight: number;
  storageKey: string;
  mimeType: string;
  byteSize: number;
  sha256: string;
  domSnapshotKey?: string;
  computedStylesSummary?: Record<string, unknown>;
  httpStatus?: number;
  finalUrl?: string;
  loadTimeMs?: number;
  fontsLoaded?: string[];
}): string {
  const db = getDb();
  const id = newId();
  db.prepare(
    `INSERT INTO website_captures (
      id, website_id, job_id, viewport_name, viewport_width, viewport_height,
      storage_bucket, storage_key, mime_type, byte_size, sha256,
      dom_snapshot_key, computed_styles_summary, http_status, final_url, load_time_ms, fonts_loaded, captured_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'internal-captures', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.websiteId,
    input.jobId,
    input.viewportName,
    input.viewportWidth,
    input.viewportHeight,
    input.storageKey,
    input.mimeType,
    input.byteSize,
    input.sha256,
    input.domSnapshotKey ?? null,
    input.computedStylesSummary ? JSON.stringify(input.computedStylesSummary) : null,
    input.httpStatus ?? null,
    input.finalUrl ?? null,
    input.loadTimeMs ?? null,
    JSON.stringify(input.fontsLoaded ?? []),
    nowIso()
  );
  return id;
}

export function replaceWebsiteSections(
  websiteId: string,
  captureId: string | null,
  sections: Array<{
    sectionType: SectionType;
    sectionOrder: number;
    boundingBox: BoundingBox;
    designProperties: Record<string, unknown>;
    aiClassification: string;
    confidence: number;
    assets: Array<{ assetType: string; storageKey: string; width: number; height: number; mimeType: string }>;
  }>
): string[] {
  const db = getDb();
  db.prepare("DELETE FROM website_sections WHERE website_id = ?").run(websiteId);
  const ts = nowIso();
  const ids: string[] = [];
  const insSec = db.prepare(
    `INSERT INTO website_sections (
      id, website_id, capture_id, section_type, section_order, is_manually_adjusted,
      bounding_box_json, design_properties_json, ai_classification, classification_confidence,
      processing_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'SEGMENTING', ?, ?)`
  );
  const insAsset = db.prepare(
    `INSERT INTO section_assets (id, section_id, asset_type, storage_key, width, height, mime_type, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const s of sections) {
    const sid = newId();
    ids.push(sid);
    insSec.run(
      sid,
      websiteId,
      captureId,
      s.sectionType,
      s.sectionOrder,
      JSON.stringify(s.boundingBox),
      JSON.stringify(s.designProperties),
      s.aiClassification,
      s.confidence,
      ts,
      ts
    );
    for (const a of s.assets) {
      insAsset.run(newId(), sid, a.assetType, a.storageKey, a.width, a.height, a.mimeType, ts);
    }
  }
  return ids;
}

export function saveAIAnalysisResult(input: {
  websiteId: string;
  sectionId: string | null;
  provider: string;
  modelName: string;
  observedData: Record<string, unknown>;
  inferredAnalysis: Record<string, unknown>;
  rawValidated: Record<string, unknown>;
  confidenceScore: number;
  validationRetries: number;
  jobId: string;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  latencyMs: number;
}): string {
  const db = getDb();
  const id = newId();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO ai_analysis_results (
      id, website_id, section_id, provider, model_name, schema_version,
      observed_data_json, inferred_analysis_json, raw_validated_json,
      confidence_score, validation_retries, is_valid, created_at
    ) VALUES (?, ?, ?, ?, ?, '1.0.0', ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    id,
    input.websiteId,
    input.sectionId,
    input.provider,
    input.modelName,
    JSON.stringify(input.observedData),
    JSON.stringify(input.inferredAnalysis),
    JSON.stringify(input.rawValidated),
    input.confidenceScore,
    input.validationRetries,
    ts
  );
  db.prepare(
    `INSERT INTO ai_usage_logs (id, job_id, provider, model_name, task_type, prompt_tokens, completion_tokens, cost_usd, latency_ms, created_at)
     VALUES (?, ?, ?, ?, 'visual_analysis', ?, ?, ?, ?, ?)`
  ).run(
    newId(),
    input.jobId,
    input.provider,
    input.modelName,
    input.promptTokens,
    input.completionTokens,
    input.costUsd,
    input.latencyMs,
    ts
  );
  return id;
}

export function saveGeneratedPrompt(input: {
  websiteId: string;
  sectionId: string | null;
  promptType: PromptType;
  toolTarget: ToolTarget;
  sectionsJson: Prompt17Sections;
  renderedMarkdown: string;
  negativeInstructions: string[];
  modelName: string;
  editedBy?: string;
}): { promptId: string; versionId: string; versionNumber: number } {
  const db = getDb();
  const ts = nowIso();
  const existing = db
    .prepare(
      `SELECT id FROM prompts
       WHERE website_id = ? AND COALESCE(section_id, '') = COALESCE(?, '')
         AND prompt_type = ? AND tool_target = ?`
    )
    .get(input.websiteId, input.sectionId, input.promptType, input.toolTarget) as
    | { id: string }
    | undefined;

  const promptId = existing ? existing.id : newId();
  if (!existing) {
    db.prepare(
      `INSERT INTO prompts (id, website_id, section_id, prompt_type, tool_target, access_tier, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      promptId,
      input.websiteId,
      input.sectionId,
      input.promptType,
      input.toolTarget,
      input.promptType === "QUICK" ? "FREE" : "PRO",
      ts
    );
  }

  const maxRow = db
    .prepare("SELECT COALESCE(MAX(version_number), 0) as max_v FROM prompt_versions WHERE prompt_id = ?")
    .get(promptId) as { max_v: number };
  const versionNumber = maxRow.max_v + 1;
  const versionId = newId();

  db.prepare(
    `INSERT INTO prompt_versions (
      id, prompt_id, version_number, sections_json, rendered_markdown,
      negative_instructions_json, model_name, edited_by, is_published_immutable, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
  ).run(
    versionId,
    promptId,
    versionNumber,
    JSON.stringify(input.sectionsJson),
    input.renderedMarkdown,
    JSON.stringify(input.negativeInstructions),
    input.modelName,
    input.editedBy ?? "system",
    ts
  );

  db.prepare("UPDATE prompts SET active_version_id = ? WHERE id = ?").run(versionId, promptId);
  return { promptId, versionId, versionNumber };
}

export function writeAuditLog(
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  diff: Record<string, unknown> = {}
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, diff_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(newId(), actorId, action, targetType, targetId, JSON.stringify(diff), nowIso());
}

export function listWebsites(statusFilter?: string) {
  const db = getDb();
  const baseQuery = `
    SELECT w.*,
      (SELECT COUNT(*) FROM website_sections s WHERE s.website_id = w.id) AS section_count,
      (SELECT COUNT(*) FROM prompts p WHERE p.website_id = w.id) AS prompt_count,
      (SELECT j.id FROM processing_jobs j WHERE j.website_id = w.id ORDER BY j.created_at DESC LIMIT 1) AS latest_job_id,
      (SELECT j.current_stage FROM processing_jobs j WHERE j.website_id = w.id ORDER BY j.created_at DESC LIMIT 1) AS latest_stage
    FROM discovered_websites w
  `;
  if (statusFilter && statusFilter !== "ALL") {
    return toPlainRows(
      db.prepare(`${baseQuery} WHERE w.processing_status = ? ORDER BY w.discovered_at DESC`).all(statusFilter)
    );
  }
  return toPlainRows(db.prepare(`${baseQuery} ORDER BY w.discovered_at DESC`).all());
}

export function listJobs(limit = 50) {
  const db = getDb();
  return toPlainRows(
    db
      .prepare(
        `SELECT j.*, w.canonical_url, w.domain, w.title as website_title, w.category_slug
         FROM processing_jobs j
         JOIN discovered_websites w ON w.id = j.website_id
         ORDER BY j.created_at DESC
         LIMIT ?`
      )
      .all(limit)
  );
}

export function getJobDetail(jobId: string) {
  const db = getDb();
  const job = toPlainRow(
    db
      .prepare(
        `SELECT j.*, w.canonical_url, w.domain, w.title as website_title
         FROM processing_jobs j
         JOIN discovered_websites w ON w.id = j.website_id
         WHERE j.id = ?`
      )
      .get(jobId)
  );
  if (!job) return null;
  const logs = toPlainRows(
    db.prepare("SELECT * FROM processing_job_logs WHERE job_id = ? ORDER BY created_at ASC").all(jobId)
  );
  return { job, logs };
}

export function getWebsiteInspectorData(websiteId: string) {
  const db = getDb();
  const website = toPlainRow(
    db.prepare("SELECT * FROM discovered_websites WHERE id = ?").get(websiteId)
  ) as unknown as WebsiteRow | undefined;
  if (!website) return null;

  const jobs = toPlainRows(
    db.prepare("SELECT * FROM processing_jobs WHERE website_id = ? ORDER BY created_at DESC").all(websiteId)
  );
  const latestJob = jobs[0] as { id: string } | undefined;
  const jobLogs = latestJob
    ? toPlainRows(
        db
          .prepare("SELECT * FROM processing_job_logs WHERE job_id = ? ORDER BY created_at ASC")
          .all(latestJob.id)
      )
    : [];

  const captures = toPlainRows(
    db.prepare("SELECT * FROM website_captures WHERE website_id = ? ORDER BY captured_at DESC").all(websiteId)
  );

  const sections = toPlainRows(
    db.prepare("SELECT * FROM website_sections WHERE website_id = ? ORDER BY section_order ASC").all(websiteId)
  ) as Array<Record<string, unknown>>;

  const sectionAssets = toPlainRows(
    db
      .prepare(
        `SELECT a.* FROM section_assets a
         JOIN website_sections s ON s.id = a.section_id
         WHERE s.website_id = ?`
      )
      .all(websiteId)
  ) as Array<Record<string, unknown>>;

  const analyses = toPlainRows(
    db.prepare("SELECT * FROM ai_analysis_results WHERE website_id = ? ORDER BY created_at DESC").all(websiteId)
  );

  const prompts = toPlainRows(
    db
      .prepare(
        `SELECT p.*, pv.version_number, pv.sections_json, pv.rendered_markdown, pv.negative_instructions_json, pv.model_name, pv.edited_by, pv.created_at as version_created_at
         FROM prompts p
         LEFT JOIN prompt_versions pv ON pv.id = p.active_version_id
         WHERE p.website_id = ?
         ORDER BY CASE p.prompt_type WHEN 'QUICK' THEN 1 WHEN 'DETAILED' THEN 2 ELSE 3 END`
      )
      .all(websiteId)
  );

  const promptVersions = toPlainRows(
    db
      .prepare(
        `SELECT pv.*, p.prompt_type, p.tool_target
         FROM prompt_versions pv
         JOIN prompts p ON p.id = pv.prompt_id
         WHERE p.website_id = ?
         ORDER BY pv.created_at DESC`
      )
      .all(websiteId)
  );

  const audits = toPlainRows(
    db
      .prepare("SELECT * FROM audit_logs WHERE target_id = ? ORDER BY created_at DESC LIMIT 30")
      .all(websiteId)
  );

  return {
    website,
    jobs,
    jobLogs,
    captures,
    sections: sections.map((s) => ({
      ...s,
      assets: sectionAssets.filter((a) => a.section_id === s.id),
    })),
    analyses,
    prompts,
    promptVersions,
    audits,
  };
}

export function getDashboardStats(): ExtractionSummaryStats {
  const db = getDb();
  const discovered = (
    db.prepare("SELECT COUNT(*) as c FROM discovered_websites").get() as { c: number }
  ).c;
  const processed = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM discovered_websites WHERE processing_status IN ('PENDING_REVIEW','APPROVED','PUBLISHED')"
      )
      .get() as { c: number }
  ).c;
  const sections = (db.prepare("SELECT COUNT(*) as c FROM website_sections").get() as { c: number }).c;
  const prompts = (db.prepare("SELECT COUNT(*) as c FROM prompts").get() as { c: number }).c;
  const failed = (
    db.prepare("SELECT COUNT(*) as c FROM processing_jobs WHERE status = 'FAILED'").get() as { c: number }
  ).c;
  const aiAgg = db
    .prepare(
      "SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as tokens, COALESCE(SUM(cost_usd), 0) as cost, COALESCE(AVG(latency_ms), 0) as avg_ms FROM ai_usage_logs"
    )
    .get() as { tokens: number; cost: number; avg_ms: number };

  return {
    websitesDiscovered: discovered,
    websitesProcessed: processed,
    sectionsExtracted: sections,
    promptsGenerated: prompts,
    failedJobs: failed,
    aiTotalTokens: aiAgg.tokens,
    aiTotalCostUsd: Number(aiAgg.cost.toFixed(6)),
    avgProcessingMs: Math.round(aiAgg.avg_ms),
  };
}
