# Quality Assurance & Human Review Specification

**Service**: `services/quality-assurance`  
**Phase**: Phase 2 (automated reproducibility) + Phase 1 (basic human review UI)

---

## 1. Prompt Reproducibility Pipeline

No prompt is published immediately after generation. Every candidate design passes through clean-room reproducibility validation:

1. Take only the generated prompt (`QUICK` / `DETAILED` / `DEVELOPER`)—**never** pass the original generated `.tsx` code or source website assets.
2. Submit the prompt to the target AI coding model / tool evaluator in a clean context.
3. Build the test output inside `services/preview-builder` isolated container.
4. Capture Desktop (`1440×900`) and Mobile (`390×844`) screenshots of the test build.
5. Run automated visual + structural comparison + Playwright accessibility/overflow checks (`axe-core`, horizontal scroll check, console error check).
6. Store metrics in `prompt_test_results`. If score < threshold, trigger automated prompt refinement (max 1 auto-revision) before queuing for human review.

---

## 2. Configurable Weighted Quality Scoring

Weights stored in `system_settings` (editable by admin):

| Criterion | Default Weight | Primary Signals |
|---|---:|---|
| Visual quality | 20% | Visual balance, typography craft, contrast, aesthetic fidelity |
| Prompt reproducibility | 20% | Similarity between original generated design and clean-room prompt test output |
| Originality | 15% | Visual & copy differentiation from inspiration source |
| Responsive behaviour | 15% | Zero horizontal overflow, clean reflow on `1440`, `768`, `390` |
| Functionality | 10% | Zero runtime console errors, interactive states work |
| Animation quality | 10% | Smooth GPU transforms, reduced-motion compliance |
| Accessibility | 5% | `axe-core` critical/serious = 0, focus rings, semantic headings |
| Performance | 5% | Bundle size budget, render timing |

- **Initial Publication Threshold**: `85 / 100`.
- **Mandatory Non-Overridable Approval Gates** (independent of numerical score):
  1. `originality_cleared == true`
  2. `security_cleared == true`
  3. `rights_cleared == true`

---

## 3. Human Review Console (`apps/admin/review/[id]`)

Side-by-side comparison interface displaying:
- Internal Inspiration Screenshot (private signed URL) vs Original Generated Design Preview vs Clean-Room Prompt Test Output
- Extracted DOM facts & AI Analysis JSON
- Generated Prompts (with inline diff & edit/regenerate controls)
- Weighted Quality Score breakdown + Lighthouse/Axe/Build logs
- Attribution & Rights clearance status

Actions: **Approve**, **Reject**, **Edit Prompt**, **Regenerate Design**, **Regenerate Analysis**, **Request Changes**, **Change Category**, **Publish**, **Unpublish**, **Archive**.
