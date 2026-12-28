import { z } from "zod";
import {
  PERMISSION_STATUSES,
  PROMPT_TYPES,
  SECTION_TYPES,
  TOOL_TARGETS,
} from "@dpp/shared-types";

export const ExtractionOptionsSchema = z.object({
  captureDesktop: z.boolean().default(true),
  captureLaptop: z.boolean().default(false),
  captureTablet: z.boolean().default(true),
  captureMobile: z.boolean().default(true),
  captureFullPage: z.boolean().default(true),
  detectSections: z.boolean().default(true),
  analyseTypography: z.boolean().default(true),
  analyseColors: z.boolean().default(true),
  analyseSpacing: z.boolean().default(true),
  analyseAnimations: z.boolean().default(true),
  generatePrompts: z.boolean().default(true),
  generateDesign: z.boolean().default(false),
});

export const SubmitWebsiteRequestSchema = z.object({
  url: z.string().trim().min(4).max(2048),
  sourceId: z.string().optional(),
  sourceName: z.string().trim().min(1).max(120).default("Manual Submission"),
  attribution: z.string().trim().max(240).optional().default(""),
  permissionStatus: z.enum(PERMISSION_STATUSES).default("APPROVED_SOURCE"),
  category: z.string().trim().min(1).max(80).default("landing-page"),
  industry: z.string().trim().max(80).default("technology"),
  priority: z.coerce.number().int().min(1).max(10).default(5),
  options: ExtractionOptionsSchema.optional(),
});

export const ObservedAnalysisSchema = z.object({
  colors_hex: z.array(z.string()).min(1),
  fonts_detected: z.array(z.string()),
  heading_font_size_px: z.number().nullable(),
  heading_font_weight: z.number().nullable(),
  container_max_width_px: z.number().nullable(),
  css_animations_measured: z.array(
    z.object({
      selector_role: z.string(),
      property: z.string(),
      duration_ms: z.number().nullable(),
      easing: z.string().nullable(),
    })
  ),
});

export const InferredAnimationSchema = z.object({
  type: z.string(),
  trigger: z.string(),
  duration_ms: z.number().nullable(),
  observation_mode: z.enum(["measured", "inferred"]),
  confidence: z.number().min(0).max(1),
  suggested_implementation: z.string(),
});

export const AIAnalysisResultSchema = z.object({
  schema_version: z.string().default("1.0.0"),
  section_type: z.enum(SECTION_TYPES),
  title: z.string().min(3).max(180),
  design_styles: z.array(z.string()).min(1).max(8),
  observed: ObservedAnalysisSchema,
  inferred: z.object({
    visual_identity: z.object({
      mood: z.string(),
      hierarchy_notes: z.string(),
      negative_space_ratio: z.enum(["compact", "balanced", "generous"]),
      composition: z.string(),
    }),
    layout: z.object({
      type: z.string(),
      max_width: z.number().int().positive(),
      alignment: z.string(),
      column_ratio: z.string(),
      spacing_base_px: z.union([z.literal(4), z.literal(8)]),
    }),
    colors: z.object({
      background: z.string(),
      foreground: z.string(),
      accent: z.string(),
      contrast_assessment: z.string(),
    }),
    typography: z.object({
      heading_style: z.string(),
      heading_weight: z.number().int(),
      body_style: z.string(),
      scale_ratio: z.number(),
    }),
    components: z.array(z.string()),
    animations: z.array(InferredAnimationSchema),
    responsive_behavior: z.object({
      desktop: z.string(),
      tablet: z.string(),
      mobile: z.string(),
    }),
    accessibility: z.object({
      contrast_issues: z.array(z.string()),
      keyboard_notes: z.string(),
      reduced_motion_fallback: z.string(),
    }),
    recommended_technologies: z.array(z.string()).min(1),
    complexity: z.enum(["beginner", "intermediate", "advanced"]),
  }),
  confidence_score: z.number().min(0).max(1),
});

export type AIAnalysisResultPayload = z.infer<typeof AIAnalysisResultSchema>;

export const Prompt17SectionsSchema = z.object({
  design_objective: z.string().min(10),
  visual_direction: z.string().min(10),
  layout_structure: z.string().min(10),
  typography_system: z.string().min(10),
  colour_system: z.string().min(10),
  spacing_system: z.string().min(10),
  component_specifications: z.string().min(10),
  animation_specifications: z.string().min(10),
  interaction_behaviour: z.string().min(10),
  desktop_layout: z.string().min(10),
  tablet_layout: z.string().min(10),
  mobile_layout: z.string().min(10),
  accessibility_requirements: z.string().min(10),
  technical_implementation: z.string().min(10),
  performance_requirements: z.string().min(10),
  negative_instructions: z.array(z.string().min(4)).min(5),
  expected_deliverables: z.string().min(10),
});

export const UpdateSectionPatchSchema = z.object({
  action: z.enum(["update", "merge", "delete", "reorder"]),
  sectionId: z.string(),
  targetSectionId: z.string().optional(),
  sectionType: z.enum(SECTION_TYPES).optional(),
  sectionOrder: z.number().int().min(0).optional(),
  boundingBox: z
    .object({
      x: z.number(),
      y: z.number(),
      width: z.number().positive(),
      height: z.number().positive(),
      viewportWidth: z.number().positive(),
    })
    .optional(),
});

export const UpdatePromptPatchSchema = z.object({
  promptType: z.enum(PROMPT_TYPES),
  toolTarget: z.enum(TOOL_TARGETS).default("universal"),
  renderedMarkdown: z.string().min(20),
  restoreFromVersionId: z.string().optional(),
});

export function validateObservedCrossCheck(
  analysis: AIAnalysisResultPayload,
  domFonts: string[]
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const normalizedDomFonts = new Set(domFonts.map((f) => f.toLowerCase().trim()));
  if (normalizedDomFonts.size > 0) {
    for (const font of analysis.observed.fonts_detected) {
      if (!normalizedDomFonts.has(font.toLowerCase().trim())) {
        errors.push(`Observed font "${font}" was not detected in DOM document.fonts.`);
      }
    }
  }
  return { ok: errors.length === 0, errors };
}
