# Website Extraction Engine Specification

**Services**: `services/browser-extractor` + `services/section-detector`  
**Runtime**: Playwright (Python) + Chromium + FFmpeg + Pillow/libwebp  
**Phase**: **Phase 1 Core Deliverable**

---

## 1. Browser Automation Pipeline (`services/browser-extractor`)

For every approved URL in `QUEUED` state:

1. **Pre-Flight Security Check**: Validate URL scheme (`http|https`), resolve DNS, verify every resolved IP is globally routable (reject RFC1918, `127.0.0.0/8`, `169.254.0.0/16`, IPv6 `::1`, `fc00::/7`, `fe80::/10`). Attach Playwright route interceptor to re-validate redirects and block local/metadata/disallowed requests (`file://`, `ws://` to private IPs, oversized downloads > 25MB).
2. **Isolated Browser Context**: Fresh ephemeral `browser.new_context()` per job (no shared cookies, cache, or storage; JavaScript enabled; strict 30s navigation timeout; max 60s total capture budget per viewport).
3. **Resource & Font Readiness**:
   - Wait for `domcontentloaded` + `networkidle` (with graceful timeout fallback at 12s so streaming analytics don't hang the capture).
   - Await `document.fonts.ready` inside `page.evaluate`.
4. **Configurable Viewports** (Defaults stored in `system_settings` and editable in `apps/admin`):

| Device | Width × Height | `device_scale_factor` |
|---|---|---|
| Desktop | `1440 × 900` | `1` (or `2` optional) |
| Laptop | `1280 × 800` | `1` |
| Tablet | `768 × 1024` | `2` |
| Mobile | `390 × 844` | `2` |

5. **Lazy-Load Scroll Sweep**: Incrementally scroll down in `0.75 * viewportHeight` steps with `250ms` settle pauses (capped at 15,000px vertical height to prevent infinite-scroll traps), then scroll back to `y = 0` and wait `400ms` before full-page capture.
6. **Captures Saved to Private S3 (`internal-captures/{website_id}/{job_id}/`)**:
   - `desktop_viewport.png` + `desktop_viewport.webp`
   - `desktop_full.png` + `desktop_full.webp`
   - `laptop_viewport.png` / `tablet_viewport.webp` / `mobile_viewport.webp`
   - Section crop PNG/WebPs (`sections/{section_order}_{section_type}.webp`)
   - Interaction / animation sampled frames (`animations/{idx}_frame_{n}.webp`) + short WebM/MP4 clip via FFmpeg when continuous motion or scroll reveal is detected.

---

## 2. Sanitized DOM & Computed Style Extraction

Executed inside `page.evaluate()` returning JSON only (never raw HTML redistributed publicly; stripped of `<input type="password">`, `value` attributes on inputs, cookies, `localStorage`, session tokens, emails/PII).

### Extracted Signals per Significant Element
- **Identity & Tree**: `node_id`, `parent_id`, `tag` (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`, `button`, `a`, `h1`–`h6`, etc.), `role`, `depth`, `child_count`.
- **Geometry**: `bounding_box` (`x`, `y`, `width`, `height`), `viewport_visibility_ratio`, `z_index`, `position`, `overflow`.
- **Typography**: `font_family`, `font_size_px`, `font_weight`, `line_height`, `letter_spacing`, `text_align`, `text_sample_truncated` (max 120 chars for heading/CTA classification only).
- **Color & Surface**: `background_color`, `color`, `border` (`width`, `style`, `color`), `border_radius`, `box_shadow`, `opacity`, `backdrop_filter`.
- **Layout & Spacing**: `display` (`grid`, `flex`, `block`), `grid_template_columns`, `flex_direction`, `justify_content`, `align_items`, `gap`, `padding`, `margin`, `max_width`.
- **Motion Signals**: `transition_property`, `transition_duration`, `transition_timing_function`, `animation_name`, `animation_duration`, `transform`, plus IntersectionObserver / scroll delta comparisons between `y = 0`, `y = 50%`, and hover probes on primary interactive elements.
- **Responsive Diff**: Key layout deltas comparing `1440×900` vs `768×1024` vs `390×844` (column collapse, nav drawer toggle, font-size scaling).

---

## 3. Website Section Detection (`services/section-detector`)

Multi-signal hybrid segmentation pipeline:

1. **Semantic & Landmark Pass**: Identify top-level `<header>`, `<nav>`, `<main>` direct visual bands, `<footer>`, `<section>`, `<article>` spanning >= 60% container width and >= 80px height.
2. **Geometric Band Clustering**: Merge overlapping/nested wrappers and split oversized containers using vertical whitespace gaps, background color transitions, and horizontal dividers.
3. **Rule + AI Classification**: Map each candidate band to the 18 canonical `section_type` values (`navigation`, `hero`, `logo_cloud`, `features`, `bento_grid`, `product_showcase`, `services`, `testimonials`, `statistics`, `case_studies`, `portfolio`, `image_gallery`, `pricing`, `faq`, `cta`, `contact_form`, `footer`, `custom`) with a `classification_confidence` (`0.000`–`1.000`).
4. **Section Cropping**: Crop Desktop & Mobile full-page renders to each section's bounding box (with 8px context margin clamped to page bounds) and upload to `section_assets`.
5. **Admin Override**: `PATCH /api/admin/websites/{id}/sections` allows curators in `apps/admin` to adjust bounding box coordinates, merge adjacent bands, change `section_type`, reorder, or delete false-positive detections (`is_manually_adjusted = true`).

---

## 4. Animation & Interaction Analysis Rules

- **Controlled Probes**: Sample frames at `t=0ms`, `t=500ms`, `t=1200ms` (entrance), across 5 scroll stops (scroll-triggered / sticky / parallax), and on `:hover` of up to 8 primary buttons/cards.
- **Truthfulness Constraint**:
  - CSS `transition-duration` / `animation-duration` read from `getComputedStyle` are tagged `observation_mode: "measured"`.
  - Visual motion detected only across video/frame deltas (e.g., JS/GSAP/Canvas/WebGL float) without deterministic CSS timing is stored with `duration_ms: null` and `observation_mode: "inferred"`.
