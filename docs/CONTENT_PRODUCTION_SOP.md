# Content Production Standard Operating Procedure (SOP)

**Audience**: Internal Curators, Reviewers & Platform Administrators (System B)

---

## 1. Phase 1 Extraction & Prompt Curation Workflow

1. **Source & Rights Verification**:
   - Confirm target URL belongs to an approved source or has explicit permission (`EXPLICIT_PERMISSION`, `APPROVED_SOURCE`, or `ORIGINAL_SYNTHESIS_ONLY`).
   - Never submit URLs behind login walls, paywalls, or anti-bot CAPTCHAs.
2. **Submit in Admin Website Extractor (`/admin/extractor`)**:
   - Enter URL, source, attribution (studio/designer if public), category, and processing priority.
   - Select viewports (Desktop `1440×900`, Laptop `1280×800`, Tablet `768×1024`, Mobile `390×844`, Full Page) and enable section detection, token analysis, and prompt generation.
3. **Inspect Captures & Adjust Sections**:
   - Review Desktop/Mobile screenshots and detected section crops.
   - Use Admin Section Editor to merge split hero wrappers, remove cookie-banner false positives, or correct `section_type` classifications.
4. **Review AI Analysis & Prompts**:
   - Verify `observed` tokens (hex palette, font families, sizes) match rendered truth.
   - Ensure `inferred` motion notes do not fabricate exact millisecond timings when `duration_ms` is `null`.
   - Review `QUICK`, `DETAILED`, and `DEVELOPER` prompts: confirm all 17 sections are concrete, domain-neutral (no copied brand copy), and include tailored negative instructions.

---

## 2. Phase 2+ Pre-Publication Checklist (Mandatory Gates)

Before clicking **Approve** or **Publish**:
1. **Originality Gate**: Generated `.tsx` preview implements the design concept using original copy, original/open assets, and zero source brand identity.
2. **Security Gate**: `security_scan_results` and build logs show zero prohibited imports, zero runtime console errors, and clean isolated preview CSP.
3. **Rights Clearance Gate**: Attribution and license records (`design_attributions`, `design_licenses`) are complete; no unauthorized source screenshots are queued for `public-assets/`.
4. **Quality Score**: Weighted score >= `85 / 100` (and clean-room prompt reproducibility test passed).

---

## 3. Takedown & Audit Policy

- Any copyright or attribution concern triggers immediate status transition to `ARCHIVED` / `TAKEDOWN`, public asset removal, and immutable logging in `audit_logs`.
