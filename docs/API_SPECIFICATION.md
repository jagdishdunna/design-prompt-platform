# API Specification

**Base URL**: `/api/v1` (aliased at `/api` for compatibility with requirements)  
**Framework**: FastAPI + Pydantic v2 (OpenAPI 3.1 auto-generated at `/api/docs` for internal/dev only; disabled in public production edge).  
**Auth**: HTTP-only Secure Session Cookie / Bearer JWT for Next.js `.tsx` Server Components & Client Actions.

---

## 1. Security & Access Control Rules

1. **Server-Side Prompt Gating**: `GET /api/designs/{id}/prompts` validates user tier (`FREE` vs `PRO`) in FastAPI before returning `DETAILED`, `DEVELOPER`, or `PRO`-tier prompts. Unauthenticated or Free requests receive masked metadata (`locked: true`, `required_tier: "PRO"`) with zero prompt body leakage.
2. **Admin Route Isolation**: All `/api/admin/*` endpoints require `curator`, `reviewer`, or `admin` role + valid CSRF/session + rate limit + audit log entry on every mutation.
3. **SSRF Validation**: `POST /api/admin/websites` and `POST /api/admin/websites/{id}/extract` validate scheme (`http|https`), normalize URL, resolve DNS, and reject private/reserved/metadata IPs before queuing.

---

## 2. Public APIs (System A — Consumed by `apps/web` `.tsx`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/designs` | Optional | Paginated gallery (`q`, `category`, `section_type`, `style`, `industry`, `color`, `theme`, `animation`, `tech`, `complexity`, `tier`, `verified_tool`, `sort=latest|popular|saved|copied|featured`, `cursor/page`, `limit<=48`). |
| `GET` | `/api/designs/{slug}` | Optional | Design detail metadata, design properties, color palette, typography, animation observations, tech recommendations, attribution, license, and related designs. |
| `GET` | `/api/designs/{id}/preview` | Optional | Returns isolated preview URL (`previews.domain.tld/...`), viewport presets, and CSP sandbox metadata. |
| `GET` | `/api/designs/{id}/prompts` | Optional (Tier-gated) | Returns accessible prompt variants (`QUICK`, `DETAILED`, `DEVELOPER`) + tool verification statuses. |
| `GET` | `/api/categories` | Public | Hierarchical categories (websites, sections, animations, components, backgrounds, styles) with published counts. |
| `GET` | `/api/tags` | Public | Filterable style/technology/industry tags. |
| `GET` | `/api/search` | Public | Combined PostgreSQL FTS + `pgvector` semantic search across published designs. |
| `GET` | `/api/featured` | Public | Curated featured designs for homepage. |
| `GET` | `/api/trending` | Public | Engagement-weighted popular designs (views + saves + prompt copies). |
| `POST` | `/api/designs/{id}/save` | Required | Save design to user library (checks Free plan limit). |
| `DELETE` | `/api/designs/{id}/save` | Required | Remove saved design. |
| `POST` | `/api/designs/{id}/copy-event` | Optional | Records copy analytics (`prompt_type`, `tool_target`). |
| `GET` | `/api/collections` | Required | List authenticated user's collections. |
| `POST` | `/api/collections` | Required | Create collection (`name`, `description`). Enforces Free plan limit. |
| `PATCH` | `/api/collections/{id}` | Required | Rename collection or add/remove `design_id`. |
| `DELETE` | `/api/collections/{id}` | Required | Delete user collection. |
| `POST` | `/api/submissions` | Required | Submit community inspiration URL (enters `DISCOVERED`/`PENDING_PERMISSION_REVIEW`). |
| `POST` | `/api/feedback` | Required | Submit prompt quality or design feedback. |

---

## 3. Internal Admin APIs (System B — Consumed by `apps/admin` `.tsx`)

### Phase 1 Endpoints (Extractor, Segmentation, AI Analysis, Prompt Gen, Review)

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/admin/sources` | Create/update inspiration source & allowlist rules. |
| `POST` | `/api/admin/discover` | Trigger manual/bulk/CSV or scheduled source discovery run. |
| `POST` | `/api/admin/websites` | Submit approved website URL (`url`, `source_id`, `attribution`, `permission_status`, `category`, `priority`). Performs SSRF + duplicate check. |
| `GET` | `/api/admin/websites` | List discovered websites with status/permission filters. |
| `GET` | `/api/admin/websites/{id}` | Full inspector payload: captures (signed short-lived private URLs), DOM summary, sections, AI analysis, prompts, job history. |
| `POST` | `/api/admin/websites/{id}/extract` | Enqueue Playwright extraction (`viewports`, `full_page`, `detect_sections`, `analyse_typography`, `analyse_colors`, `analyse_spacing`, `analyse_animations`, `generate_prompts`, `generate_design`). |
| `PATCH` | `/api/admin/websites/{id}/sections` | Admin manual adjust/merge/split/delete of detected sections. |
| `POST` | `/api/admin/sections/{id}/analyse` | Run or re-run AI visual + DOM analysis on a section (or website). |
| `POST` | `/api/admin/sections/{id}/generate-prompt` | Generate or regenerate 17-section `QUICK`/`DETAILED`/`DEVELOPER` prompts. |
| `PATCH` | `/api/admin/prompts/{id}` | Edit prompt manually (creates new `prompt_versions` row) or restore a prior version. |
| `GET` | `/api/admin/jobs` | Paginated processing queue with state, priority, attempt count. |
| `GET` | `/api/admin/jobs/{id}` | Job detail + chronological `processing_job_logs`. |
| `POST` | `/api/admin/jobs/{id}/retry` | Retry a `FAILED` or `CANCELLED` job idempotently. |
| `POST` | `/api/admin/jobs/{id}/cancel` | Cancel queued/running job safely. |

### Phase 2–5 Endpoints (Generation, QA, Publishing, Telemetry)

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/admin/sections/{id}/generate-design` | Generate original React/TSX/Tailwind implementation from analysis & prompt. |
| `POST` | `/api/admin/designs/{id}/build` | Run containerized sandbox build & dependency/security scan. |
| `POST` | `/api/admin/designs/{id}/test` | Run prompt reproducibility test (without leaking original code) + 8-criterion quality score. |
| `POST` | `/api/admin/designs/{id}/approve` | Record human review decision (`originality_cleared`, `security_cleared`, `rights_cleared` mandatory). |
| `POST` | `/api/admin/designs/{id}/publish` | Promote approved original design & immutable prompt versions to `PUBLISHED`. |
| `POST` | `/api/admin/designs/{id}/unpublish` | Move design to `ARCHIVED` and remove from public index. |
| `GET` | `/api/admin/analytics` | Production + user engagement metrics (daily/weekly/monthly). |
| `GET` | `/api/admin/ai-usage` | Token & USD expenditure by model, task type, and design. |
| `GET` | `/api/admin/audit-logs` | Searchable immutable admin action history. |

---

## 4. Standard Error Envelope

All endpoints return deterministic JSON error envelopes:

```json
{
  "error": {
    "code": "SSRF_BLOCKED_HOST",
    "message": "Target URL resolves to a restricted private or loopback network address.",
    "request_id": "req_01J...",
    "details": {}
  }
}
```
