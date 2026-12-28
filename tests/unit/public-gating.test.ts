import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  authenticateOrDemoLogin,
  createUserCollection,
  getGatedDesignPrompts,
  queryPublishedDesigns,
  resetDbForTests,
  toggleSaveDesign,
} from "@dpp/db";

describe("System A Public Platform: Server-Side Gating & Plan Limits", () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dpp-web-test-"));
    process.env.DPP_DB_PATH = path.join(tmpDir, "web.db");
    process.env.DPP_STORAGE_ROOT = path.join(tmpDir, "storage");
    resetDbForTests();
  });

  afterAll(() => {
    resetDbForTests();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("seeds 12 published designs across all 5 scopes", () => {
    const designs = queryPublishedDesigns({});
    expect(designs.length).toBe(12);
    const scopes = new Set(designs.map((d) => d.design_scope));
    expect(scopes).toEqual(new Set(["website", "section", "animation", "component", "background"]));
  });

  it("gates PRO prompts server-side for FREE users and unlocks for PRO users", () => {
    const designs = queryPublishedDesigns({});
    const freeDesign = designs.find((d) => d.access_tier === "FREE")!;
    const proDesign = designs.find((d) => d.access_tier === "PRO")!;

    const freeUserPromptsForFreeDesign = getGatedDesignPrompts(freeDesign.id, "FREE")!;
    expect(freeUserPromptsForFreeDesign.find((p) => p.promptType === "QUICK")?.locked).toBe(false);
    expect(freeUserPromptsForFreeDesign.find((p) => p.promptType === "DETAILED")?.locked).toBe(true);
    expect(freeUserPromptsForFreeDesign.find((p) => p.promptType === "DETAILED")?.renderedMarkdown).toBeNull();

    const freeUserPromptsForProDesign = getGatedDesignPrompts(proDesign.id, "FREE")!;
    expect(freeUserPromptsForProDesign.every((p) => p.locked && p.renderedMarkdown === null)).toBe(true);

    const proUserPrompts = getGatedDesignPrompts(proDesign.id, "PRO")!;
    expect(proUserPrompts.every((p) => !p.locked && Boolean(p.renderedMarkdown))).toBe(true);
  });

  it("enforces Free plan limits on saved designs (5) and collections (2)", () => {
    const auth = authenticateOrDemoLogin("free@demo.local")!;
    const designs = queryPublishedDesigns({});

    for (let i = 0; i < 5; i++) {
      toggleSaveDesign(auth.user.id, designs[i]!.id, true, "FREE");
    }
    expect(() => toggleSaveDesign(auth.user.id, designs[5]!.id, true, "FREE")).toThrow(/Free plan limit/);

    createUserCollection(auth.user.id, "Col 1", "", "FREE");
    createUserCollection(auth.user.id, "Col 2", "", "FREE");
    expect(() => createUserCollection(auth.user.id, "Col 3", "", "FREE")).toThrow(/Free plan limit/);
  });
});
