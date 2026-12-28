import fs from "node:fs";
import { chromium, type Browser } from "playwright";
import sharp from "sharp";
import { DEFAULT_VIEWPORTS } from "@dpp/configuration";
import { writePrivateAsset, type StoredAssetMeta } from "@dpp/db";
import type {
  AnimationObservation,
  ExtractionOptions,
  ObservedDOMPayload,
  ViewportConfig,
} from "@dpp/shared-types";
import { EXTRACT_SANITIZED_DOM_SCRIPT, type RawEvaluateDOMResult } from "./dom-extractor";
import { assertSafePublicUrl } from "./ssrf";

export interface CaptureOutputItem {
  viewportName: string;
  viewportWidth: number;
  viewportHeight: number;
  asset: StoredAssetMeta;
  pngBuffer: Buffer;
}

export interface BrowserExtractionResult {
  finalUrl: string;
  httpStatus: number;
  loadTimeMs: number;
  domPayload: ObservedDOMPayload;
  domSnapshotAsset: StoredAssetMeta;
  captures: CaptureOutputItem[];
  motionNotes: AnimationObservation[];
}

function rgbDistance(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function rgbTripletToHex(r: number, g: number, b: number): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

async function encodeWebpOrPngFallback(
  pngBuffer: Buffer,
  quality: number
): Promise<{ buffer: Buffer; ext: "webp" | "png"; mimeType: "image/webp" | "image/png"; width: number; height: number }> {
  const meta = await sharp(pngBuffer).metadata();
  const width = meta.width ?? 1440;
  const height = meta.height ?? 900;
  // WebP hard limit is 16,383 x 16,383 px; tall full-page captures (especially 2x mobile) fall back to PNG cleanly
  if (width <= 16000 && height <= 16000) {
    try {
      const webp = await sharp(pngBuffer).webp({ quality }).toBuffer();
      return { buffer: webp, ext: "webp", mimeType: "image/webp", width, height };
    } catch {
      // fall through to PNG
    }
  }
  return { buffer: pngBuffer, ext: "png", mimeType: "image/png", width, height };
}

async function extractVisualPaletteFromPng(pngBuffer: Buffer): Promise<{
  dominantBackground: string | null;
  visualPalette: string[];
}> {
  const { data } = await sharp(pngBuffer)
    .resize(72, 45, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number; sat: number }>();
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const qr = r >> 4;
    const qg = g >> 4;
    const qb = b >> 4;
    const key = `${qr},${qg},${qb}`;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
    const entry = buckets.get(key);
    if (entry) {
      entry.count++;
      entry.rSum += r;
      entry.gSum += g;
      entry.bSum += b;
    } else {
      buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b, sat });
    }
  }

  const sortedByCount = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
  const topBg = sortedByCount[0];
  const dominantBackground = topBg
    ? rgbTripletToHex(topBg.rSum / topBg.count, topBg.gSum / topBg.count, topBg.bSum / topBg.count)
    : null;

  // Score buckets by frequency + chromatic saturation so brand accents aren't drowned out by backgrounds
  const scored = Array.from(buckets.values())
    .map((b) => ({
      rgb: [b.rSum / b.count, b.gSum / b.count, b.bSum / b.count] as [number, number, number],
      score: b.count * (1 + b.sat * 4),
    }))
    .sort((a, b) => b.score - a.score);

  const distinct: Array<[number, number, number]> = [];
  for (const item of scored) {
    if (distinct.every((d) => rgbDistance(d, item.rgb) > 34)) {
      distinct.push(item.rgb);
    }
    if (distinct.length >= 6) break;
  }

  return {
    dominantBackground,
    visualPalette: distinct.map(([r, g, b]) => rgbTripletToHex(r, g, b)),
  };
}

function findLocalBrowserExecutable(): string | undefined {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function launchIsolatedBrowser(): Promise<Browser> {
  const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH || findLocalBrowserExecutable();
  try {
    return await chromium.launch({
      headless: true,
      executablePath,
      args: [
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--disable-background-networking",
        "--disable-default-apps",
        "--disable-extensions",
        "--disable-sync",
      ],
    });
  } catch {
    return await chromium.launch({
      headless: true,
      channel: process.env.PLAYWRIGHT_CHROME_CHANNEL || "chrome",
    });
  }
}

export async function runBrowserExtraction(params: {
  websiteId: string;
  jobId: string;
  targetUrl: string;
  options: ExtractionOptions;
  viewports?: ViewportConfig[];
  allowLoopbackForLocalTests?: boolean;
  onProgress?: (stage: string, message: string) => void;
}): Promise<BrowserExtractionResult> {
  const {
    websiteId,
    jobId,
    targetUrl,
    options,
    viewports = DEFAULT_VIEWPORTS,
    allowLoopbackForLocalTests = false,
    onProgress,
  } = params;

  onProgress?.("CAPTURING", `Running SSRF validation for ${targetUrl}`);
  const safeTarget = await assertSafePublicUrl(targetUrl, { allowLoopbackForLocalTests });

  const browser = await launchIsolatedBrowser();
  const captures: CaptureOutputItem[] = [];
  const motionNotes: AnimationObservation[] = [];

  try {
    const desktopVp = viewports.find((v) => v.name === "desktop") ?? DEFAULT_VIEWPORTS[0]!;
    const context = await browser.newContext({
      viewport: { width: desktopVp.width, height: desktopVp.height },
      deviceScaleFactor: desktopVp.deviceScaleFactor,
      ignoreHTTPSErrors: false,
      javaScriptEnabled: true,
    });

    // Enforce strict request & redirect SSRF defense inside Playwright (with per-job DNS cache)
    let requestCount = 0;
    const hostValidationCache = new Map<string, Promise<boolean>>();

    const isSafeRequestUrl = async (reqUrl: string): Promise<boolean> => {
      let hostKey: string;
      try {
        const u = new URL(reqUrl);
        if (u.protocol !== "http:" && u.protocol !== "https:") return false;
        hostKey = `${u.protocol}//${u.hostname}:${u.port}`;
      } catch {
        return false;
      }
      const cached = hostValidationCache.get(hostKey);
      if (cached) return cached;

      const checkPromise = assertSafePublicUrl(reqUrl, { allowLoopbackForLocalTests })
        .then(() => true)
        .catch(() => false);
      hostValidationCache.set(hostKey, checkPromise);
      return checkPromise;
    };

    await context.route("**/*", async (route) => {
      const req = route.request();
      const reqUrl = req.url();
      requestCount++;
      if (requestCount > 600) {
        return route.abort("failed");
      }
      if (reqUrl.startsWith("data:") || reqUrl.startsWith("blob:") || reqUrl.startsWith("about:")) {
        return route.continue();
      }
      const allowed = await isSafeRequestUrl(reqUrl);
      if (!allowed) {
        return route.abort("accessdenied");
      }
      return route.continue();
    });

    const page = await context.newPage();
    page.setDefaultNavigationTimeout(45_000);
    page.setDefaultTimeout(20_000);

    const startMs = Date.now();
    onProgress?.("CAPTURING", `Navigating to ${safeTarget.canonicalUrl}`);
    let response = null;
    try {
      response = await page.goto(safeTarget.canonicalUrl, {
        waitUntil: "domcontentloaded",
        timeout: 45_000,
      });
    } catch (navErr) {
      const msg = navErr instanceof Error ? navErr.message : String(navErr);
      if (msg.includes("Timeout")) {
        onProgress?.("CAPTURING", "DOMContentLoaded timed out on heavy page; falling back to commit + hydration settle");
        response = await page.goto(safeTarget.canonicalUrl, {
          waitUntil: "commit",
          timeout: 20_000,
        });
        await page.waitForTimeout(3500);
      } else {
        throw navErr;
      }
    }

    const finalUrl = page.url();
    await assertSafePublicUrl(finalUrl, { allowLoopbackForLocalTests });

    const httpStatus = response?.status() ?? 200;
    if (httpStatus >= 400) {
      throw new Error(`Target website returned HTTP ${httpStatus}`);
    }

    // Wait for network idle (gracefully bounded so long-polling analytics don't hang)
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => undefined);
    await page.evaluate(() => document.fonts.ready).catch(() => undefined);
    await page.waitForTimeout(450);

    const loadTimeMs = Date.now() - startMs;

    // 1. Capture initial desktop viewport
    if (options.captureDesktop) {
      onProgress?.("CAPTURING", "Capturing Desktop (1440×900) viewport");
      const pngBuf = await page.screenshot({ type: "png", fullPage: false });
      const webpBuf = await sharp(pngBuf).webp({ quality: 84 }).toBuffer();
      const asset = writePrivateAsset(`${websiteId}/${jobId}/desktop_viewport.webp`, webpBuf, "image/webp");
      captures.push({
        viewportName: "desktop",
        viewportWidth: desktopVp.width,
        viewportHeight: desktopVp.height,
        asset,
        pngBuffer: pngBuf,
      });
    }

    // 2. Lazy-load scroll sweep & motion observation
    onProgress?.("CAPTURING", "Executing lazy-load scroll sweep & motion observation");
    const docHeight = await page.evaluate(() =>
      Math.min(14_000, Math.max(document.documentElement.scrollHeight, document.body.scrollHeight))
    );
    const step = Math.round(desktopVp.height * 0.75);
    let scrolledSections = 0;
    for (let y = step; y < docHeight; y += step) {
      await page.evaluate((scrollY) => window.scrollTo({ top: scrollY, behavior: "instant" }), y);
      await page.waitForTimeout(220);
      scrolledSections++;
      if (scrolledSections > 18) break;
    }

    // Check if scroll revealed opacity transitions or sticky headers
    if (options.analyseAnimations) {
      const stickyCount = await page.evaluate(() => {
        let sticky = 0;
        document.querySelectorAll("header, nav, section, div").forEach((el) => {
          const pos = getComputedStyle(el).position;
          if (pos === "sticky" || pos === "fixed") sticky++;
        });
        return sticky;
      });
      if (stickyCount > 0) {
        motionNotes.push({
          type: "sticky-positioning",
          trigger: "scroll",
          observationMode: "measured",
          durationMs: null,
          delayMs: null,
          easing: null,
          movementPx: null,
          selectorRole: "navigation",
          confidence: 0.92,
        });
      }
    }

    // Return to top before full-page capture & DOM telemetry
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(350);

    // 3. Full-page capture
    if (options.captureFullPage) {
      onProgress?.("CAPTURING", "Capturing full-page desktop render");
      const fullPng = await page.screenshot({ type: "png", fullPage: true });
      const encoded = await encodeWebpOrPngFallback(fullPng, 82);
      const asset = writePrivateAsset(
        `${websiteId}/${jobId}/desktop_full.${encoded.ext}`,
        encoded.buffer,
        encoded.mimeType
      );
      captures.push({
        viewportName: "full_page",
        viewportWidth: encoded.width,
        viewportHeight: encoded.height,
        asset,
        pngBuffer: fullPng,
      });
    }

    // 4. Extract sanitized DOM & computed styles at desktop + visual pixel palette from screenshot
    onProgress?.("CAPTURING", "Extracting sanitized DOM, computed CSS, and visual colour palette");
    const rawDom = (await page.evaluate(EXTRACT_SANITIZED_DOM_SCRIPT)) as RawEvaluateDOMResult;
    const desktopCapture = captures.find((c) => c.viewportName === "desktop");
    let mergedBgColors = rawDom.backgroundColorsObserved;
    let mergedColors = rawDom.colorsObserved;
    if (desktopCapture) {
      const visual = await extractVisualPaletteFromPng(desktopCapture.pngBuffer);
      if (visual.dominantBackground) {
        mergedBgColors = Array.from(new Set([visual.dominantBackground, ...mergedBgColors])).slice(0, 8);
      }
      if (visual.visualPalette.length > 0) {
        mergedColors = Array.from(new Set([...visual.visualPalette, ...mergedColors])).slice(0, 8);
      }
    }

    // 5. Optional Laptop, Tablet, Mobile captures + responsive diff
    let tabletColumns = rawDom.desktopColumns;
    let mobileColumns = 1;
    let mobileOverflow = false;

    const responsiveTargets: Array<{ enabled: boolean; name: "laptop" | "tablet" | "mobile" }> = [
      { enabled: options.captureLaptop, name: "laptop" },
      { enabled: options.captureTablet, name: "tablet" },
      { enabled: options.captureMobile, name: "mobile" },
    ];

    for (const target of responsiveTargets) {
      if (!target.enabled) continue;
      const vp = viewports.find((v) => v.name === target.name);
      if (!vp) continue;
      onProgress?.("CAPTURING", `Capturing ${vp.label} (${vp.width}×${vp.height})`);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(300);

      const vpPng = await page.screenshot({ type: "png", fullPage: false });
      const encodedVp = await encodeWebpOrPngFallback(vpPng, 84);
      const asset = writePrivateAsset(
        `${websiteId}/${jobId}/${vp.name}_viewport.${encodedVp.ext}`,
        encodedVp.buffer,
        encodedVp.mimeType
      );
      captures.push({
        viewportName: vp.name,
        viewportWidth: vp.width,
        viewportHeight: vp.height,
        asset,
        pngBuffer: vpPng,
      });

      if (vp.name === "tablet") {
        tabletColumns = await page.evaluate(() => {
          let cols = 1;
          document.querySelectorAll("section, main > div").forEach((el) => {
            const cs = getComputedStyle(el);
            if (cs.display === "grid" && cs.gridTemplateColumns !== "none") {
              cols = Math.max(cols, cs.gridTemplateColumns.split(" ").filter(Boolean).length);
            }
          });
          return Math.min(cols, 6);
        });
      }

      if (vp.name === "mobile") {
        const mobStats = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
          cols: 1,
        }));
        mobileOverflow = mobStats.overflow;
        mobileColumns = mobStats.cols;

        // Also capture mobile full page for section crops
        const mobFullPng = await page.screenshot({ type: "png", fullPage: true });
        const encodedMobFull = await encodeWebpOrPngFallback(mobFullPng, 80);
        const mobFullAsset = writePrivateAsset(
          `${websiteId}/${jobId}/mobile_full.${encodedMobFull.ext}`,
          encodedMobFull.buffer,
          encodedMobFull.mimeType
        );
        captures.push({
          viewportName: "mobile_full",
          viewportWidth: encodedMobFull.width,
          viewportHeight: encodedMobFull.height,
          asset: mobFullAsset,
          pngBuffer: mobFullPng,
        });
      }
    }

    const domPayload: ObservedDOMPayload = {
      finalUrl,
      title: rawDom.title || safeTarget.domain,
      httpStatus,
      loadTimeMs,
      documentHeightPx: rawDom.documentHeightPx,
      fontsLoaded: rawDom.fontsLoaded,
      colorsObserved: mergedColors,
      backgroundColorsObserved: mergedBgColors,
      typographyScale: rawDom.typographyScale,
      containerMaxWidthPx: rawDom.containerMaxWidthPx,
      responsiveDiff: {
        desktopColumns: rawDom.desktopColumns,
        tabletColumns,
        mobileColumns,
        mobileHasHorizontalOverflow: mobileOverflow,
      },
      cssAnimationsMeasured: [...rawDom.cssAnimationsMeasured, ...motionNotes],
      nodes: rawDom.nodes,
    };

    const domSnapshotAsset = writePrivateAsset(
      `${websiteId}/${jobId}/dom_snapshot.json`,
      JSON.stringify(domPayload, null, 2),
      "application/json"
    );

    await context.close();
    return {
      finalUrl,
      httpStatus,
      loadTimeMs,
      domPayload,
      domSnapshotAsset,
      captures,
      motionNotes: domPayload.cssAnimationsMeasured,
    };
  } finally {
    await browser.close();
  }
}
