# System Architecture

**Stack**: Next.js `.tsx` (`apps/web`, `apps/admin`) · FastAPI (`apps/api`) · Celery + Redis · Playwright + Chromium + FFmpeg · PostgreSQL (`pgvector`) · S3 / Cloudflare R2 · Isolated Build Containers

---

## 1. High-Level Two-System Architecture

The platform enforces a hard architectural boundary between **System A (Public Read/User Tier)**, **System B (Internal Admin & Control Plane)**, and **Isolated Worker/Execution Planes**.

```mermaid
flowchart TB
    subgraph Client["Clients"]
        PublicUser["Public Users & Pro Subscribers"]
        AdminUser["Internal Curators & Reviewers"]
    end

    subgraph NextJS["Next.js .tsx Applications"]
        WebApp["apps/web (Public SSR/RSC Platform)"]
        AdminApp["apps/admin (Internal Extractor & Review UI)"]
    end

    subgraph CoreAPI["Application Backend"]
        FastAPI["apps/api (FastAPI REST + RBAC + Rate Limiting)"]
    end

    subgraph DataLayer["Shared Data & Storage (Separated Prefixes/Permissions)"]
        PG[("PostgreSQL + pgvector")]
        Redis[("Redis Broker & Cache")]
        S3Internal[("S3/R2: internal-captures/ (Private)")]
        S3Public[("S3/R2: public-assets/ (CDN)")]
    end

    subgraph Workers["Isolated Background Workers (Celery)"]
        WDisc["Discovery Worker"]
        WExt["Browser Extractor Worker (Playwright + FFmpeg)"]
        WSeg["Section Detector Worker"]
        WAI["AI Analysis & Prompt Gen Workers"]
        WBuild["Isolated Design Build Worker (No Secrets / No Egress)"]
        WQA["QA & Reproducibility Worker"]
    end

    subgraph PreviewOrigin["Isolated Preview Hosting"]
        PreviewCDN["Separate Origin: previews.domain.tld (Strict CSP + iframe sandbox)"]
    end

    PublicUser --> WebApp
    AdminUser --> AdminApp
    WebApp -->|Public API + Server-side Gate| FastAPI
    AdminApp -->|Admin RBAC API| FastAPI
    FastAPI --> PG
    FastAPI --> Redis
    FastAPI --> S3Public
    FastAPI --> S3Internal

    Redis --> WDisc & WExt & WSeg & WAI & WBuild & WQA
    WExt -->|SSRF-Filtered Egress Only| S3Internal
    WSeg --> S3Internal & PG
    WAI -->|Provider-Agnostic AI Gateway| PG
    WBuild -->|Sandboxed Container| PreviewCDN
    WQA --> PreviewCDN & PG
    FastAPI -->|Upon Human Approval & Rights Gate| S3Public
```

---

## 2. Next.js `.tsx` Frontend Architecture

Both user-facing applications are built with **Next.js (App Router, TypeScript `.tsx`)** sharing typed contracts and UI primitives from monorepo packages:

- **`apps/web` (Public Platform — `.tsx`)**:
  - React Server Components (RSC) for SEO-critical gallery, category, and design detail pages (`/`, `/explore`, `/design/[slug]`, `/category/[slug]`).
  - Client `.tsx` interactive modules for viewport switching, prompt tabbing (`Quick`, `Detailed`, `Developer`), copy-to-clipboard events, filter drawers, and dashboard collections.
  - Server-side session check in Route Handlers / RSC fetches against `apps/api` so premium prompt payloads are never hydrated for unauthorized users.
- **`apps/admin` (Internal Studio & Extractor — `.tsx`)**:
  - Protected behind internal role authentication (`admin`, `reviewer`, `curator`).
  - Phase 1 priority screens: **Website Extractor** (`/extractor`), **Processing Queue** (`/queue`), **Website & Section Inspector** (`/websites/[id]`), **Prompt Editor & Comparison** (`/review/[id]`).
- **`packages/ui` (`.tsx`)**:
  - Shared design system components (minimal tokens, buttons, badges, cards, device frames, status timelines, diff/prompt panels, data tables) ensuring System A and System B share accessible primitives while maintaining clear visual separation.
- **`packages/schemas` & `packages/shared-types`**:
  - Single source of truth for API DTOs, processing state enums, and AI JSON schemas (Zod in TypeScript `.ts` mirrored 1:1 with Pydantic v2 in Python).

---

## 3. Processing State Machine

Every `discovered_websites` / `processing_jobs` record moves deterministically through the 18-state lifecycle:

```mermaid
stateDiagram-v2
    [*] --> DISCOVERED
    DISCOVERED --> PENDING_PERMISSION_REVIEW: Needs rights check
    DISCOVERED --> QUEUED: Approved source / admin submit
    PENDING_PERMISSION_REVIEW --> QUEUED: Rights cleared
    PENDING_PERMISSION_REVIEW --> REJECTED: Rights denied

    QUEUED --> CAPTURING: Extractor worker claims job
    CAPTURING --> CAPTURED: Screenshots & DOM saved
    CAPTURING --> FAILED: Timeout / SSRF / Network error

    CAPTURED --> SEGMENTING: Section detector starts
    SEGMENTING --> ANALYSING: Sections saved
    SEGMENTING --> FAILED

    ANALYSING --> GENERATING_PROMPT: Validated AI JSON saved
    ANALYSING --> FAILED: Schema validation exhausted retries

    GENERATING_PROMPT --> GENERATING_DESIGN: Phase 1 stops here or Phase 2 continues
    GENERATING_DESIGN --> BUILDING_PREVIEW: Original TSX generated
    BUILDING_PREVIEW --> TESTING: Sandbox build succeeded
    BUILDING_PREVIEW --> FAILED: Build/security scan failed

    TESTING --> PENDING_REVIEW: Score & QA report ready
    TESTING --> GENERATING_PROMPT: Auto-revise prompt on low score

    PENDING_REVIEW --> APPROVED: Human approval + mandatory gates
    PENDING_REVIEW --> REJECTED: Human rejection
    APPROVED --> PUBLISHED: Copied to public-assets & indexed
    PUBLISHED --> ARCHIVED: Unpublish / Takedown
    FAILED --> QUEUED: Manual retry / Backoff retry
```

> **Phase 1 Stopping Point**: In Phase 1 (Technical Proof of Concept), the pipeline executes `QUEUED -> CAPTURING -> CAPTURED -> SEGMENTING -> ANALYSING -> GENERATING_PROMPT -> PENDING_REVIEW` so operators can validate extraction, segmentation, AI analysis, and 17-section prompts before enabling automated design generation (`GENERATING_DESIGN`) and sandboxed preview builds (`BUILDING_PREVIEW`) in Phase 2.

---

## 4. Network & Trust Boundaries

1. **Public Zone**: `apps/web` + CDN (`public-assets/`). Only reads `PUBLISHED` designs and user-owned collections/saves.
2. **Preview Origin Zone**: Separate domain (`previews.<domain>`) serving static compiled bundles produced by `services/preview-builder`. Zero access to main cookies, `localStorage` of main origin, or internal APIs.
3. **Control Plane Zone**: `apps/admin` + `apps/api`. Enforces RBAC, Zod/Pydantic validation, SSRF pre-flight checks, and audit logging.
4. **Extractor Worker Zone**: `services/browser-extractor` runs in a locked-down container with:
   - Outbound egress routed through an SSRF-validating proxy / DNS resolver (blocks RFC1918, loopback, link-local `169.254.0.0/16`, IPv6 ULA/link-local).
   - No access to internal PostgreSQL credentials directly (communicates via signed job tokens or scoped internal queue payloads + pre-signed S3 upload URLs).
5. **AI Gateway Zone**: `services/ai-analysis` & `services/prompt-generator` wrap provider SDKs behind an adapter interface (`VisionAnalyzer`, `CodeGenerator`, `TextPromptBuilder`) supporting OpenAI, Anthropic, Google Gemini, or local vLLM without changing downstream schemas.
6. **Build Sandbox Zone (Phase 2+)**: Ephemeral rootless container (`--network=none` during `npm run build` using pre-cached allowlisted dependency layer, CPU/RAM/time cgroups).

---

## 5. Technical Dependencies

| Layer | Dependency | Purpose |
|---|---|---|
| Frontend | Next.js 15+, React 19, TypeScript 5.x, Tailwind CSS v4, Motion (`motion/react`), Lucide icons | Public & Admin `.tsx` apps |
| API | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.x (async), Alembic, SlowAPI/Redis rate limiter | Typed REST API + OpenAPI |
| Browser | Playwright (Python), Chromium headless, Pillow / `sharp` / libwebp, FFmpeg | Multi-viewport capture & video sampling |
| Queue | Celery 5.x, Redis 7.x | Priority queues (`extract`, `ai`, `build`, `qa`), exponential backoff |
| Database | PostgreSQL 16 + `pgvector` | Relational store, FTS (`tsvector`), semantic embeddings |
| Storage | Cloudflare R2 / AWS S3 (MinIO in local dev) | Separate private & public asset buckets |
| Testing | Vitest, Playwright E2E, Pytest, `pytest-asyncio`, Ruff, TypeScript `tsc --noEmit` | Automated verification |
