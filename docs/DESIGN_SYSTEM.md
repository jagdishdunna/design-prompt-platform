# Design System & UI Wireframes

**Implementation**: `packages/ui` + `apps/web` + `apps/admin` (Next.js `.tsx`, Tailwind CSS)  
**Aesthetic Direction**: Minimalist, editorial, neutral-canvas design resource where curated design previews are the hero—never cluttered SaaS chrome.

---

## 1. Design Tokens (Light & Dark Themes)

- **Spacing Scale**: Strict 4px / 8px grid (`4, 8, 12, 16, 24, 32, 48, 64, 96px`).
- **Colour System (CSS Variables mapped to Tailwind)**:
  - Light: `--bg: #FAFAFA`, `--surface: #FFFFFF`, `--surface-muted: #F4F4F5`, `--border: #E4E4E7`, `--text-primary: #09090B`, `--text-secondary: #52525B`, `--accent: #18181B`.
  - Dark: `--bg: #09090B`, `--surface: #111113`, `--surface-muted: #18181B`, `--border: #27272A`, `--text-primary: #FAFAFA`, `--text-secondary: #A1A1AA`, `--accent: #F4F4F5`.
- **Typography**: `Inter` / `Geist Sans` for UI & headings (`tracking-tight` on display sizes), `JetBrains Mono` / `Geist Mono` for prompt blocks, hex codes, CSS tokens, and job logs.
- **Surfaces & Radii**: Subtle `1px solid var(--border)`, restrained radius (`6px` controls, `10px` cards), zero decorative multi-color gradients or heavy drop shadows.

---

## 2. Core Reusable `.tsx` Component Library (`packages/ui`)

- `SiteNavbar.tsx` — Logo, top nav links, `Cmd+K` search trigger, theme toggle, Login / Get Started.
- `FilterSidebar.tsx` & `FilterChips.tsx` — Faceted filters (type, style, color swatches, light/dark, motion, tech, complexity, tier, verified tool).
- `DesignCard.tsx` — Dominant 16:10 / 4:3 preview image or hover-playable WebP/video, concise title, category label, Free/Pro indicator, hover Save + Quick Preview actions.
- `PreviewFrame.tsx` — Sandboxed iframe wrapper with Desktop (`1440×900`), Laptop (`1280×800`), Tablet (`768×1024`), Mobile (`390×844`) switcher, refresh, and fullscreen link.
- `PromptPanel.tsx` — Variant selector (`Quick` / `Detailed` / `Developer`), tool target selector, verified compatibility pill, syntax-clean prompt viewer, 1-click Copy button with toast + copy-event tracking, server-side Pro lock state.
- `AdminDataTable.tsx`, `StatusBadge.tsx`, `ProcessingTimeline.tsx` — Phase 1 internal queue & extractor stage monitors.

---

## 3. Key UI Wireframes

### 3.1 Public Design Detail Page (`/design/[slug]`)
```text
+------------------------------------------------------------------------------+
| Navbar: Logo | Explore | Websites | Sections | Animations | Pricing | [Search] |
+------------------------------------------------------------------------------+
| Breadcrumb: Explore / Sections / Hero / Minimal Editorial Split Hero         |
| Title + Short Description + [Save] [Add to Collection] [Fullscreen Preview]  |
+------------------------------------+-----------------------------------------+
|                                    | PROMPT PANEL                            |
| INTERACTIVE SANDBOXED PREVIEW      | [Quick] [Detailed] [Developer]          |
| [Desktop 1440] [Tablet] [Mobile]   | Tool: [Universal v] (Verified: Cursor)  |
| +--------------------------------+ | +-------------------------------------+ |
| |                                | | | 1. Design Objective                 | |
| |   Isolated Live Preview        | | | 2. Visual Direction                 | |
| |   (previews.domain.tld)        | | | ...                                 | |
| |                                | | | 16. Negative Instructions           | |
| +--------------------------------+ | +-------------------------------------+ |
|                                    | [ Copy Prompt ]                         |
| DESIGN TOKENS & TELEMETRY          |-----------------------------------------|
| Palette: [#18181B] [#FFF] [#A3A3A3]| Tech: Next.js · Tailwind · Motion       |
| Type: Inter 700 (72px) / 400 (16px)| Complexity: Advanced · License: Original|
+------------------------------------+-----------------------------------------+
| Related Designs (4-column grid)                                              |
+------------------------------------------------------------------------------+
```

### 3.2 Phase 1 Admin Website Extractor (`/admin/extractor`)
```text
+----------------------+-------------------------------------------------------+
| Admin Sidebar        | WEBSITE EXTRACTOR (Phase 1 PoC)                       |
| - Dashboard          | +---------------------------------------------------+ |
| - Sources            | | URL: [ https://...               ] Source: [Manual]| |
| - Discovered Sites   | | Category: [Hero v] Permission: [Approved Source v]  | |
| > Website Extractor  | | Attribution: [ Studio / Designer ] Priority: [5]    | |
| - Processing Queue   | | Options: [x] Desktop [x] Mobile [x] Tablet [x] Full | |
| - Extracted Sections | |          [x] Sections [x] Type/Color/Spacing/Motion | |
| - AI Analysis        | |          [x] Generate Prompts   [ ] Gen Design     | |
| - Prompt Library     | |                        [ Start Extraction Job ]     | |
| - Settings           | +---------------------------------------------------+ |
+----------------------+-------------------------------------------------------+
| LIVE PIPELINE TIMELINE: [x] Queued -> [x] Captured -> [>] Segmenting -> ...  |
| TABS: [Captures (Desktop/Mobile/Full)] [Sections (Adjust/Merge)] [AI JSON]   |
|       [Generated Prompts (Quick/Detailed/Developer)] [Job Logs]              |
+------------------------------------------------------------------------------+
```
