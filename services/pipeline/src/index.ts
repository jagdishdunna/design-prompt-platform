import { runValidatedAIAnalysis } from "@dpp/ai-analysis";
import { assertSafePublicUrl, runBrowserExtraction } from "@dpp/browser-extractor";
import {
  appendJobLog,
  createOrReuseWebsite,
  createProcessingJob,
  getDb,
  replaceWebsiteSections,
  saveAIAnalysisResult,
  saveCapture,
  saveGeneratedPrompt,
  updateJobStage,
  updateWebsiteStatus,
  writeAuditLog,
} from "@dpp/db";
import { generateAllPromptVariants } from "@dpp/prompt-generator";
import { ExtractionOptionsSchema, SubmitWebsiteRequestSchema } from "@dpp/schemas";
import { detectAndCropSections } from "@dpp/section-detector";
import type { ExtractionOptions, SectionType } from "@dpp/shared-types";

export interface SubmitAndExtractInput {
  url: string;
  sourceId?: string;
  sourceName?: string;
  attribution?: string;
  permissionStatus?: "UNKNOWN" | "APPROVED_SOURCE" | "EXPLICIT_PERMISSION" | "ORIGINAL_SYNTHESIS_ONLY" | "RESTRICTED" | "TAKEDOWN";
  category?: string;
  industry?: string;
  priority?: number;
  options?: Partial<ExtractionOptions>;
  allowLoopbackForLocalTests?: boolean;
  actorId?: string;
}

export async function submitWebsiteForExtraction(input: SubmitAndExtractInput) {
  const parsed = SubmitWebsiteRequestSchema.parse(input);
  const options = ExtractionOptionsSchema.parse(parsed.options ?? {});

  // 1. Synchronous SSRF & normalization gate BEFORE queuing
  const safe = await assertSafePublicUrl(parsed.url, {
    allowLoopbackForLocalTests: input.allowLoopbackForLocalTests,
  });

  const { website, deduplicated } = createOrReuseWebsite({
    sourceId: parsed.sourceId,
    sourceName: parsed.sourceName,
    submittedUrl: safe.submittedUrl,
    canonicalUrl: safe.canonicalUrl,
    domain: safe.domain,
    categorySlug: parsed.category,
    industry: parsed.industry,
    attribution: parsed.attribution,
    permissionStatus: parsed.permissionStatus,
  });

  const job = createProcessingJob({
    websiteId: website.id,
    jobType: "extract",
    priority: parsed.priority,
    options,
  }) as { id: string };

  writeAuditLog(input.actorId ?? "admin-studio", "SUBMIT_WEBSITE_EXTRACTION", "website", website.id, {
    url: safe.canonicalUrl,
    deduplicated,
    jobId: job.id,
  });

  return { website, jobId: job.id, deduplicated, options };
}

export async function executeExtractionJob(params: {
  jobId: string;
  allowLoopbackForLocalTests?: boolean;
}): Promise<{ websiteId: string; jobId: string; sectionsCount: number; promptsCount: number }> {
  const db = getDb();
  const job = db
    .prepare(
      `SELECT j.*, w.canonical_url, w.category_slug, w.id as w_id
       FROM processing_jobs j
       JOIN discovered_websites w ON w.id = j.website_id
       WHERE j.id = ?`
    )
    .get(params.jobId) as
    | {
        id: string;
        website_id: string;
        canonical_url: string;
        category_slug: string;
        options_json: string;
      }
    | undefined;

  if (!job) {
    throw new Error(`Processing job "${params.jobId}" not found.`);
  }

  const options = ExtractionOptionsSchema.parse(JSON.parse(job.options_json));
  const completedStages: string[] = ["QUEUED"];

  try {
    // Stage 1: CAPTURING
    updateWebsiteStatus(job.website_id, "CAPTURING");
    updateJobStage(job.id, "CAPTURING", "CAPTURING", completedStages);
    appendJobLog(job.id, "CAPTURING", "info", `Starting Playwright capture for ${job.canonical_url}`);

    const extraction = await runBrowserExtraction({
      websiteId: job.website_id,
      jobId: job.id,
      targetUrl: job.canonical_url,
      options,
      allowLoopbackForLocalTests: params.allowLoopbackForLocalTests,
      onProgress: (stage, msg) => appendJobLog(job.id, stage, "info", msg),
    });

    let fullPageCaptureId: string | null = null;
    let fullPagePngBuffer: Buffer | undefined;

    for (const cap of extraction.captures) {
      const capId = saveCapture({
        websiteId: job.website_id,
        jobId: job.id,
        viewportName: cap.viewportName,
        viewportWidth: cap.viewportWidth,
        viewportHeight: cap.viewportHeight,
        storageKey: cap.asset.key,
        mimeType: cap.asset.mimeType,
        byteSize: cap.asset.byteSize,
        sha256: cap.asset.sha256,
        domSnapshotKey: extraction.domSnapshotAsset.key,
        computedStylesSummary: {
          typographyScale: extraction.domPayload.typographyScale,
          colorsObserved: extraction.domPayload.colorsObserved,
          backgroundColorsObserved: extraction.domPayload.backgroundColorsObserved,
          responsiveDiff: extraction.domPayload.responsiveDiff,
        },
        httpStatus: extraction.httpStatus,
        finalUrl: extraction.finalUrl,
        loadTimeMs: extraction.loadTimeMs,
        fontsLoaded: extraction.domPayload.fontsLoaded,
      });
      if (cap.viewportName === "full_page") {
        fullPageCaptureId = capId;
        fullPagePngBuffer = cap.pngBuffer;
      } else if (!fullPageCaptureId && cap.viewportName === "desktop") {
        fullPageCaptureId = capId;
        fullPagePngBuffer = cap.pngBuffer;
      }
    }

    completedStages.push("CAPTURING", "CAPTURED");
    updateWebsiteStatus(job.website_id, "CAPTURED", extraction.domPayload.title);
    updateJobStage(job.id, "CAPTURED", "CAPTURED", completedStages);
    appendJobLog(
      job.id,
      "CAPTURED",
      "info",
      `Captured ${extraction.captures.length} viewports & ${extraction.domPayload.nodes.length} sanitized DOM nodes (${extraction.loadTimeMs}ms)`
    );

    // Stage 2: SEGMENTING
    updateWebsiteStatus(job.website_id, "SEGMENTING");
    updateJobStage(job.id, "SEGMENTING", "SEGMENTING", completedStages);
    appendJobLog(job.id, "SEGMENTING", "info", "Running hybrid semantic + bounding-box section detector");

    const detected = options.detectSections
      ? await detectAndCropSections({
          websiteId: job.website_id,
          jobId: job.id,
          domPayload: extraction.domPayload,
          fullPagePngBuffer,
        })
      : [];

    const sectionIds = replaceWebsiteSections(job.website_id, fullPageCaptureId, detected);
    completedStages.push("SEGMENTING");
    appendJobLog(job.id, "SEGMENTING", "info", `Detected and cropped ${detected.length} visual sections`);

    // Stage 3: ANALYSING
    updateWebsiteStatus(job.website_id, "ANALYSING");
    updateJobStage(job.id, "ANALYSING", "ANALYSING", completedStages);
    appendJobLog(job.id, "ANALYSING", "info", "Running validated AI visual & DOM analysis");

    const primarySection = detected.find((d) => d.sectionType === "hero") ?? detected[0];
    const primarySectionType: SectionType = primarySection?.sectionType ?? "hero";
    const primarySectionId = primarySection
      ? sectionIds[detected.indexOf(primarySection)] ?? null
      : null;

    const desktopCap = extraction.captures.find((c) => c.viewportName === "desktop");
    const mobileCap = extraction.captures.find((c) => c.viewportName === "mobile");
    const images = [
      desktopCap
        ? {
            label: "desktop_viewport",
            mimeType: "image/png",
            base64: desktopCap.pngBuffer.toString("base64"),
          }
        : null,
      mobileCap
        ? {
            label: "mobile_viewport",
            mimeType: "image/png",
            base64: mobileCap.pngBuffer.toString("base64"),
          }
        : null,
    ].filter((x): x is NonNullable<typeof x> => x !== null);

    const aiOutput = await runValidatedAIAnalysis({
      sectionType: primarySectionType,
      categorySlug: job.category_slug,
      domPayload: extraction.domPayload,
      images,
    });

    saveAIAnalysisResult({
      websiteId: job.website_id,
      sectionId: primarySectionId,
      provider: aiOutput.provider,
      modelName: aiOutput.modelName,
      observedData: aiOutput.validated.observed,
      inferredAnalysis: aiOutput.validated.inferred,
      rawValidated: aiOutput.validated,
      confidenceScore: aiOutput.validated.confidence_score,
      validationRetries: aiOutput.retries,
      jobId: job.id,
      promptTokens: aiOutput.promptTokens,
      completionTokens: aiOutput.completionTokens,
      costUsd: aiOutput.costUsd,
      latencyMs: aiOutput.latencyMs,
    });

    completedStages.push("ANALYSING");
    appendJobLog(
      job.id,
      "ANALYSING",
      "info",
      `Validated AI analysis (${aiOutput.provider}/${aiOutput.modelName}, confidence ${aiOutput.validated.confidence_score})`
    );

    // Stage 4: GENERATING_PROMPT
    let promptsCount = 0;
    if (options.generatePrompts) {
      updateWebsiteStatus(job.website_id, "GENERATING_PROMPT");
      updateJobStage(job.id, "GENERATING_PROMPT", "GENERATING_PROMPT", completedStages);
      appendJobLog(job.id, "GENERATING_PROMPT", "info", "Generating 17-section QUICK, DETAILED, and DEVELOPER prompts");

      const variants = generateAllPromptVariants({
        analysis: aiOutput.validated,
        domPayload: extraction.domPayload,
        detectedSectionsSummary: detected.map((d) => d.sectionType),
        toolTarget: "universal",
      });

      for (const v of variants) {
        saveGeneratedPrompt({
          websiteId: job.website_id,
          sectionId: primarySectionId,
          promptType: v.promptType,
          toolTarget: v.toolTarget,
          sectionsJson: v.sectionsJson,
          renderedMarkdown: v.renderedMarkdown,
          negativeInstructions: v.negativeInstructions,
          modelName: aiOutput.modelName,
        });
        promptsCount++;
      }
      completedStages.push("GENERATING_PROMPT");
      appendJobLog(job.id, "GENERATING_PROMPT", "info", `Saved ${promptsCount} prompt variants`);
    }

    // Phase 1 final review state
    updateWebsiteStatus(job.website_id, "PENDING_REVIEW");
    updateJobStage(job.id, "PENDING_REVIEW", "PENDING_REVIEW", [...completedStages, "PENDING_REVIEW"]);
    appendJobLog(job.id, "PENDING_REVIEW", "info", "Phase 1 extraction & prompt generation ready for human review");

    return {
      websiteId: job.website_id,
      jobId: job.id,
      sectionsCount: detected.length,
      promptsCount,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    updateWebsiteStatus(job.website_id, "FAILED");
    updateJobStage(job.id, "FAILED", "FAILED", completedStages, message);
    appendJobLog(job.id, "FAILED", "error", message);
    throw error;
  }
}
