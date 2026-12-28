# Development Roadmap & Phase 1 Implementation Plan

**Approach**: Strictly phased, milestone-driven execution. **Phase 1 is executed and validated with >= 10 approved websites before Phase 2 begins.**

---

## 1. Phase Overview (Phases 1–6)

| Phase | Scope | Exit Gate |
|---|---|---|
| **Phase 1 (Current)** | Internal Website Extractor PoC (`apps/admin` `.tsx`, `apps/api`, PostgreSQL, S3/MinIO, Celery+Redis, Playwright, Section Detector, AI Vision/DOM Analysis, 17-section Prompt Gen, Basic Review) | 10 approved test websites extracted, segmented, analysed, prompted, and reviewed cleanly |
| **Phase 2** | Original Design Generation (`services/design-generator`), Isolated Build Sandbox (`services/preview-builder`), Clean-room Reproducibility QA, Weighted Scoring, Human Comparison Review | 20 approved original designs with interactive sandboxed previews |
| **Phase 3** | Public Next.js `.tsx` Platform (`apps/web`): Homepage, Explore, Categories, Design Detail, Fullscreen Preview, Auth, Saved & Collections | Public flows verified on Desktop, Tablet, Mobile |
| **Phase 4** | Automated Discovery Engine (`services/discovery`): Source manager, RSS/API/CSV/allowlisted crawls, deduplication, relevance scoring, cost controls | Scheduled pipeline running with mandatory human approval |
| **Phase 5** | Monetisation & Launch: Stripe/Razorpay plans, server-side Pro gating, SEO/AEO/GEO (`sitemap.xml`, JSON-LD), Legal pages, Observability & Security Audit | 100 approved designs (10 sites, 40 sections, 20 animations, 20 components, 10 backgrounds) |
| **Phase 6** | Growth: Community submissions, Creator profiles, Semantic search (`pgvector`), Team workspaces, Revenue share | Post-launch expansion |

---

## 2. Phase 1 Detailed Milestones (Independently Testable)

### Milestone 1.1: Monorepo, Shared Schemas & Database Foundation
- Initialize pnpm workspace (`apps/admin`, `apps/web`, `packages/ui`, `packages/schemas`, `packages/shared-types`, `packages/configuration`).
- Initialize `apps/api` (FastAPI + SQLAlchemy 2 + Alembic) + `docker-compose.yml` (PostgreSQL 16 + pgvector, Redis, MinIO S3).
- Apply Phase 1 Alembic migration (`0001_phase1_extractor_core.py`).
- **Verification**: `alembic upgrade head` succeeds; FastAPI `/health` and Pydantic/Zod schema parity unit tests pass.

### Milestone 1.2: SSRF-Hardened Browser Extraction Worker
- Implement `services/browser-extractor` (Playwright + Chromium + Pillow/libwebp + FFmpeg).
- Implement SSRF pre-flight DNS/IP blocker + redirect interceptor + private S3 upload.
- Capture `1440×900`, `1280×800`, `768×1024`, `390×844`, full-page, lazy scroll sweep, sanitized DOM/CSS telemetry, and motion probes.
- **Verification**: Unit tests block `127.0.0.1`, `169.254.169.254`, `10.0.0.1`, `file://`; integration test captures a local/approved URL into MinIO.

### Milestone 1.3: Hybrid Section Detection & Admin Override
- Implement `services/section-detector` (semantic landmarks + geometric band clustering + section cropping).
- Implement `PATCH /api/admin/websites/{id}/sections` for merging, splitting, reordering, and re-typing.
- **Verification**: Fixture HTML/screenshots split accurately into `navigation`, `hero`, `features`, `pricing`, `footer`; manual patch updates DB and crops cleanly.

### Milestone 1.4: Provider-Agnostic AI Analysis & 17-Section Prompt Engine
- Implement `services/ai-analysis` with strict `observed` vs `inferred` JSON schema validation + retry logic + `ai_usage_logs` metering.
- Implement `services/prompt-generator` generating `QUICK`, `DETAILED`, and `DEVELOPER` 17-section prompts + `prompt_versions`.
- **Verification**: Schema validator rejects hallucinated fonts/invalid JSON and retries; generated prompts contain all 17 required sections.

### Milestone 1.5: Next.js `.tsx` Admin Extractor UI & 10-Site PoC Validation
- Build `apps/admin` (Next.js App Router `.tsx`): `/extractor`, `/queue`, `/websites/[id]`, `/prompts/[id]`.
- Run end-to-end extraction on >= 10 approved test websites, tune section detection/prompt quality, and verify cost/latency metrics.

---

## 3. Estimated Implementation & Operating Costs (Planning Estimates)

*Note: Indicative engineering & unit-economics ranges; actuals depend on selected model tiers and traffic.*

| Cost Category | Phase 1 PoC (10–25 sites) | MVP Production (100 designs/mo) | Notes |
|---|---|---|---|
| **AI Vision + Analysis + Prompt Gen** | ~\$5 – \$25 total | ~\$0.08 – \$0.35 / design | Using tiered vision + structured output models |
| **Phase 2 Design Gen + QA Reproducibility** | N/A in Phase 1 | ~\$0.35 – \$1.20 / design | Code gen + clean-room test build + vision scoring |
| **Infrastructure (Local / Dev -> Cloud)** | \$0 (Docker Compose local) | ~\$120 – \$350 / mo | Managed Postgres, Redis, FastAPI/Next.js containers, Playwright worker VPS, Cloudflare R2 |
| **Storage & CDN (R2 / S3)** | MinIO local (\$0) | ~\$5 – \$25 / mo | WebP/AVIF previews + zero-egress R2 CDN |
