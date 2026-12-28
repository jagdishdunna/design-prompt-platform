import {
  Prompt17SectionsSchema,
  type AIAnalysisResultPayload,
} from "@dpp/schemas";
import type {
  ObservedDOMPayload,
  Prompt17Sections,
  PromptType,
  ToolTarget,
} from "@dpp/shared-types";

export interface GeneratedPromptVariant {
  promptType: PromptType;
  toolTarget: ToolTarget;
  sectionsJson: Prompt17Sections;
  renderedMarkdown: string;
  negativeInstructions: string[];
}

function buildNegativeInstructions(analysis: AIAnalysisResultPayload): string[] {
  const isMinimal = analysis.design_styles.includes("minimal") || analysis.design_styles.includes("editorial");
  const isDark = analysis.design_styles.includes("dark");

  const rules = [
    "Do NOT generate a generic SaaS template or copy any real brand names, logos, or proprietary copy.",
    "Do NOT introduce horizontal page overflow at 1440px, 768px, or 390px viewports.",
    "Do NOT use arbitrary rainbow gradients, heavy blurred glow blobs, or exaggerated box shadows.",
    "Do NOT use inconsistent spacing outside the 4px/8px rhythm scale.",
    "Do NOT install unnecessary animation or UI libraries beyond the specified stack.",
    "Do NOT omit prefers-reduced-motion guards or accessible focus-visible outlines.",
  ];

  if (isMinimal) {
    rules.push("Do NOT add excessive rounded pills, badge clutter, or decorative background noise.");
  }
  if (isDark) {
    rules.push("Do NOT use pure #000000 backgrounds or low-contrast #444444 body text on dark surfaces.");
  }
  return rules;
}

function build17Sections(
  analysis: AIAnalysisResultPayload,
  dom: ObservedDOMPayload,
  detectedSectionsSummary: string[],
  variant: PromptType,
  toolTarget: ToolTarget
): Prompt17Sections {
  const { observed, inferred } = analysis;
  const fonts = observed.fonts_detected.length > 0 ? observed.fonts_detected.join(", ") : "Inter, system-ui, sans-serif";
  const h1Px = observed.heading_font_size_px ?? 56;
  const h1Weight = observed.heading_font_weight ?? inferred.typography.heading_weight;
  const bodyPx = dom.typographyScale.bodySizePx ?? 16;
  const maxWidth = observed.container_max_width_px ?? inferred.layout.max_width;
  const negatives = buildNegativeInstructions(analysis);

  const motionLines = inferred.animations
    .map(
      (a) =>
        `- ${a.type} (trigger: ${a.trigger}, mode: ${a.observation_mode}, duration: ${
          a.duration_ms !== null ? `${a.duration_ms}ms` : "inferred/unspecified"
        }) -> ${a.suggested_implementation}`
    )
    .join("\n");

  const toolPrefix =
    toolTarget === "universal"
      ? "Implement using Next.js App Router (`.tsx`), React, TypeScript, and Tailwind CSS."
      : `Target AI environment: ${toolTarget}. Generate clean, modular TypeScript (\`.tsx\`) components ready for immediate execution.`;

  const sectionBandNote =
    detectedSectionsSummary.length > 0
      ? `Page section sequence: ${detectedSectionsSummary.join(" -> ")}.`
      : `Primary focus section: ${analysis.section_type}.`;

  const devCodeGuidance =
    variant === "DEVELOPER"
      ? `Organize into Server Components for static structure and isolated \`"use client"\` islands only for interactive controls or Motion animations. Export typed Props interfaces and semantic CSS custom properties.`
      : `Keep components modular and cleanly typed in TypeScript (\`.tsx\`).`;

  return {
    design_objective: `Create an original, high-craft ${analysis.section_type.replace(/_/g, " ")} experience inspired by a ${analysis.design_styles.join(", ")} aesthetic. ${sectionBandNote} Use completely original placeholder copy and geometric/editorial visual assets.`,
    visual_direction: `Mood: ${inferred.visual_identity.mood}. ${inferred.visual_identity.hierarchy_notes} Maintain ${inferred.visual_identity.negative_space_ratio} negative space and ${inferred.visual_identity.composition}`,
    layout_structure: `Layout type: ${inferred.layout.type} with max container width ${maxWidth}px, horizontal alignment ${inferred.layout.alignment}, and column ratio ${inferred.layout.column_ratio}. Enforce crisp grid/flex alignment with zero visual clutter.`,
    typography_system: `Primary font stack: ${fonts}. Display headline: ${h1Px}px (weight ${h1Weight}, tight tracking -0.025em, line-height 1.08). Body copy: ${bodyPx}px (weight 400, line-height 1.6). Scale ratio: ${inferred.typography.scale_ratio}.`,
    colour_system: `Background: ${inferred.colors.background}; Foreground: ${inferred.colors.foreground}; Accent/Muted: ${inferred.colors.accent}. Observed palette tokens: ${observed.colors_hex.join(", ")}. ${inferred.colors.contrast_assessment}`,
    spacing_system: `Strict ${inferred.layout.spacing_base_px}px base scale (multiples of 4px/8px): section vertical padding 64px–96px desktop / 48px mobile, container horizontal padding 24px, grid gap 24px–32px, card inner padding 24px.`,
    component_specifications: `Key components: ${inferred.components.length > 0 ? inferred.components.join(", ") : "navigation, primary-cta, editorial-card, footer"}. Define crisp 1px borders, subtle hover transitions (150ms–200ms), and clear :focus-visible rings on every interactive control.`,
    animation_specifications: `${motionLines}\nOnly animate GPU-composited properties (transform, opacity).`,
    interaction_behaviour: `Support full keyboard navigation (Tab, Enter, Space, Escape for menus/drawers), clear active/hover feedback, and smooth responsive navigation collapse on smaller viewports.`,
    desktop_layout: `At 1440×900 & 1280×800: ${inferred.responsive_behavior.desktop} centered inside ${maxWidth}px max-width with balanced asymmetrical or grid proportions.`,
    tablet_layout: `At 768×1024: ${inferred.responsive_behavior.tablet}. Compact outer padding to 24px and preserve readable line lengths (55ch–70ch).`,
    mobile_layout: `At 390×844: ${inferred.responsive_behavior.mobile}. Ensure tap targets are >= 44px×44px and fluid widths prevent horizontal scroll.`,
    accessibility_requirements: `Use semantic landmarks (<header>, <nav>, <main>, <section>, <footer>), single <h1> with sequential headings, contrast >= 4.5:1, ${inferred.accessibility.keyboard_notes}, and ${inferred.accessibility.reduced_motion_fallback}`,
    technical_implementation: `${toolPrefix} Recommended stack: ${inferred.recommended_technologies.join(", ")}. ${devCodeGuidance}`,
    performance_requirements: `Prioritize server-rendered markup, lazy-load below-the-fold media, explicit width/height on media to keep CLS < 0.05, and zero unused third-party scripts.`,
    negative_instructions: negatives,
    expected_deliverables:
      variant === "DEVELOPER"
        ? `Deliver \`app/page.tsx\`, modular section components under \`components/*.tsx\`, shared TypeScript interfaces, and Tailwind CSS tokens verified across 1440px, 768px, and 390px.`
        : `Deliver clean responsive Next.js \`.tsx\` component code implementing all layout, token, motion, and accessibility specifications above.`,
  };
}

function renderMarkdown(
  variant: PromptType,
  sections: Prompt17Sections,
  analysis: AIAnalysisResultPayload
): string {
  if (variant === "QUICK") {
    return [
      `# Quick Design Prompt — ${analysis.title}`,
      "",
      `## 1. Design Objective`,
      sections.design_objective,
      `## 2. Visual Direction & Palette`,
      `${sections.visual_direction}\n- Palette: ${sections.colour_system}`,
      `## 3. Layout & Typography`,
      `- ${sections.layout_structure}\n- ${sections.typography_system}\n- ${sections.spacing_system}`,
      `## 4. Motion & Responsive`,
      `- ${sections.desktop_layout}\n- ${sections.mobile_layout}\n- ${sections.animation_specifications}`,
      `## 5. Technical & Negative Constraints`,
      `${sections.technical_implementation}`,
      ...sections.negative_instructions.map((n) => `- ${n}`),
    ].join("\n\n");
  }

  return [
    `# ${variant === "DEVELOPER" ? "Developer" : "Detailed"} Implementation Prompt — ${analysis.title}`,
    "",
    `## 1. Design Objective\n${sections.design_objective}`,
    `## 2. Visual Direction\n${sections.visual_direction}`,
    `## 3. Layout Structure\n${sections.layout_structure}`,
    `## 4. Typography System\n${sections.typography_system}`,
    `## 5. Colour System\n${sections.colour_system}`,
    `## 6. Spacing System\n${sections.spacing_system}`,
    `## 7. Component Specifications\n${sections.component_specifications}`,
    `## 8. Animation Specifications\n${sections.animation_specifications}`,
    `## 9. Interaction Behaviour\n${sections.interaction_behaviour}`,
    `## 10. Desktop Layout\n${sections.desktop_layout}`,
    `## 11. Tablet Layout\n${sections.tablet_layout}`,
    `## 12. Mobile Layout\n${sections.mobile_layout}`,
    `## 13. Accessibility Requirements\n${sections.accessibility_requirements}`,
    `## 14. Technical Implementation\n${sections.technical_implementation}`,
    `## 15. Performance Requirements\n${sections.performance_requirements}`,
    `## 16. Negative Instructions\n${sections.negative_instructions.map((n) => `- ${n}`).join("\n")}`,
    `## 17. Expected Deliverables\n${sections.expected_deliverables}`,
  ].join("\n\n");
}

export function generateAllPromptVariants(params: {
  analysis: AIAnalysisResultPayload;
  domPayload: ObservedDOMPayload;
  detectedSectionsSummary: string[];
  toolTarget?: ToolTarget;
}): GeneratedPromptVariant[] {
  const toolTarget = params.toolTarget ?? "universal";
  const variants: PromptType[] = ["QUICK", "DETAILED", "DEVELOPER"];

  return variants.map((variant) => {
    const sectionsJson = Prompt17SectionsSchema.parse(
      build17Sections(
        params.analysis,
        params.domPayload,
        params.detectedSectionsSummary,
        variant,
        toolTarget
      )
    );
    return {
      promptType: variant,
      toolTarget,
      sectionsJson,
      renderedMarkdown: renderMarkdown(variant, sectionsJson, params.analysis),
      negativeInstructions: sectionsJson.negative_instructions,
    };
  });
}
