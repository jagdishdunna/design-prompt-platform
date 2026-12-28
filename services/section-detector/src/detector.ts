import sharp from "sharp";
import { writePrivateAsset } from "@dpp/db";
import type {
  BoundingBox,
  ObservedDOMPayload,
  SanitizedDOMNode,
  SectionType,
} from "@dpp/shared-types";

export interface DetectedSectionOutput {
  sectionType: SectionType;
  sectionOrder: number;
  boundingBox: BoundingBox;
  designProperties: Record<string, unknown>;
  aiClassification: string;
  confidence: number;
  assets: Array<{
    assetType: string;
    storageKey: string;
    width: number;
    height: number;
    mimeType: string;
  }>;
}

function classifyBand(
  node: SanitizedDOMNode,
  childNodes: SanitizedDOMNode[],
  order: number,
  docHeight: number
): { sectionType: SectionType; confidence: number; rationale: string } {
  const combinedText = [node.textSample, ...childNodes.map((c) => c.textSample)]
    .join(" ")
    .toLowerCase();

  if (node.tag === "header" || node.tag === "nav" || (node.boundingBox.y < 140 && node.boundingBox.height <= 130)) {
    return { sectionType: "navigation", confidence: 0.94, rationale: "Top landmark header/nav band" };
  }
  if (node.tag === "footer" || node.boundingBox.y + node.boundingBox.height >= docHeight - 160 && node.boundingBox.height <= 700) {
    if (node.tag === "footer" || combinedText.includes("copyright") || combinedText.includes("privacy")) {
      return { sectionType: "footer", confidence: 0.92, rationale: "Bottom footer landmark" };
    }
  }

  const hasH1 = childNodes.some((c) => c.tag === "h1") || node.tag === "h1";
  if ((order <= 1 && node.boundingBox.y < 420 && node.boundingBox.height >= 260) || hasH1) {
    return { sectionType: "hero", confidence: 0.91, rationale: "Primary above-the-fold H1/hero band" };
  }

  if (/\b(pricing|per month|\/mo|billing|starter|enterprise|pro plan)\b/.test(combinedText)) {
    return { sectionType: "pricing", confidence: 0.87, rationale: "Pricing keywords & card columns" };
  }
  if (/\b(faq|frequently asked|questions)\b/.test(combinedText)) {
    return { sectionType: "faq", confidence: 0.86, rationale: "FAQ keywords" };
  }
  if (/\b(testimonial|trusted by|customers say|quote|review)\b/.test(combinedText)) {
    return { sectionType: "testimonials", confidence: 0.84, rationale: "Testimonial cues" };
  }
  if (/\b(contact|get in touch|send message|subscribe|newsletter)\b/.test(combinedText) || childNodes.some((c) => c.tag === "form")) {
    return { sectionType: "contact_form", confidence: 0.83, rationale: "Form or contact keywords" };
  }
  if (/\b(get started|start free|book a demo|try now|ready to)\b/.test(combinedText) && node.boundingBox.height < 520) {
    return { sectionType: "cta", confidence: 0.82, rationale: "Compact call-to-action band" };
  }
  if (/\b(case study|case studies|selected work|portfolio|projects)\b/.test(combinedText)) {
    return { sectionType: "case_studies", confidence: 0.81, rationale: "Portfolio/case study cues" };
  }
  if (/\b(\d+\+|\d+%|million|billion|customers|uptime)\b/.test(combinedText) && node.boundingBox.height < 420) {
    return { sectionType: "statistics", confidence: 0.79, rationale: "Numeric KPI indicators" };
  }
  if (node.display === "grid" || childNodes.some((c) => c.display === "grid")) {
    return { sectionType: "bento_grid", confidence: 0.8, rationale: "Multi-column CSS grid layout" };
  }
  if (/\b(features|capabilities|workflow|how it works|why choose)\b/.test(combinedText)) {
    return { sectionType: "features", confidence: 0.83, rationale: "Feature section signals" };
  }

  return { sectionType: "features", confidence: 0.72, rationale: "General content band" };
}

function verticalOverlapRatio(a: BoundingBox, b: BoundingBox): number {
  const top = Math.max(a.y, b.y);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  if (bottom <= top) return 0;
  const overlap = bottom - top;
  return overlap / Math.min(a.height, b.height);
}

export async function detectAndCropSections(params: {
  websiteId: string;
  jobId: string;
  domPayload: ObservedDOMPayload;
  fullPagePngBuffer?: Buffer;
}): Promise<DetectedSectionOutput[]> {
  const { websiteId, jobId, domPayload, fullPagePngBuffer } = params;
  const viewportWidth = domPayload.nodes[0]?.boundingBox.viewportWidth ?? 1440;

  // 1. Collect candidate band nodes spanning significant width & height
  const candidates = domPayload.nodes.filter((n) => {
    const isBandTag = ["header", "nav", "section", "article", "footer", "div"].includes(n.tag);
    const wideEnough = n.boundingBox.width >= viewportWidth * 0.65;
    const tallEnough = n.boundingBox.height >= 64 && n.boundingBox.height <= 2600;
    return isBandTag && wideEnough && tallEnough;
  });

  // Sort top-to-bottom, preferring semantic tags over generic divs at equal y
  const tagWeight: Record<string, number> = { header: 0, nav: 0, section: 1, footer: 1, article: 2, div: 3 };
  candidates.sort((a, b) => {
    if (Math.abs(a.boundingBox.y - b.boundingBox.y) > 24) {
      return a.boundingBox.y - b.boundingBox.y;
    }
    return (tagWeight[a.tag] ?? 5) - (tagWeight[b.tag] ?? 5);
  });

  // Deduplicate overlapping wrapper bands
  const selectedBands: SanitizedDOMNode[] = [];
  for (const cand of candidates) {
    const overlaps = selectedBands.some((picked) => verticalOverlapRatio(picked.boundingBox, cand.boundingBox) > 0.6);
    if (!overlaps) {
      selectedBands.push(cand);
    }
    if (selectedBands.length >= 14) break;
  }

  // Fallback: if a minimalist page has no explicit bands, create synthetic viewport slices
  if (selectedBands.length === 0) {
    const sliceHeight = Math.min(900, Math.max(400, domPayload.documentHeightPx));
    selectedBands.push({
      nodeId: "synthetic_hero",
      parentId: null,
      tag: "section",
      role: "region",
      depth: 1,
      boundingBox: { x: 0, y: 0, width: viewportWidth, height: sliceHeight, viewportWidth },
      textSample: domPayload.title,
      fontFamily: domPayload.fontsLoaded[0] ?? "system-ui",
      fontSizePx: domPayload.typographyScale.h1SizePx ?? 48,
      fontWeight: domPayload.typographyScale.h1Weight ?? 700,
      lineHeight: "1.1",
      letterSpacing: "-0.02em",
      textAlign: "left",
      backgroundColor: domPayload.backgroundColorsObserved[0] ?? "#FFFFFF",
      color: domPayload.colorsObserved[0] ?? "#09090B",
      border: "none",
      borderRadius: "0px",
      boxShadow: "none",
      padding: "48px 24px",
      margin: "0px",
      gap: "24px",
      display: "flex",
      gridTemplateColumns: "none",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "flex-start",
      position: "relative",
      overflow: "visible",
      opacity: 1,
      transform: "none",
      transitionProperty: "none",
      transitionDuration: "0s",
      transitionTimingFunction: "ease",
      animationName: "none",
      animationDuration: "0s",
    });
  }

  let imgWidth = viewportWidth;
  let imgHeight = domPayload.documentHeightPx;
  if (fullPagePngBuffer) {
    const meta = await sharp(fullPagePngBuffer).metadata();
    imgWidth = meta.width ?? imgWidth;
    imgHeight = meta.height ?? imgHeight;
  }

  const results: DetectedSectionOutput[] = [];
  for (let i = 0; i < selectedBands.length; i++) {
    const band = selectedBands[i]!;
    const children = domPayload.nodes.filter(
      (n) =>
        n.nodeId !== band.nodeId &&
        n.boundingBox.y >= band.boundingBox.y - 4 &&
        n.boundingBox.y + n.boundingBox.height <= band.boundingBox.y + band.boundingBox.height + 16
    );

    const classified = classifyBand(band, children, i, domPayload.documentHeightPx);
    const assets: DetectedSectionOutput["assets"] = [];

    if (fullPagePngBuffer) {
      const left = Math.max(0, Math.min(imgWidth - 10, band.boundingBox.x));
      const top = Math.max(0, Math.min(imgHeight - 10, band.boundingBox.y));
      const width = Math.max(10, Math.min(imgWidth - left, band.boundingBox.width));
      const height = Math.max(10, Math.min(imgHeight - top, band.boundingBox.height));

      if (width >= 32 && height >= 32) {
        const extracted = sharp(fullPagePngBuffer).extract({ left, top, width, height });
        let buf: Buffer;
        let ext: "webp" | "png" = "webp";
        let mimeType: "image/webp" | "image/png" = "image/webp";
        if (width <= 16000 && height <= 16000) {
          try {
            buf = await extracted.webp({ quality: 82 }).toBuffer();
          } catch {
            buf = await sharp(fullPagePngBuffer).extract({ left, top, width, height }).png().toBuffer();
            ext = "png";
            mimeType = "image/png";
          }
        } else {
          buf = await extracted.png().toBuffer();
          ext = "png";
          mimeType = "image/png";
        }
        const key = `${websiteId}/${jobId}/sections/${String(i + 1).padStart(2, "0")}_${classified.sectionType}.${ext}`;
        writePrivateAsset(key, buf, mimeType);
        assets.push({
          assetType: "desktop_crop",
          storageKey: key,
          width,
          height,
          mimeType,
        });
      }
    }

    results.push({
      sectionType: classified.sectionType,
      sectionOrder: i + 1,
      boundingBox: band.boundingBox,
      designProperties: {
        tag: band.tag,
        display: band.display,
        gridTemplateColumns: band.gridTemplateColumns,
        backgroundColor: band.backgroundColor,
        color: band.color,
        padding: band.padding,
        gap: band.gap,
        fontFamily: band.fontFamily,
        fontSizePx: band.fontSizePx,
        childCount: children.length,
        rationale: classified.rationale,
      },
      aiClassification: classified.sectionType,
      confidence: classified.confidence,
      assets,
    });
  }

  return results;
}
