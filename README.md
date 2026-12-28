# AI Design Inspiration & Prompt Platform

**Find inspiration. Copy the prompt. Build with AI.**

A two-system platform bridging website design inspiration and AI-powered implementation:
- **System A (Public Platform — Next.js `.tsx`)**: Design discovery, interactive previews, detailed implementation prompts, user collections, and subscriptions.
- **System B (Internal Production Engine — Next.js `.tsx` Admin + FastAPI / Playwright / AI Workers)**: Controlled website extraction, section segmentation, structured vision/DOM analysis, 17-section prompt generation, original sandboxed design generation, QA reproducibility testing, and human review.

## Repository Structure

```text
/apps
  /web                 # Public Next.js App Router application (.tsx)
  /admin               # Internal Next.js Admin & Review application (.tsx)
  /api                 # FastAPI backend API & OpenAPI service
/services
  /discovery           # Configurable URL discovery & deduplication
  /browser-extractor   # Playwright + Chromium + FFmpeg capture engine (SSRF-hardened)
  /section-detector    # Semantic + bounding-box + visual section segmentation
  /ai-analysis         # Provider-independent vision + DOM structured JSON analyzer
  /prompt-generator    # 17-section universal & tool-variant prompt builder
  /design-generator    # Original React/TSX/Tailwind implementation generator
  /preview-builder     # Containerized sandbox build & isolated preview publisher
  /quality-assurance   # Prompt reproducibility & weighted scoring pipeline
/packages
  /ui                  # Shared React/TypeScript (.tsx) design system components
  /schemas             # Shared JSON Schema, Zod (.ts) & Pydantic (.py) contracts
  /shared-types        # Shared TypeScript interfaces & state machine enums
  /configuration       # Environment, viewport, scoring & model configs
/infrastructure
  /docker              # Dockerfiles & Compose for API, workers, Redis, Postgres
  /deployment          # Production manifests, isolated preview origin & CSP configs
  /monitoring          # Structured logging, AI cost/token & worker health metrics
/tests
  /unit
  /integration
  /security
  /end-to-end
/docs                  # Complete architecture, specs, schema & Phase 1 SOPs
```

## Current Phase: Phase 1 — Technical Proof of Concept (Design & Planning)

Per the phased development plan, **Phase 1** focuses exclusively on the internal website extractor (`apps/admin` extractor UI + `apps/api` + `services/browser-extractor` + `services/section-detector` + `services/ai-analysis` + `services/prompt-generator` + PostgreSQL + S3/R2 storage), validated against at least 10 approved website inspirations before Phase 2 begins.

See [/docs/DEVELOPMENT_ROADMAP.md](./docs/DEVELOPMENT_ROADMAP.md) and [/docs/SYSTEM_ARCHITECTURE.md](./docs/SYSTEM_ARCHITECTURE.md) for full details.
