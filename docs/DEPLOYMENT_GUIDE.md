# Deployment & Infrastructure Guide

**Environments**: Local Docker Compose (Phase 1 Dev) · Staging · Production (Containerized Services + Managed Postgres/R2 + Separate Preview Origin)

---

## 1. Local Development Topology (`infrastructure/docker/docker-compose.yml`)

Services provisioned locally for Phase 1:
- `postgres` (`pgvector/pgvector:pg16`) — Shared relational + vector store
- `redis` (`redis:7-alpine`) — Celery broker & rate-limit cache
- `minio` — S3-compatible local storage with two buckets (`internal-captures`, `public-assets`)
- `api` — FastAPI (`uvicorn`) on `:8000`
- `worker-extractor` — Playwright + Chromium + FFmpeg Celery worker (`-Q extract,segment`)
- `worker-ai` — AI analysis & prompt generation Celery worker (`-Q ai,prompt`)
- `admin` — Next.js `.tsx` internal studio on `:3001`
- `web` — Next.js `.tsx` public platform on `:3000` (Phase 3+)

---

## 2. Environment Variables (Zero Secrets in Client Bundles)

- **Server-only (`apps/api`, `/services/*`)**:
  - `DATABASE_URL`, `REDIS_URL`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_INTERNAL_BUCKET`, `S3_PUBLIC_BUCKET`
  - `AI_PROVIDER_PRIMARY`, `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY`
  - `SESSION_SECRET`, `SSRF_EGRESS_PROXY_URL`
- **Next.js (`apps/web`, `apps/admin`)**:
  - `INTERNAL_API_BASE_URL` (server-only RSC/Route Handler URL)
  - `NEXT_PUBLIC_PREVIEW_ORIGIN` (isolated preview origin URL, e.g. `https://previews.example.com`)

---

## 3. Production Separation & Hardening

1. **Separate Origins**: `example.com` (`apps/web`), `studio.example.com` (`apps/admin`, behind VPN/Zero-Trust + RBAC), `previews.example.com` (Cloudflare R2/Pages static preview origin with strict CSP).
2. **Worker Isolation**: `worker-extractor` runs on dedicated egress-filtered nodes; `worker-builder` (Phase 2) runs rootless Docker/Firecracker sandboxes with `--network=none` during build.
3. **Monitoring (`infrastructure/monitoring`)**: Structured JSON logs (`job_id`, `website_id`, `stage`, `duration_ms`), Celery worker heartbeat alerts, AI spend daily cap circuit breaker (`system_settings.daily_ai_budget_usd`).
