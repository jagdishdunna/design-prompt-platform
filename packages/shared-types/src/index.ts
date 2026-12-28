export const PROCESSING_STATES = [
  "DISCOVERED",
  "PENDING_PERMISSION_REVIEW",
  "QUEUED",
  "CAPTURING",
  "CAPTURED",
  "SEGMENTING",
  "ANALYSING",
  "GENERATING_PROMPT",
  "GENERATING_DESIGN",
  "BUILDING_PREVIEW",
  "TESTING",
  "PENDING_REVIEW",
  "APPROVED",
  "PUBLISHED",
  "REJECTED",
  "FAILED",
  "ARCHIVED",
] as const;

export type ProcessingStatus = (typeof PROCESSING_STATES)[number];

export const PERMISSION_STATUSES = [
  "UNKNOWN",
  "APPROVED_SOURCE",
  "EXPLICIT_PERMISSION",
  "ORIGINAL_SYNTHESIS_ONLY",
  "RESTRICTED",
  "TAKEDOWN",
] as const;

export type PermissionStatus = (typeof PERMISSION_STATUSES)[number];

export const SECTION_TYPES = [
  "navigation",
  "hero",
  "logo_cloud",
  "features",
  "bento_grid",
  "product_showcase",
  "services",
  "testimonials",
  "statistics",
  "case_studies",
  "portfolio",
  "image_gallery",
  "pricing",
  "faq",
  "cta",
  "contact_form",
  "footer",
  "custom",
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export const PROMPT_TYPES = ["QUICK", "DETAILED", "DEVELOPER"] as const;
export type PromptType = (typeof PROMPT_TYPES)[number];

export const TOOL_TARGETS = [
  "universal",
  "claude_code",
  "chatgpt_codex",
  "cursor",
  "lovable",
  "bolt",
  "v0",
] as const;

export type ToolTarget = (typeof TOOL_TARGETS)[number];

export type ViewportName = "desktop" | "laptop" | "tablet" | "mobile" | "full_page";

export interface ViewportConfig {
  name: Exclude<ViewportName, "full_page">;
  label: string;
  width: number;
  height: number;
  deviceScaleFactor: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  viewportWidth: number;
}

export interface SanitizedDOMNode {
  nodeId: string;
  parentId: string | null;
  tag: string;
  role: string | null;
  depth: number;
  boundingBox: BoundingBox;
  textSample: string;
  fontFamily: string;
  fontSizePx: number;
  fontWeight: number;
  lineHeight: string;
  letterSpacing: string;
  textAlign: string;
  backgroundColor: string;
  color: string;
  border: string;
  borderRadius: string;
  boxShadow: string;
  padding: string;
  margin: string;
  gap: string;
  display: string;
  gridTemplateColumns: string;
  flexDirection: string;
  justifyContent: string;
  alignItems: string;
  position: string;
  overflow: string;
  opacity: number;
  transform: string;
  transitionProperty: string;
  transitionDuration: string;
  transitionTimingFunction: string;
  animationName: string;
  animationDuration: string;
}

export interface AnimationObservation {
  type: string;
  trigger: "page-load" | "scroll" | "hover" | "continuous" | "interaction";
  observationMode: "measured" | "inferred";
  durationMs: number | null;
  delayMs: number | null;
  easing: string | null;
  movementPx: number | null;
  selectorRole: string;
  confidence: number;
}

export interface ObservedDOMPayload {
  finalUrl: string;
  title: string;
  httpStatus: number;
  loadTimeMs: number;
  documentHeightPx: number;
  fontsLoaded: string[];
  colorsObserved: string[];
  backgroundColorsObserved: string[];
  typographyScale: {
    h1SizePx: number | null;
    h1Weight: number | null;
    bodySizePx: number | null;
    bodyWeight: number | null;
  };
  containerMaxWidthPx: number | null;
  responsiveDiff: {
    desktopColumns: number;
    tabletColumns: number;
    mobileColumns: number;
    mobileHasHorizontalOverflow: boolean;
  };
  cssAnimationsMeasured: AnimationObservation[];
  nodes: SanitizedDOMNode[];
}

export interface ExtractionOptions {
  captureDesktop: boolean;
  captureLaptop: boolean;
  captureTablet: boolean;
  captureMobile: boolean;
  captureFullPage: boolean;
  detectSections: boolean;
  analyseTypography: boolean;
  analyseColors: boolean;
  analyseSpacing: boolean;
  analyseAnimations: boolean;
  generatePrompts: boolean;
  generateDesign: boolean;
}

export interface Prompt17Sections {
  design_objective: string;
  visual_direction: string;
  layout_structure: string;
  typography_system: string;
  colour_system: string;
  spacing_system: string;
  component_specifications: string;
  animation_specifications: string;
  interaction_behaviour: string;
  desktop_layout: string;
  tablet_layout: string;
  mobile_layout: string;
  accessibility_requirements: string;
  technical_implementation: string;
  performance_requirements: string;
  negative_instructions: string[];
  expected_deliverables: string;
}

export interface ExtractionSummaryStats {
  websitesDiscovered: number;
  websitesProcessed: number;
  sectionsExtracted: number;
  promptsGenerated: number;
  failedJobs: number;
  aiTotalTokens: number;
  aiTotalCostUsd: number;
  avgProcessingMs: number;
}
