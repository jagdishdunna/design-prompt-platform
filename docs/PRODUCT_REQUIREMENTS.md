# Product Requirements Document (PRD)

**Product**: AI Design Inspiration & Prompt Platform  
**Positioning**: *Find inspiration. Copy the prompt. Build with AI.*  
**Frontend Stack**: Next.js (App Router, React 19, TypeScript `.tsx`, Tailwind CSS, Motion)  
**Backend & Workers**: FastAPI (Python), Playwright (Chromium), Celery + Redis, PostgreSQL (+ `pgvector`), S3/Cloudflare R2  
**Document Status**: Phase 1 Baseline — Ready for Architecture & Implementation Approval

---

## 1. Executive Summary & Product Vision

Traditional design inspiration platforms (e.g., Awwwards, Godly, Land-book) showcase finished websites visually, while component directories (e.g., 21st.dev) focus on isolated snippets. Neither systematically bridges **visual design discovery**, **structural & motion comprehension**, and **reproducible AI implementation prompts**.

This platform provides two strictly separated but database-connected systems:
- **System A (Public Design Inspiration Platform — Next.js `.tsx`)**: A minimal, neutral-canvas gallery where designers, developers, agencies, and AI builders discover curated designs, inspect live sandboxed previews across viewports, inspect extracted design tokens, and copy implementation-ready AI prompts (Quick, Detailed, Developer, and verified tool-specific variants).
- **System B (Internal AI Content Production Engine — Next.js `.tsx` Admin + FastAPI + Isolated Workers)**: A controlled, rights-aware pipeline that discovers candidate URLs, captures multi-viewport screenshots and DOM/animation telemetry via Playwright, segments pages into sections, runs structured vision+DOM AI analysis, generates 17-section prompts, builds *original* React/TSX implementations in isolated containers, runs automated prompt-reproducibility QA, and gates publication behind human approval.

> **Core Rule**: The platform is **not** an AI website builder. It does not host user-edited sites or redistribute third-party source code, proprietary images, or unapproved screenshots.

---

## 2. Target Audience & Personas

| Persona | Primary Goal | Key Features Used |
|---|---|---|
| **UI/UX & Web Designers** | Explore layout, typography, spacing, and motion references and translate concepts into working prototypes | Explore filters, Section/Animation galleries, Design Detail token inspector, Quick/Detailed prompts |
| **Frontend & Creative Developers** | Reproduce complex layouts, GSAP/Motion/Three.js interactions cleanly in React/Next.js `.tsx` | Developer prompt variant, Technical recommendations, Fullscreen viewport preview |
| **Vibe Coders & AI Builders** | Copy tested, high-signal prompts into Claude Code, Cursor, v0, Lovable, Bolt, or ChatGPT/Codex | Verified compatibility badges, Copy prompt tracking, Negative instructions |
| **Founders, Agencies & Freelancers** | Curate visual direction for client/product sprints and share collections | Collections, Saved designs, Pro prompt tiers |
| **Internal Curators & Admins (System B)** | Submit approved URLs, verify rights, tune section boundaries, review QA scores, publish | Admin Website Extractor, Processing Queue, Human Review Comparison UI |

---

## 3. Supported AI Development Tools

Prompts use a **universal 17-section specification format** plus optional tool-specific adaptations for:
- Claude Code
- ChatGPT & Codex
- Cursor
- Lovable
- Bolt
- v0
- Other AI coding assistants

**Compatibility Badge Rule**: A tool compatibility badge may display **"Verified"** *only* when a `prompt_test_results` record confirms that submitting the prompt (without original implementation code) to that tool/model target passed automated build + reproducibility scoring. Unverified targets are marked **"Universal (Unverified)"** or omitted.

---

## 4. Functional Requirements

### 4.1 System A — Public Platform (`apps/web`, Next.js `.tsx`)
- **Routes**:
  - Public discovery: `/`, `/explore`, `/websites`, `/sections`, `/animations`, `/components`, `/backgrounds`, `/typography`, `/styles`, `/industries`, `/collections`, `/category/[slug]`, `/design/[slug]`, `/preview/[slug]`
  - Conversion & Info: `/pricing`, `/submit`, `/about`, `/privacy`, `/terms`, `/licensing`
  - Auth & Workspace: `/login`, `/register`, `/dashboard`, `/dashboard/saved`, `/dashboard/collections`, `/dashboard/settings`
- **Core Capabilities**:
  - Server-rendered SEO/AEO/GEO pages (`generateMetadata`, canonical URLs, dynamic `sitemap.xml`, JSON-LD `CreativeWork`/`SoftwareSourceCode` where applicable, `noindex` on filter permutations and `/preview/*`).
  - Faceted filtering (website type, section type, style, industry, colour hex/family, light/dark mode, animation type, tech stack, complexity, free/premium, verified AI tool).
  - Interactive device switcher (Desktop `1440×900`, Laptop `1280×800`, Tablet `768×1024`, Mobile `390×844`) inside sandboxed cross-origin iframe previews.
  - Server-side gated prompt delivery (`GET /api/designs/{id}/prompts`) ensuring Pro/Developer/Advanced Animation prompts are never leaked in SSR HTML or client bundles for unauthorized users.
  - User library: save designs, manage collections, view prompt copy history, submit community URLs and feedback.

### 4.2 System B — Internal Production Engine (`apps/admin` + `apps/api` + `/services/*`)
- **Phase 1 Scope (Current Milestone)**:
  - Manual URL submission via Next.js `.tsx` Admin Website Extractor (`/extractor`).
  - Strict SSRF validation, URL normalization, permission status tagging, and configurable viewport capture.
  - Playwright + Chromium isolated browser capture: Desktop (`1440×900`), Laptop (`1280×800`), Tablet (`768×1024`), Mobile (`390×844`), full-page capture, lazy-scroll sweep, and computed DOM/CSS extraction.
  - Section detection (semantic HTML + bounding boxes + visual segmentation) with admin manual adjust/merge/delete controls.
  - Provider-independent AI visual + DOM analysis producing strict JSON-schema-validated output separating **observed** DOM facts from **inferred** recommendations.
  - 17-section prompt generation (Quick, Detailed, Developer variants) with version history.
  - Basic admin review screen to inspect screenshots, sections, JSON analysis, and generated prompts for at least 10 approved test websites.
- **Phase 2–6 Scope**:
  - Original React/TSX/Tailwind design generation (`services/design-generator`) and containerized preview build (`services/preview-builder`).
  - Automated prompt reproducibility testing & 8-criterion weighted quality scoring (`>= 85/100` + mandatory Originality, Security, and Rights Clearance gates).
  - Automated discovery agent (RSS, official APIs, CSV, allowlisted crawling respecting `robots.txt` and rate limits).
  - Monetisation (Stripe / Razorpay), analytics, and community workflows.

---

## 5. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Security & Isolation** | Zero SSRF (private/loopback/link-local/metadata IP blocking + DNS rebinding protection); untrusted DOM/content treated as hostile data; generated builds executed only in isolated, network-restricted containers; previews hosted on a separate origin with strict CSP + `sandbox`. |
| **Copyright & Legal** | Internal research captures stored in private bucket prefix (`internal-captures/`) strictly separated from `public-assets/`. Source screenshots/recordings never published without explicit rights clearance. Original generated previews are default public output. |
| **Reliability & Idempotency** | State-machine-driven Celery jobs with exponential backoff, per-domain rate limits, dead-letter tracking, manual retry/cancel, and immutable version history for published prompts/designs. |
| **Performance & UX** | Neutral high-craft UI (4px/8px grid, light & dark modes); lazy-loaded gallery media (WebP/AVIF); Core Web Vitals targets: LCP < 2.5s, CLS < 0.05, INP < 200ms. |
| **Observability** | Structured JSON logs, correlation IDs per `job_id`, AI token/cost tracking per design, audit logs for all admin state transitions. |

---

## 6. Success Metrics & Phase 1 Acceptance Criteria

- **Phase 1 PoC Exit Criteria**:
  1. Admin submits an approved URL in `/apps/admin` (Next.js `.tsx`) -> triggers FastAPI -> Celery + Playwright worker.
  2. Captures Desktop, Tablet, Mobile, and Full-page PNG/WebP screenshots into S3/MinIO private storage.
  3. Extracts sanitized DOM hierarchy, computed typography, colour palette, layout metrics, and motion observations.
  4. Detects meaningful page sections with bounding boxes and crops section screenshots.
  5. Produces Pydantic/Zod-validated structured AI analysis distinguishing `observed` vs `inferred` fields.
  6. Generates 17-section Quick, Detailed, and Developer prompts with negative instructions.
  7. Admin inspects, edits/adjusts sections, edits/regenerates prompts, and logs review decisions across >= 10 approved test websites.
- **Launch Target (MVP Phase 5)**: 100 approved original designs (10 full websites, 40 sections, 20 animations, 20 components, 10 backgrounds).
