import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

function uid() {
  return crypto.randomUUID();
}

export interface SeedDesignSpec {
  slug: string;
  title: string;
  short_description: string;
  design_scope: "website" | "section" | "animation" | "component" | "background";
  category_slug: string;
  industry: string;
  styles: string[];
  theme_mode: "light" | "dark" | "both";
  animation_type: string;
  primary_colors: string[];
  recommended_tech: string[];
  verified_tools: string[];
  complexity: "beginner" | "intermediate" | "advanced";
  access_tier: "FREE" | "PRO";
  is_featured: boolean;
  preview_template: string;
  typography: { headingFont: string; headingWeight: number; headingSizePx: number; bodyFont: string; bodySizePx: number };
  layout: { type: string; maxWidth: number; alignment: string };
  animations: Array<{ type: string; trigger: string; durationMs: number | null; mode: "measured" | "inferred" }>;
  quality_score: number;
  saves_count: number;
  copies_count: number;
  views_count: number;
  attribution: string;
  license: string;
}

export const CURATED_SEED_DESIGNS: SeedDesignSpec[] = [
  {
    slug: "obsidian-ai-telemetry-hero",
    title: "Obsidian AI Telemetry Hero",
    short_description: "Architectural dark-mode SaaS hero with crisp 1px hairline borders, live metric strip, and restrained hover transforms.",
    design_scope: "website",
    category_slug: "saas",
    industry: "developer-tools",
    styles: ["dark", "minimal", "futuristic"],
    theme_mode: "dark",
    animation_type: "hover",
    primary_colors: ["#09090B", "#FAFAFA", "#A1A1AA", "#27272A"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS", "Motion"],
    verified_tools: ["claude_code", "cursor", "v0"],
    complexity: "intermediate",
    access_tier: "FREE",
    is_featured: true,
    preview_template: "obsidian-hero",
    typography: { headingFont: "Inter", headingWeight: 700, headingSizePx: 64, bodyFont: "Inter", bodySizePx: 16 },
    layout: { type: "split-editorial", maxWidth: 1280, alignment: "left" },
    animations: [{ type: "cta-lift", trigger: "hover", durationMs: 180, mode: "measured" }],
    quality_score: 93,
    saves_count: 142,
    copies_count: 318,
    views_count: 2410,
    attribution: "Original Studio Synthesis (Phase 1 Archetype 01)",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "studio-monograph-editorial",
    title: "Studio Monograph Editorial",
    short_description: "Warm paper-toned serif portfolio layout featuring asymmetric case-study columns and generous negative space.",
    design_scope: "website",
    category_slug: "portfolio",
    industry: "creative-agency",
    styles: ["editorial", "minimal", "light"],
    theme_mode: "light",
    animation_type: "scroll-animation",
    primary_colors: ["#FAF9F6", "#141413", "#78716C", "#E7E5E4"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["claude_code", "cursor"],
    complexity: "beginner",
    access_tier: "FREE",
    is_featured: true,
    preview_template: "monograph-editorial",
    typography: { headingFont: "Instrument Serif", headingWeight: 400, headingSizePx: 72, bodyFont: "Inter", bodySizePx: 16 },
    layout: { type: "asymmetric-two-column", maxWidth: 1320, alignment: "left" },
    animations: [{ type: "subtle-reveal", trigger: "scroll", durationMs: null, mode: "inferred" }],
    quality_score: 91,
    saves_count: 118,
    copies_count: 204,
    views_count: 1890,
    attribution: "Original Studio Synthesis (Phase 1 Archetype 02)",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "bento-sprint-command-grid",
    title: "Bento Sprint Command Grid",
    short_description: "Modular 4-column bento grid section balancing real-time roadmap cards, keyboard shortcuts, and clean micro-charts.",
    design_scope: "section",
    category_slug: "bento-grid",
    industry: "productivity",
    styles: ["minimal", "swiss", "light"],
    theme_mode: "light",
    animation_type: "micro-interaction",
    primary_colors: ["#FFFFFF", "#111827", "#6B7280", "#E5E7EB"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS", "Motion"],
    verified_tools: ["cursor", "v0", "lovable"],
    complexity: "intermediate",
    access_tier: "PRO",
    is_featured: true,
    preview_template: "bento-grid",
    typography: { headingFont: "Inter", headingWeight: 600, headingSizePx: 48, bodyFont: "Inter", bodySizePx: 15 },
    layout: { type: "bento-grid", maxWidth: 1200, alignment: "center" },
    animations: [{ type: "card-border-focus", trigger: "hover", durationMs: 160, mode: "measured" }],
    quality_score: 94,
    saves_count: 215,
    copies_count: 410,
    views_count: 3120,
    attribution: "Original Studio Synthesis (Phase 1 Archetype 03)",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "raw-format-brutalist-agency",
    title: "RAW Format Brutalist Grid",
    short_description: "High-contrast 2px monospaced agency showcase rejecting soft shadows in favor of architectural tabular grids.",
    design_scope: "website",
    category_slug: "agency",
    industry: "branding",
    styles: ["brutalist", "swiss", "light"],
    theme_mode: "light",
    animation_type: "hover",
    primary_colors: ["#F4F4F0", "#000000", "#525252"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["claude_code", "bolt"],
    complexity: "beginner",
    access_tier: "FREE",
    is_featured: false,
    preview_template: "brutalist-grid",
    typography: { headingFont: "JetBrains Mono", headingWeight: 800, headingSizePx: 60, bodyFont: "JetBrains Mono", bodySizePx: 14 },
    layout: { type: "bordered-grid", maxWidth: 1440, alignment: "left" },
    animations: [{ type: "invert-row", trigger: "hover", durationMs: 120, mode: "measured" }],
    quality_score: 89,
    saves_count: 87,
    copies_count: 154,
    views_count: 1320,
    attribution: "Original Studio Synthesis (Phase 1 Archetype 04)",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "kinetix-shader-hero-motion",
    title: "Kinetix Shader Motion Hero",
    short_description: "Fluid WebGL-inspired CSS/Canvas ambient field paired with sticky minimal navigation and kinetic headline stagger.",
    design_scope: "animation",
    category_slug: "3d-animation",
    industry: "creative-dev",
    styles: ["dark", "futuristic", "experimental"],
    theme_mode: "dark",
    animation_type: "3d-animation",
    primary_colors: ["#18181B", "#FFFFFF", "#A3A3A3", "#3F3F46"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS", "Motion", "Three.js"],
    verified_tools: ["claude_code", "cursor"],
    complexity: "advanced",
    access_tier: "PRO",
    is_featured: true,
    preview_template: "kinetix-motion",
    typography: { headingFont: "Inter", headingWeight: 700, headingSizePx: 72, bodyFont: "Inter", bodySizePx: 16 },
    layout: { type: "centered-stage", maxWidth: 1440, alignment: "center" },
    animations: [
      { type: "floating-field", trigger: "continuous", durationMs: null, mode: "inferred" },
      { type: "cta-translate", trigger: "hover", durationMs: 240, mode: "measured" },
    ],
    quality_score: 95,
    saves_count: 264,
    copies_count: 489,
    views_count: 3980,
    attribution: "Original Studio Synthesis (Phase 1 Archetype 10)",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "ledgercore-treasury-stats",
    title: "LedgerCore Treasury Metrics",
    short_description: "Fintech statistics band with tabular numerals, subtle hairline dividers, and responsive 3-to-1 column reflow.",
    design_scope: "section",
    category_slug: "statistics",
    industry: "fintech",
    styles: ["dark", "corporate", "minimal"],
    theme_mode: "dark",
    animation_type: "text-reveal",
    primary_colors: ["#0B1120", "#F8FAFC", "#94A3B8", "#1E293B"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["claude_code", "chatgpt_codex", "cursor"],
    complexity: "beginner",
    access_tier: "FREE",
    is_featured: false,
    preview_template: "fintech-stats",
    typography: { headingFont: "Inter", headingWeight: 600, headingSizePx: 52, bodyFont: "Inter", bodySizePx: 15 },
    layout: { type: "three-column-kpi", maxWidth: 1280, alignment: "left" },
    animations: [{ type: "number-fade", trigger: "scroll", durationMs: null, mode: "inferred" }],
    quality_score: 90,
    saves_count: 93,
    copies_count: 178,
    views_count: 1540,
    attribution: "Original Studio Synthesis (Phase 1 Archetype 05)",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "atelier-nord-pricing-tiers",
    title: "Atelier Editorial Pricing",
    short_description: "Restrained 3-tier pricing section with billing cadence switch, clear visual hierarchy, and accessible focus rings.",
    design_scope: "section",
    category_slug: "pricing",
    industry: "saas",
    styles: ["light", "luxury", "minimal"],
    theme_mode: "light",
    animation_type: "micro-interaction",
    primary_colors: ["#F7F5F2", "#1C1917", "#78716C", "#E7E5E4"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["v0", "lovable", "cursor"],
    complexity: "intermediate",
    access_tier: "PRO",
    is_featured: false,
    preview_template: "pricing-tiers",
    typography: { headingFont: "Inter", headingWeight: 600, headingSizePx: 44, bodyFont: "Inter", bodySizePx: 15 },
    layout: { type: "three-column-pricing", maxWidth: 1180, alignment: "center" },
    animations: [{ type: "toggle-slide", trigger: "interaction", durationMs: 200, mode: "measured" }],
    quality_score: 92,
    saves_count: 156,
    copies_count: 295,
    views_count: 2100,
    attribution: "Original Studio Synthesis",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "velocity-marquee-logo-ribbon",
    title: "Velocity Seamless Logo Marquee",
    short_description: "Pause-on-hover infinite partner ribbon with edge-fade CSS mask and automatic prefers-reduced-motion fallback.",
    design_scope: "animation",
    category_slug: "marquee",
    industry: "technology",
    styles: ["minimal", "light", "dark"],
    theme_mode: "both",
    animation_type: "marquee",
    primary_colors: ["#FFFFFF", "#09090B", "#71717A", "#E4E4E7"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["claude_code", "cursor", "v0"],
    complexity: "beginner",
    access_tier: "FREE",
    is_featured: false,
    preview_template: "logo-marquee",
    typography: { headingFont: "Inter", headingWeight: 500, headingSizePx: 14, bodyFont: "Inter", bodySizePx: 14 },
    layout: { type: "full-bleed-band", maxWidth: 1280, alignment: "center" },
    animations: [{ type: "linear-marquee", trigger: "continuous", durationMs: 24000, mode: "measured" }],
    quality_score: 91,
    saves_count: 174,
    copies_count: 342,
    views_count: 2230,
    attribution: "Original Studio Synthesis",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "command-palette-search-modal",
    title: "Command Palette Modal",
    short_description: "Keyboard-first native dialog search launcher with instant filtering, Esc dismissal, and zero-dependency CSS transitions.",
    design_scope: "component",
    category_slug: "modals",
    industry: "developer-tools",
    styles: ["dark", "minimal", "swiss"],
    theme_mode: "dark",
    animation_type: "micro-interaction",
    primary_colors: ["#111113", "#FAFAFA", "#A1A1AA", "#27272A"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["claude_code", "cursor"],
    complexity: "intermediate",
    access_tier: "FREE",
    is_featured: true,
    preview_template: "command-modal",
    typography: { headingFont: "Inter", headingWeight: 600, headingSizePx: 18, bodyFont: "JetBrains Mono", bodySizePx: 13 },
    layout: { type: "centered-overlay", maxWidth: 640, alignment: "center" },
    animations: [{ type: "dialog-entry", trigger: "interaction", durationMs: 150, mode: "measured" }],
    quality_score: 93,
    saves_count: 201,
    copies_count: 367,
    views_count: 2790,
    attribution: "Original Studio Synthesis",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "architectural-grid-pattern-bg",
    title: "Architectural Hairline Grid Surface",
    short_description: "Zero-image CSS repeating grid pattern with radial focus mask and adaptive light/dark hairline opacity.",
    design_scope: "background",
    category_slug: "grid-patterns",
    industry: "technology",
    styles: ["minimal", "swiss", "both"],
    theme_mode: "both",
    animation_type: "hover",
    primary_colors: ["#FAFAFA", "#09090B", "#E4E4E7", "#27272A"],
    recommended_tech: ["Tailwind CSS", "CSS"],
    verified_tools: ["claude_code", "cursor", "v0", "bolt"],
    complexity: "beginner",
    access_tier: "FREE",
    is_featured: false,
    preview_template: "grid-background",
    typography: { headingFont: "Inter", headingWeight: 600, headingSizePx: 36, bodyFont: "Inter", bodySizePx: 15 },
    layout: { type: "canvas-backdrop", maxWidth: 1440, alignment: "center" },
    animations: [{ type: "spotlight-mask", trigger: "hover", durationMs: null, mode: "inferred" }],
    quality_score: 90,
    saves_count: 132,
    copies_count: 280,
    views_count: 1940,
    attribution: "Original Studio Synthesis",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "kinetic-mesh-shader-backdrop",
    title: "Kinetic Mesh Gradient Backdrop",
    short_description: "Restrained monochrome-plus-slate ambient mesh surface rendered with smooth low-frequency CSS transforms.",
    design_scope: "background",
    category_slug: "mesh-gradients",
    industry: "creative-dev",
    styles: ["dark", "futuristic", "organic"],
    theme_mode: "dark",
    animation_type: "scroll-animation",
    primary_colors: ["#09090B", "#27272A", "#52525B", "#FAFAFA"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["cursor", "lovable"],
    complexity: "intermediate",
    access_tier: "PRO",
    is_featured: false,
    preview_template: "mesh-background",
    typography: { headingFont: "Inter", headingWeight: 600, headingSizePx: 40, bodyFont: "Inter", bodySizePx: 15 },
    layout: { type: "full-bleed-canvas", maxWidth: 1440, alignment: "center" },
    animations: [{ type: "ambient-drift", trigger: "continuous", durationMs: 14000, mode: "measured" }],
    quality_score: 88,
    saves_count: 109,
    copies_count: 191,
    views_count: 1620,
    attribution: "Original Studio Synthesis",
    license: "Original Platform Implementation (MIT Prompt)",
  },
  {
    slug: "editorial-accordion-faq-component",
    title: "Editorial Hairline Accordion",
    short_description: "Accessible disclosure list with crisp 1px separators, keyboard semantics, and smooth height transition.",
    design_scope: "component",
    category_slug: "accordions",
    industry: "saas",
    styles: ["minimal", "editorial", "light"],
    theme_mode: "light",
    animation_type: "micro-interaction",
    primary_colors: ["#FFFFFF", "#09090B", "#52525B", "#E4E4E7"],
    recommended_tech: ["Next.js", "React", "Tailwind CSS"],
    verified_tools: ["claude_code", "v0", "chatgpt_codex"],
    complexity: "beginner",
    access_tier: "FREE",
    is_featured: false,
    preview_template: "accordion-faq",
    typography: { headingFont: "Inter", headingWeight: 600, headingSizePx: 32, bodyFont: "Inter", bodySizePx: 15 },
    layout: { type: "narrow-editorial-column", maxWidth: 768, alignment: "left" },
    animations: [{ type: "panel-expand", trigger: "interaction", durationMs: 200, mode: "measured" }],
    quality_score: 92,
    saves_count: 121,
    copies_count: 233,
    views_count: 1710,
    attribution: "Original Studio Synthesis",
    license: "Original Platform Implementation (MIT Prompt)",
  },
];

function buildPromptMarkdown(spec: SeedDesignSpec, variant: "QUICK" | "DETAILED" | "DEVELOPER"): string {
  const palette = spec.primary_colors.join(", ");
  const tech = spec.recommended_tech.join(", ");
  const motionLine = spec.animations
    .map(
      (a) =>
        `- ${a.type} (trigger: ${a.trigger}, mode: ${a.mode}, duration: ${
          a.durationMs !== null ? `${a.durationMs}ms` : "inferred/unspecified"
        })`
    )
    .join("\n");

  const negatives = [
    "Do NOT copy any third-party brand names, logos, or proprietary images.",
    "Do NOT introduce horizontal scroll overflow on 1440px, 768px, or 390px viewports.",
    "Do NOT add decorative rainbow gradients, heavy blurred shadows, or badge clutter.",
    "Do NOT omit prefers-reduced-motion guards or visible :focus-visible rings.",
    "Do NOT install unnecessary third-party libraries outside the specified stack.",
  ];

  if (variant === "QUICK") {
    return [
      `# Quick Prompt — ${spec.title}`,
      `## 1. Design Objective\nBuild an original ${spec.design_scope} (${spec.category_slug}) with a ${spec.styles.join(", ")} visual direction: ${spec.short_description}`,
      `## 2. Visual Tokens\n- Palette: ${palette}\n- Typography: ${spec.typography.headingFont} (${spec.typography.headingSizePx}px, weight ${spec.typography.headingWeight}) / ${spec.typography.bodyFont} (${spec.typography.bodySizePx}px)\n- Max Width: ${spec.layout.maxWidth}px (${spec.layout.type})`,
      `## 3. Motion & Stack\n${motionLine}\n- Stack: ${tech}`,
      `## 4. Negative Rules\n${negatives.map((n) => `- ${n}`).join("\n")}`,
    ].join("\n\n");
  }

  return [
    `# ${variant === "DEVELOPER" ? "Developer" : "Detailed"} Implementation Prompt — ${spec.title}`,
    `## 1. Design Objective\nCreate an original, production-ready ${spec.design_scope} component/page (${spec.category_slug}) implementing: ${spec.short_description}`,
    `## 2. Visual Direction\nAdopt a restrained ${spec.styles.join(", ")} aesthetic (${spec.theme_mode} theme) with crisp 1px borders and neutral surface hierarchy.`,
    `## 3. Layout Structure\nUse a ${spec.layout.type} structure capped at ${spec.layout.maxWidth}px container width with ${spec.layout.alignment} alignment.`,
    `## 4. Typography System\nHeading: ${spec.typography.headingFont}, ${spec.typography.headingSizePx}px, weight ${spec.typography.headingWeight}, tight tracking (-0.025em). Body: ${spec.typography.bodyFont}, ${spec.typography.bodySizePx}px, line-height 1.6.`,
    `## 5. Colour System\nTokens: ${palette}. Maintain >= 4.5:1 contrast for body copy and >= 3:1 for UI borders/focus rings.`,
    `## 6. Spacing System\nStrict 4px/8px grid: 64px–96px section vertical padding desktop (48px mobile), 24px container horizontal padding, 24px grid gaps.`,
    `## 7. Component Specifications\nInclude crisp interactive controls with default, hover, focus-visible, and active states using semantic HTML elements.`,
    `## 8. Animation Specifications\n${motionLine}\nAnimate only GPU-composited transform and opacity.`,
    `## 9. Interaction Behaviour\nEnsure full keyboard Tab/Enter/Space/Escape support and immediate visual state updates.`,
    `## 10. Desktop Layout (1440×900)\nRender ${spec.layout.type} inside ${spec.layout.maxWidth}px container with balanced negative space.`,
    `## 11. Tablet Layout (768×1024)\nAdapt multi-column grids cleanly to 2 columns with 24px outer padding.`,
    `## 12. Mobile Layout (390×844)\nStack vertically with >= 44px touch targets and zero horizontal overflow.`,
    `## 13. Accessibility Requirements\nUse semantic landmarks, single <h1>, visible :focus-visible outline, and @media (prefers-reduced-motion: reduce) fallbacks.`,
    `## 14. Technical Implementation\nImplement in Next.js App Router (.tsx), React, TypeScript strict mode, and Tailwind CSS.${
      variant === "DEVELOPER"
        ? " Keep static layout in Server Components and isolate interactive/animated parts in minimal 'use client' islands with typed Props interfaces."
        : ""
    }`,
    `## 15. Performance Requirements\nZero unused dependencies, explicit dimensions on media, CLS < 0.05.`,
    `## 16. Negative Instructions\n${negatives.map((n) => `- ${n}`).join("\n")}`,
    `## 17. Expected Deliverables\nDeliver clean .tsx files verified across 1440px, 768px, and 390px viewports.`,
  ].join("\n\n");
}

export function seedPublicPlatformData(db: DatabaseSync): void {
  const countRow = db.prepare("SELECT COUNT(*) as c FROM designs").get() as { c: number };
  if (countRow.c > 0) return;

  const now = new Date().toISOString();

  // Demo users (Free & Pro accounts for local testing — never production credentials)
  const demoFreeId = uid();
  const demoProId = uid();
  db.prepare(
    `INSERT OR IGNORE INTO users (id, email, password_hash, display_name, plan_tier, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(demoFreeId, "free@demo.local", "demo-only-free", "Alex Rivera (Free Demo)", "FREE", now);
  db.prepare(
    `INSERT OR IGNORE INTO users (id, email, password_hash, display_name, plan_tier, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(demoProId, "pro@demo.local", "demo-only-pro", "Jordan Chen (Pro Demo)", "PRO", now);

  const insertDesign = db.prepare(`
    INSERT INTO designs (
      id, slug, title, short_description, design_scope, category_slug, industry,
      styles_json, theme_mode, animation_type, primary_colors_json, recommended_tech_json,
      verified_tools_json, complexity, access_tier, is_featured, preview_template,
      typography_json, layout_json, animations_json, quality_score,
      saves_count, copies_count, views_count, attribution, license, status, published_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, ?)
  `);

  const insertPrompt = db.prepare(`
    INSERT INTO design_prompts (
      id, design_id, prompt_type, tool_target, access_tier, rendered_markdown, created_at
    ) VALUES (?, ?, ?, 'universal', ?, ?, ?)
  `);

  for (const spec of CURATED_SEED_DESIGNS) {
    const designId = uid();
    insertDesign.run(
      designId,
      spec.slug,
      spec.title,
      spec.short_description,
      spec.design_scope,
      spec.category_slug,
      spec.industry,
      JSON.stringify(spec.styles),
      spec.theme_mode,
      spec.animation_type,
      JSON.stringify(spec.primary_colors),
      JSON.stringify(spec.recommended_tech),
      JSON.stringify(spec.verified_tools),
      spec.complexity,
      spec.access_tier,
      spec.is_featured ? 1 : 0,
      spec.preview_template,
      JSON.stringify(spec.typography),
      JSON.stringify(spec.layout),
      JSON.stringify(spec.animations),
      spec.quality_score,
      spec.saves_count,
      spec.copies_count,
      spec.views_count,
      spec.attribution,
      spec.license,
      now,
      now
    );

    insertPrompt.run(uid(), designId, "QUICK", "FREE", buildPromptMarkdown(spec, "QUICK"), now);
    insertPrompt.run(uid(), designId, "DETAILED", "PRO", buildPromptMarkdown(spec, "DETAILED"), now);
    insertPrompt.run(uid(), designId, "DEVELOPER", "PRO", buildPromptMarkdown(spec, "DEVELOPER"), now);
  }

  // Create one starter collection for demo Pro user
  const colId = uid();
  db.prepare(
    "INSERT INTO collections (id, user_id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(colId, demoProId, "Minimal Dark Launch Kit", "Curated dark hero, command palette, and kinetic motion references.", now, now);
}
