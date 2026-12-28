import type { AnimationObservation, SanitizedDOMNode } from "@dpp/shared-types";

export interface RawEvaluateDOMResult {
  title: string;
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
  desktopColumns: number;
  cssAnimationsMeasured: AnimationObservation[];
  nodes: SanitizedDOMNode[];
}

/**
 * Browser-side self-contained script evaluated inside Playwright.
 * Exported as a raw string wrapper so esbuild/tsx/swc never injects `__name` helpers into browser context.
 * Strictly strips input values, passwords, storage, cookies, and invisible prompt-injection nodes.
 */
export const EXTRACT_SANITIZED_DOM_SCRIPT = `(() => {
  const MAX_NODES = 160;
  const MAX_TEXT = 110;

  // Use a 1x1 2D canvas so Chromium natively resolves oklch(), oklab(), lab(), color(srgb ...),
  // space-separated rgb(r g b / a), hsl(), and named CSS colors into exact sRGB bytes.
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 1;
  colorCanvas.height = 1;
  const colorCtx = colorCanvas.getContext("2d", { willReadFrequently: true });
  const colorCache = new Map();

  const rgbToHex = (raw) => {
    if (!raw || raw === "transparent" || raw === "none" || raw === "rgba(0, 0, 0, 0)") return null;
    if (colorCache.has(raw)) return colorCache.get(raw);

    let result = null;
    const match = raw.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/i);
    if (match) {
      const alpha = match[4] !== undefined ? Number.parseFloat(match[4]) : 1;
      if (alpha > 0.05) {
        const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0").toUpperCase();
        result = "#" + toHex(Number.parseInt(match[1] || "0", 10)) + toHex(Number.parseInt(match[2] || "0", 10)) + toHex(Number.parseInt(match[3] || "0", 10));
      }
    } else if (colorCtx) {
      try {
        colorCtx.clearRect(0, 0, 1, 1);
        colorCtx.fillStyle = "rgba(0,0,0,0)";
        colorCtx.fillStyle = raw;
        colorCtx.fillRect(0, 0, 1, 1);
        const px = colorCtx.getImageData(0, 0, 1, 1).data;
        if ((px[3] || 0) > 12) {
          const toHex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
          result = "#" + toHex(px[0] || 0) + toHex(px[1] || 0) + toHex(px[2] || 0);
        }
      } catch {}
    }

    colorCache.set(raw, result);
    return result;
  };

  const parseDurationMs = (raw) => {
    if (!raw || raw === "0s" || raw === "0ms") return null;
    const first = (raw.split(",")[0] || "").trim();
    if (first.endsWith("ms")) return Math.round(Number.parseFloat(first));
    if (first.endsWith("s")) return Math.round(Number.parseFloat(first) * 1000);
    return null;
  };

  const fontsSet = new Set();
  try {
    document.fonts.forEach((f) => {
      if (f.status === "loaded" && f.family) {
        fontsSet.add(f.family.replace(/["']/g, "").trim());
      }
    });
  } catch {}

  const colorsMap = new Map();
  const bgColorsMap = new Map();
  const nodes = [];
  const cssAnimationsMeasured = [];

  const interestingTags = new Set([
    "HEADER", "NAV", "MAIN", "SECTION", "ARTICLE", "ASIDE", "FOOTER",
    "H1", "H2", "H3", "H4", "P", "BUTTON", "A", "FORM", "UL", "IMG", "SVG", "DIV"
  ]);

  let h1SizePx = null;
  let h1Weight = null;
  const bodyCs = window.getComputedStyle(document.body);
  const bodySizePx = Number.parseFloat(bodyCs.fontSize) || 16;
  const bodyWeight = Number.parseInt(bodyCs.fontWeight, 10) || 400;
  const bodyBgHex = rgbToHex(bodyCs.backgroundColor);
  if (bodyBgHex) bgColorsMap.set(bodyBgHex, 10);

  let maxContainerWidth = null;
  let maxGridCols = 1;

  const idLookup = new WeakMap();
  const walkElements = Array.from(document.querySelectorAll("body *"));

  let counter = 0;
  for (const el of walkElements) {
    if (nodes.length >= MAX_NODES) break;
    const tagUpper = el.tagName.toUpperCase();
    if (
      tagUpper === "SCRIPT" || tagUpper === "STYLE" || tagUpper === "NOSCRIPT" ||
      tagUpper === "TEMPLATE" || tagUpper === "INPUT" || tagUpper === "TEXTAREA"
    ) {
      continue;
    }

    const cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number.parseFloat(cs.opacity) === 0) {
      continue;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) continue;

    const isLandmarkOrHeading =
      tagUpper !== "DIV" ||
      rect.width >= window.innerWidth * 0.5 ||
      cs.display === "grid" ||
      cs.display === "flex";

    if (!interestingTags.has(tagUpper) || !isLandmarkOrHeading) continue;

    const nodeId = "n_" + (++counter);
    idLookup.set(el, nodeId);

    let parentId = null;
    let p = el.parentElement;
    while (p) {
      const found = idLookup.get(p);
      if (found) { parentId = found; break; }
      p = p.parentElement;
    }

    let depth = 0;
    let dp = el.parentElement;
    while (dp && dp !== document.body) { depth++; dp = dp.parentElement; }

    const fgHex = rgbToHex(cs.color);
    const bgHex = rgbToHex(cs.backgroundColor);
    const borderHex = cs.borderTopWidth !== "0px" ? rgbToHex(cs.borderTopColor) : null;
    if (fgHex) colorsMap.set(fgHex, (colorsMap.get(fgHex) || 0) + 1);
    if (borderHex) colorsMap.set(borderHex, (colorsMap.get(borderHex) || 0) + 1);
    if (bgHex) {
      // Give buttons/CTAs extra color-palette weight so brand accent colors surface cleanly
      const weight = tagUpper === "BUTTON" || tagUpper === "A" ? 4 : 2;
      bgColorsMap.set(bgHex, (bgColorsMap.get(bgHex) || 0) + weight);
      if (tagUpper === "BUTTON" || tagUpper === "A") {
        colorsMap.set(bgHex, (colorsMap.get(bgHex) || 0) + 4);
      }
    }

    const fontSizePx = Math.round(Number.parseFloat(cs.fontSize) || 16);
    const fontWeight = Number.parseInt(cs.fontWeight, 10) || 400;

    if (tagUpper === "H1" && h1SizePx === null) {
      h1SizePx = fontSizePx;
      h1Weight = fontWeight;
    }

    const mw = Number.parseFloat(cs.maxWidth);
    if (Number.isFinite(mw) && mw >= 720 && mw <= 1600) {
      maxContainerWidth = maxContainerWidth === null ? Math.round(mw) : Math.max(maxContainerWidth, Math.round(mw));
    }

    if (cs.display === "grid" && cs.gridTemplateColumns && cs.gridTemplateColumns !== "none") {
      const cols = cs.gridTemplateColumns.split(" ").filter((c) => c.trim().length > 0).length;
      if (cols > maxGridCols && cols <= 12) maxGridCols = cols;
    }

    const transitionDurationMs = parseDurationMs(cs.transitionDuration);
    const animationDurationMs = parseDurationMs(cs.animationDuration);
    if (
      (transitionDurationMs !== null && cs.transitionProperty !== "none") ||
      (animationDurationMs !== null && cs.animationName !== "none")
    ) {
      if (cssAnimationsMeasured.length < 16) {
        cssAnimationsMeasured.push({
          type: animationDurationMs ? "css-keyframe:" + cs.animationName : "css-transition:" + cs.transitionProperty,
          trigger: tagUpper === "BUTTON" || tagUpper === "A" ? "hover" : "page-load",
          observationMode: "measured",
          durationMs: animationDurationMs ?? transitionDurationMs,
          delayMs: parseDurationMs(animationDurationMs ? cs.animationDelay : cs.transitionDelay),
          easing: (animationDurationMs ? cs.animationTimingFunction : cs.transitionTimingFunction) || null,
          movementPx: null,
          selectorRole: el.getAttribute("role") || tagUpper.toLowerCase(),
          confidence: 0.96,
        });
      }
    }

    let textSample = "";
    if (["H1", "H2", "H3", "H4", "BUTTON", "A", "P", "NAV"].includes(tagUpper)) {
      const rawText = el.innerText || "";
      textSample = rawText.replace(/\\s+/g, " ").trim().slice(0, MAX_TEXT);
    }

    const primaryFont = (cs.fontFamily.split(",")[0] || "").replace(/["']/g, "").trim();
    if (primaryFont) fontsSet.add(primaryFont);

    nodes.push({
      nodeId,
      parentId,
      tag: tagUpper.toLowerCase(),
      role: el.getAttribute("role"),
      depth,
      boundingBox: {
        x: Math.round(rect.left + window.scrollX),
        y: Math.round(rect.top + window.scrollY),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        viewportWidth: window.innerWidth,
      },
      textSample,
      fontFamily: primaryFont,
      fontSizePx,
      fontWeight,
      lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing,
      textAlign: cs.textAlign,
      backgroundColor: bgHex || "transparent",
      color: fgHex || "#000000",
      border: cs.border !== "0px none rgb(0, 0, 0)" ? cs.border : "none",
      borderRadius: cs.borderRadius,
      boxShadow: cs.boxShadow !== "none" ? cs.boxShadow : "none",
      padding: cs.padding,
      margin: cs.margin,
      gap: cs.gap,
      display: cs.display,
      gridTemplateColumns: cs.gridTemplateColumns,
      flexDirection: cs.flexDirection,
      justifyContent: cs.justifyContent,
      alignItems: cs.alignItems,
      position: cs.position,
      overflow: cs.overflow,
      opacity: Number.parseFloat(cs.opacity),
      transform: cs.transform !== "none" ? cs.transform : "none",
      transitionProperty: cs.transitionProperty,
      transitionDuration: cs.transitionDuration,
      transitionTimingFunction: cs.transitionTimingFunction,
      animationName: cs.animationName,
      animationDuration: cs.animationDuration,
    });
  }

  const sortPalette = (m) =>
    Array.from(m.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map((entry) => entry[0]);

  return {
    title: document.title.slice(0, 180),
    documentHeightPx: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    fontsLoaded: Array.from(fontsSet).slice(0, 10),
    colorsObserved: sortPalette(colorsMap),
    backgroundColorsObserved: sortPalette(bgColorsMap),
    typographyScale: { h1SizePx, h1Weight, bodySizePx, bodyWeight },
    containerMaxWidthPx: maxContainerWidth,
    desktopColumns: maxGridCols,
    cssAnimationsMeasured,
    nodes,
  };
})()`;

export function extractSanitizedDOMInPage(): RawEvaluateDOMResult {
  throw new Error("Use EXTRACT_SANITIZED_DOM_SCRIPT with page.evaluate");
}
