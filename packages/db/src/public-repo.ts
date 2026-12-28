import crypto from "node:crypto";
import { getDb, newId } from "./index";

function toPlain<T extends Record<string, unknown>>(row: T | undefined): T | undefined {
  return row ? { ...row } : undefined;
}

function toPlainList<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.map((r) => ({ ...r }));
}

function nowIso(): string {
  return new Date().toISOString();
}

export interface PublicDesignRow {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  design_scope: "website" | "section" | "animation" | "component" | "background";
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
  is_featured: number;
  preview_template: string;
  typography_json: string;
  layout_json: string;
  animations_json: string;
  quality_score: number;
  saves_count: number;
  copies_count: number;
  views_count: number;
  attribution: string;
  license: string;
  source_url: string;
  captured_image_key: string;
  custom_thumbnail_key?: string;
  custom_video_key?: string;
  status: string;
  published_at: string;
}

export interface DesignFilterQuery {
  q?: string;
  scope?: string;
  category?: string;
  style?: string;
  industry?: string;
  color?: string;
  theme?: string;
  animation?: string;
  tech?: string;
  complexity?: string;
  tier?: string;
  verifiedTool?: string;
  sort?: "latest" | "popular" | "saved" | "copied" | "featured";
  limit?: number;
}

export function queryPublishedDesigns(filter: DesignFilterQuery = {}): PublicDesignRow[] {
  const db = getDb();
  const rows = toPlainList(
    db
      .prepare("SELECT * FROM designs WHERE status = 'PUBLISHED'")
      .all()
  ) as unknown as PublicDesignRow[];

  const q = filter.q?.trim().toLowerCase();
  const filtered = rows.filter((d) => {
    if (filter.scope && filter.scope !== "all" && d.design_scope !== filter.scope) return false;
    if (filter.category && filter.category !== "all" && d.category_slug !== filter.category) return false;
    if (filter.industry && filter.industry !== "all" && d.industry !== filter.industry) return false;
    if (filter.theme && filter.theme !== "all" && d.theme_mode !== filter.theme && d.theme_mode !== "both")
      return false;
    if (filter.animation && filter.animation !== "all" && d.animation_type !== filter.animation) return false;
    if (filter.complexity && filter.complexity !== "all" && d.complexity !== filter.complexity) return false;
    if (filter.tier && filter.tier !== "all" && d.access_tier !== filter.tier) return false;
    if (filter.style && filter.style !== "all") {
      const styles = JSON.parse(d.styles_json) as string[];
      if (!styles.includes(filter.style)) return false;
    }
    if (filter.tech && filter.tech !== "all") {
      const tech = JSON.parse(d.recommended_tech_json) as string[];
      if (!tech.some((t) => t.toLowerCase() === filter.tech!.toLowerCase())) return false;
    }
    if (filter.verifiedTool && filter.verifiedTool !== "all") {
      const tools = JSON.parse(d.verified_tools_json) as string[];
      if (!tools.includes(filter.verifiedTool)) return false;
    }
    if (filter.color && filter.color !== "all") {
      const colors = JSON.parse(d.primary_colors_json) as string[];
      if (!colors.some((c) => c.toLowerCase().includes(filter.color!.toLowerCase()))) return false;
    }
    if (q) {
      const hay = `${d.title} ${d.short_description} ${d.category_slug} ${d.industry} ${d.styles_json} ${d.recommended_tech_json}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sort = filter.sort ?? "featured";
  filtered.sort((a, b) => {
    if (sort === "popular") return b.views_count - a.views_count;
    if (sort === "saved") return b.saves_count - a.saves_count;
    if (sort === "copied") return b.copies_count - a.copies_count;
    if (sort === "latest") return b.published_at.localeCompare(a.published_at);
    return b.is_featured - a.is_featured || b.published_at.localeCompare(a.published_at) || b.quality_score - a.quality_score;
  });

  return filter.limit ? filtered.slice(0, filter.limit) : filtered;
}

export function getPublishedDesignBySlug(slug: string): PublicDesignRow | null {
  const db = getDb();
  const row = toPlain(
    db.prepare("SELECT * FROM designs WHERE slug = ? AND status = 'PUBLISHED'").get(slug)
  ) as unknown as PublicDesignRow | undefined;
  return row ?? null;
}

export function getPublishedDesignById(id: string): PublicDesignRow | null {
  const db = getDb();
  const row = toPlain(
    db.prepare("SELECT * FROM designs WHERE id = ? AND status = 'PUBLISHED'").get(id)
  ) as unknown as PublicDesignRow | undefined;
  return row ?? null;
}

export function getRelatedDesigns(design: PublicDesignRow, limit = 4): PublicDesignRow[] {
  const all = queryPublishedDesigns({});
  return all
    .filter((d) => d.id !== design.id)
    .sort((a, b) => {
      const score = (x: PublicDesignRow) =>
        (x.design_scope === design.design_scope ? 2 : 0) +
        (x.category_slug === design.category_slug ? 2 : 0) +
        (x.theme_mode === design.theme_mode ? 1 : 0);
      return score(b) - score(a);
    })
    .slice(0, limit);
}

/**
 * Server-side prompt gating:
 * Free / anonymous users may ONLY receive prompt bodies whose access_tier is FREE
 * (and only when the design itself allows FREE access, or the QUICK tier on free designs).
 * PRO prompts are stripped to locked placeholders on the server before serialization.
 */
export function getGatedDesignPrompts(designId: string, userPlanTier: "FREE" | "PRO") {
  const db = getDb();
  const design = getPublishedDesignById(designId);
  if (!design) return null;

  const prompts = toPlainList(
    db
      .prepare(
        `SELECT * FROM design_prompts WHERE design_id = ?
         ORDER BY CASE prompt_type WHEN 'QUICK' THEN 1 WHEN 'DETAILED' THEN 2 ELSE 3 END`
      )
      .all(designId)
  ) as Array<{
    id: string;
    prompt_type: "QUICK" | "DETAILED" | "DEVELOPER";
    tool_target: string;
    access_tier: "FREE" | "PRO";
    rendered_markdown: string;
  }>;

  return prompts.map((p) => {
    const isUnlocked =
      userPlanTier === "PRO" || (design.access_tier === "FREE" && p.access_tier === "FREE");
    if (isUnlocked) {
      return {
        id: p.id,
        promptType: p.prompt_type,
        toolTarget: p.tool_target,
        accessTier: p.access_tier,
        locked: false,
        renderedMarkdown: p.rendered_markdown,
      };
    }
    return {
      id: p.id,
      promptType: p.prompt_type,
      toolTarget: p.tool_target,
      accessTier: p.access_tier,
      locked: true,
      renderedMarkdown: null,
    };
  });
}

export function recordPromptCopyEvent(designId: string, promptType: string, toolTarget: string, userId?: string) {
  const db = getDb();
  db.prepare(
    "INSERT INTO prompt_copy_events (id, design_id, user_id, prompt_type, tool_target, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(newId(), designId, userId ?? null, promptType, toolTarget, nowIso());
  db.prepare("UPDATE designs SET copies_count = copies_count + 1 WHERE id = ?").run(designId);
}

export function recordDesignView(designId: string) {
  const db = getDb();
  db.prepare("UPDATE designs SET views_count = views_count + 1 WHERE id = ?").run(designId);
}

// ---------- Auth & Sessions ----------

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(`dpp-salt:${password}`).digest("hex");
}

export function createSessionForUser(userId: string): string {
  const db = getDb();
  const token = crypto.randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  db.prepare(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(newId(), userId, crypto.createHash("sha256").update(token).digest("hex"), expires, nowIso());
  return token;
}

export function getUserBySessionToken(token?: string | null) {
  if (!token) return null;
  const db = getDb();
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const row = toPlain(
    db
      .prepare(
        `SELECT u.id, u.email, u.display_name, u.plan_tier, u.created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`
      )
      .get(hash, nowIso())
  ) as { id: string; email: string; display_name: string; plan_tier: "FREE" | "PRO"; created_at: string } | undefined;
  return row ?? null;
}

export function authenticateOrDemoLogin(email: string, password?: string) {
  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const user = toPlain(
    db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail)
  ) as { id: string; email: string; password_hash: string; display_name: string; plan_tier: "FREE" | "PRO" } | undefined;
  if (!user) return null;

  // Demo accounts accept any password or empty; registered accounts verify hash
  const isDemo = cleanEmail === "free@demo.local" || cleanEmail === "pro@demo.local";
  if (!isDemo && user.password_hash !== hashPassword(password ?? "")) {
    return null;
  }
  const token = createSessionForUser(user.id);
  return { user: { id: user.id, email: user.email, display_name: user.display_name, plan_tier: user.plan_tier }, token };
}

export function registerPublicUser(email: string, displayName: string, password: string) {
  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(cleanEmail);
  if (existing) {
    throw new Error("An account with this email already exists.");
  }
  const id = newId();
  db.prepare(
    "INSERT INTO users (id, email, password_hash, display_name, plan_tier, created_at) VALUES (?, ?, ?, ?, 'FREE', ?)"
  ).run(id, cleanEmail, hashPassword(password), displayName.trim(), nowIso());
  const token = createSessionForUser(id);
  return { user: { id, email: cleanEmail, display_name: displayName.trim(), plan_tier: "FREE" as const }, token };
}

export function updateUserPlanTier(userId: string, planTier: "FREE" | "PRO") {
  const db = getDb();
  db.prepare("UPDATE users SET plan_tier = ? WHERE id = ?").run(planTier, userId);
}

// ---------- Saved Designs & Collections ----------

export function listUserSavedDesigns(userId: string) {
  const db = getDb();
  return toPlainList(
    db
      .prepare(
        `SELECT d.*, s.created_at as saved_at
         FROM saved_designs s
         JOIN designs d ON d.id = s.design_id
         WHERE s.user_id = ?
         ORDER BY s.created_at DESC`
      )
      .all(userId)
  );
}

export function toggleSaveDesign(userId: string, designId: string, save: boolean, planTier: "FREE" | "PRO") {
  const db = getDb();
  if (!save) {
    const info = db.prepare("DELETE FROM saved_designs WHERE user_id = ? AND design_id = ?").run(userId, designId);
    if (info.changes > 0) {
      db.prepare("UPDATE designs SET saves_count = MAX(0, saves_count - 1) WHERE id = ?").run(designId);
    }
    return { saved: false };
  }

  const existing = db
    .prepare("SELECT id FROM saved_designs WHERE user_id = ? AND design_id = ?")
    .get(userId, designId);
  if (existing) return { saved: true };

  if (planTier === "FREE") {
    const cnt = (
      db.prepare("SELECT COUNT(*) as c FROM saved_designs WHERE user_id = ?").get(userId) as { c: number }
    ).c;
    if (cnt >= 5) {
      throw new Error("Free plan limit reached (5 saved designs). Upgrade to Pro for unlimited saves.");
    }
  }

  db.prepare("INSERT INTO saved_designs (id, user_id, design_id, created_at) VALUES (?, ?, ?, ?)").run(
    newId(),
    userId,
    designId,
    nowIso()
  );
  db.prepare("UPDATE designs SET saves_count = saves_count + 1 WHERE id = ?").run(designId);
  return { saved: true };
}

export function listUserCollections(userId: string) {
  const db = getDb();
  const cols = toPlainList(
    db.prepare("SELECT * FROM collections WHERE user_id = ? ORDER BY updated_at DESC").all(userId)
  ) as Array<Record<string, unknown>>;
  const items = toPlainList(
    db
      .prepare(
        `SELECT ci.collection_id, d.*
         FROM collection_items ci
         JOIN designs d ON d.id = ci.design_id
         JOIN collections c ON c.id = ci.collection_id
         WHERE c.user_id = ?`
      )
      .all(userId)
  ) as Array<Record<string, unknown>>;

  return cols.map((c) => ({
    ...c,
    items: items.filter((i) => i.collection_id === c.id),
  }));
}

export function createUserCollection(userId: string, name: string, description: string, planTier: "FREE" | "PRO") {
  const db = getDb();
  if (planTier === "FREE") {
    const cnt = (
      db.prepare("SELECT COUNT(*) as c FROM collections WHERE user_id = ?").get(userId) as { c: number }
    ).c;
    if (cnt >= 2) {
      throw new Error("Free plan limit reached (2 collections). Upgrade to Pro for unlimited collections.");
    }
  }
  const id = newId();
  const ts = nowIso();
  db.prepare(
    "INSERT INTO collections (id, user_id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, userId, name.trim(), description.trim(), ts, ts);
  return id;
}

export function updateUserCollection(
  userId: string,
  collectionId: string,
  patch: { name?: string; addDesignId?: string; removeDesignId?: string }
) {
  const db = getDb();
  const col = db.prepare("SELECT id FROM collections WHERE id = ? AND user_id = ?").get(collectionId, userId);
  if (!col) throw new Error("Collection not found.");
  if (patch.name) {
    db.prepare("UPDATE collections SET name = ?, updated_at = ? WHERE id = ?").run(
      patch.name.trim(),
      nowIso(),
      collectionId
    );
  }
  if (patch.addDesignId) {
    db.prepare(
      "INSERT OR IGNORE INTO collection_items (id, collection_id, design_id, created_at) VALUES (?, ?, ?, ?)"
    ).run(newId(), collectionId, patch.addDesignId, nowIso());
  }
  if (patch.removeDesignId) {
    db.prepare("DELETE FROM collection_items WHERE collection_id = ? AND design_id = ?").run(
      collectionId,
      patch.removeDesignId
    );
  }
}

export function deleteUserCollection(userId: string, collectionId: string) {
  const db = getDb();
  db.prepare("DELETE FROM collections WHERE id = ? AND user_id = ?").run(collectionId, userId);
}

export function createCommunitySubmission(input: {
  url: string;
  title: string;
  category: string;
  notes: string;
  userId?: string;
}) {
  const db = getDb();
  const id = newId();
  db.prepare(
    "INSERT INTO community_submissions (id, user_id, submitted_url, title, category_slug, notes, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'PENDING_PERMISSION_REVIEW', ?)"
  ).run(id, input.userId ?? null, input.url.trim(), input.title.trim(), input.category, input.notes.trim(), nowIso());
  return id;
}

export function createUserFeedback(input: { designId?: string; rating?: number; message: string; userId?: string }) {
  const db = getDb();
  const id = newId();
  db.prepare(
    "INSERT INTO user_feedback (id, user_id, design_id, rating, message, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, input.userId ?? null, input.designId ?? null, input.rating ?? 5, input.message.trim(), nowIso());
  return id;
}

export function getPublicCategoriesSummary() {
  const designs = queryPublishedDesigns({});
  const counts = new Map<string, number>();
  for (const d of designs) {
    counts.set(d.category_slug, (counts.get(d.category_slug) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([slug, count]) => ({ slug, count }));
}

export function publishWebsiteToPublicCatalog(websiteId: string): { designId: string; slug: string } {
  const db = getDb();
  const website = toPlain(
    db.prepare("SELECT * FROM discovered_websites WHERE id = ?").get(websiteId)
  ) as
    | {
        id: string;
        canonical_url: string;
        domain: string;
        title: string;
        category_slug: string;
        industry: string;
        designer_attribution: string;
        custom_thumbnail_key?: string;
        custom_video_key?: string;
      }
    | undefined;

  if (!website) {
    throw new Error("Website not found.");
  }

  const capRow = toPlain(
    db
      .prepare(
        `SELECT storage_key FROM website_captures
         WHERE website_id = ? AND viewport_name IN ('desktop', 'full_page')
         ORDER BY CASE viewport_name WHEN 'desktop' THEN 1 ELSE 2 END, captured_at DESC
         LIMIT 1`
      )
      .get(websiteId)
  ) as { storage_key: string } | undefined;
  const capturedImageKey = website.custom_thumbnail_key || capRow?.storage_key || "";
  const customThumbnailKey = website.custom_thumbnail_key ?? "";
  const customVideoKey = website.custom_video_key ?? "";

  const analysis = toPlain(
    db.prepare("SELECT * FROM ai_analysis_results WHERE website_id = ? ORDER BY created_at DESC LIMIT 1").get(websiteId)
  ) as { observed_data_json: string; inferred_analysis_json: string; confidence_score: number } | undefined;

  const observed = analysis ? JSON.parse(analysis.observed_data_json) : {};
  const inferred = analysis ? JSON.parse(analysis.inferred_analysis_json) : {};

  const rawTitle = (website.title || website.domain).trim();
  const baseSlug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || `design-${websiteId.slice(0, 8)}`;

  const existingDesign = toPlain(
    db.prepare("SELECT id, slug FROM designs WHERE slug = ?").get(baseSlug)
  ) as { id: string; slug: string } | undefined;

  const designId = existingDesign ? existingDesign.id : newId();
  const slug = existingDesign ? existingDesign.slug : baseSlug;
  const now = nowIso();

  const styles: string[] = inferred.visual_identity?.mood ? ["minimal", website.category_slug] : ["minimal", "editorial"];
  const isDark = String(inferred.colors?.background ?? "").toLowerCase().startsWith("#0") ||
    String(inferred.colors?.background ?? "").toLowerCase().startsWith("#1");
  const themeMode = isDark ? "dark" : "light";
  const previewTemplate = `captured:${websiteId}`;

  const colors = observed.colors_hex ?? [inferred.colors?.background ?? "#09090B", inferred.colors?.foreground ?? "#FAFAFA"];
  const tech = inferred.recommended_technologies ?? ["Next.js", "React", "Tailwind CSS"];
  const typography = {
    headingFont: (observed.fonts_detected?.[0] as string) ?? "Inter",
    headingWeight: inferred.typography?.heading_weight ?? 700,
    headingSizePx: observed.heading_font_size_px ?? 56,
    bodyFont: (observed.fonts_detected?.[1] as string) ?? "Inter",
    bodySizePx: 16,
  };
  const layout = {
    type: inferred.layout?.type ?? "editorial",
    maxWidth: inferred.layout?.max_width ?? 1280,
    alignment: inferred.layout?.alignment ?? "left",
  };
  const animations = (inferred.animations ?? []).map((a: Record<string, unknown>) => ({
    type: String(a.type ?? "subtle-reveal"),
    trigger: String(a.trigger ?? "scroll"),
    durationMs: typeof a.duration_ms === "number" ? a.duration_ms : null,
    mode: a.observation_mode === "measured" ? "measured" : "inferred",
  }));

  if (existingDesign) {
    db.prepare(
      `UPDATE designs SET title = ?, short_description = ?, preview_template = ?, source_url = ?, captured_image_key = ?, custom_thumbnail_key = ?, custom_video_key = ?, is_featured = 1, primary_colors_json = ?, typography_json = ?, layout_json = ?, animations_json = ?, status = 'PUBLISHED', published_at = ? WHERE id = ?`
    ).run(
      rawTitle,
      inferred.visual_identity?.hierarchy_notes ?? `Original implementation inspired by ${website.domain}.`,
      previewTemplate,
      website.canonical_url,
      capturedImageKey,
      customThumbnailKey,
      customVideoKey,
      JSON.stringify(colors),
      JSON.stringify(typography),
      JSON.stringify(layout),
      JSON.stringify(animations),
      now,
      designId
    );
    db.prepare("DELETE FROM design_prompts WHERE design_id = ?").run(designId);
  } else {
    db.prepare(
      `INSERT INTO designs (
        id, slug, title, short_description, design_scope, category_slug, industry,
        styles_json, theme_mode, animation_type, primary_colors_json, recommended_tech_json,
        verified_tools_json, complexity, access_tier, is_featured, preview_template,
        typography_json, layout_json, animations_json, quality_score,
        saves_count, copies_count, views_count, attribution, license, source_url, captured_image_key, custom_thumbnail_key, custom_video_key, status, published_at, created_at
      ) VALUES (?, ?, ?, ?, 'website', ?, ?, ?, ?, 'hover', ?, ?, '["claude_code","cursor"]', ?, 'FREE', 1, ?, ?, ?, ?, 90, 0, 0, 0, ?, 'Original Platform Implementation (MIT Prompt)', ?, ?, ?, ?, 'PUBLISHED', ?, ?)`
    ).run(
      designId,
      slug,
      rawTitle,
      inferred.visual_identity?.hierarchy_notes ?? `Original implementation inspired by ${website.domain}.`,
      website.category_slug || "landing-page",
      website.industry || "technology",
      JSON.stringify(styles),
      themeMode,
      JSON.stringify(colors),
      JSON.stringify(tech),
      inferred.complexity ?? "intermediate",
      previewTemplate,
      JSON.stringify(typography),
      JSON.stringify(layout),
      JSON.stringify(animations),
      website.designer_attribution || `Inspired by ${website.domain} (Original Synthesis)`,
      website.canonical_url,
      capturedImageKey,
      customThumbnailKey,
      customVideoKey,
      now,
      now
    );
  }

  const prompts = toPlainList(
    db
      .prepare(
        `SELECT p.prompt_type, p.tool_target, pv.rendered_markdown
         FROM prompts p
         JOIN prompt_versions pv ON pv.id = p.active_version_id
         WHERE p.website_id = ?`
      )
      .all(websiteId)
  ) as Array<{ prompt_type: string; tool_target: string; rendered_markdown: string }>;

  const insPrompt = db.prepare(
    `INSERT INTO design_prompts (id, design_id, prompt_type, tool_target, access_tier, rendered_markdown, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const p of prompts) {
    insPrompt.run(
      newId(),
      designId,
      p.prompt_type,
      p.tool_target || "universal",
      p.prompt_type === "QUICK" ? "FREE" : "PRO",
      p.rendered_markdown,
      now
    );
  }

  db.prepare("UPDATE discovered_websites SET processing_status = 'PUBLISHED', last_processed_at = ? WHERE id = ?").run(
    now,
    websiteId
  );
  db.prepare(
    "INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, diff_json, created_at) VALUES (?, 'admin-publisher', 'PUBLISH_TO_PUBLIC', 'website', ?, ?, ?)"
  ).run(newId(), websiteId, JSON.stringify({ designId, slug }), now);

  return { designId, slug };
}
