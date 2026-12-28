# Testing Plan & Acceptance Criteria

**Test Hierarchy**: `/tests/unit`, `/tests/integration`, `/tests/security`, `/tests/end-to-end`

---

## 1. Test Tooling

- **Python (`apps/api`, `/services/*`)**: `pytest`, `pytest-asyncio`, `httpx` (ASGI test client), `respx` / mocked AI adapters, `ruff`, `mypy`.
- **TypeScript / Next.js `.tsx` (`apps/web`, `apps/admin`, `packages/*`)**: `tsc --noEmit`, `eslint`, `vitest`, `@testing-library/react`.
- **End-to-End**: Playwright Test driving `apps/admin` and `apps/web` against test DB + MinIO.

---

## 2. Phase 1 Acceptance Tests

| ID | Category | Test Case | Expected Result |
|---|---|---|---|
| `AT-P1-01` | Security | Submit `http://127.0.0.1:8000`, `http://169.254.169.254/latest/meta-data/`, `http://10.0.0.5`, `file:///etc/passwd` to `POST /api/admin/websites` | Rejected synchronously with `422` / `SSRF_BLOCKED_HOST`; zero Playwright launch |
| `AT-P1-02` | Security | Target URL returns `302` redirect to `http://127.0.0.1` | Playwright route interceptor aborts redirect; job marked `FAILED` with SSRF audit log |
| `AT-P1-03` | Extraction | Submit approved test URL via `apps/admin/extractor` (`.tsx`) | Job transitions `QUEUED -> CAPTURING -> CAPTURED`; Desktop (`1440×900`), Laptop (`1280×800`), Tablet (`768×1024`), Mobile (`390×844`), Full-page WebP/PNG stored in `internal-captures/` |
| `AT-P1-04` | DOM Safety | Target page contains `<input type="password" value="secret">`, `localStorage`, and hidden `display:none` prompt-injection text | Password values, storage, and hidden injection strings excluded from `dom_snapshot` |
| `AT-P1-05` | Segmentation | Run `section-detector` on captured fixture page | Detects `navigation`, `hero`, `features`, `footer` with bounding boxes & cropped `section_assets`; admin `PATCH` merges/reorders cleanly |
| `AT-P1-06` | AI Analysis | Run `ai-analysis` with malformed LLM response on 1st attempt | Pydantic validator catches error, triggers retry, succeeds on valid JSON; `observed` matches DOM facts; `ai_usage_logs` records tokens/USD |
| `AT-P1-07` | Prompt Gen | Run `prompt-generator` from validated analysis | Produces `QUICK`, `DETAILED`, `DEVELOPER` variants; `DETAILED` & `DEVELOPER` contain all 17 mandatory sections |
| `AT-P1-08` | Retry/Idempotency | Fail extraction job artificially and invoke `POST /api/admin/jobs/{id}/retry` | Job re-queues cleanly without duplicate `website_captures` or corrupt state |
| `AT-P1-09` | PoC Benchmark | Execute full Phase 1 workflow on 10 approved test websites | >= 90% capture/segmentation completion, validated JSON, human-reviewed prompts ready |

---

## 3. Phase 2–5 Critical Acceptance Gates (Preview)

- **Prompt Gating Security Test**: Unauthenticated / Free-tier `GET /api/designs/{id}/prompts` never exposes `PRO` prompt bodies in API response or SSR HTML payload.
- **Sandbox Isolation Test**: `services/preview-builder` kills builds exceeding 90s or attempting `fetch()`/`fs.readFileSync('/etc/passwd')` during build; preview origin responds with `connect-src 'none'` CSP and `frame-ancestors`.
- **Publishing Gate Test**: Attempting `POST /api/admin/designs/{id}/publish` fails if `quality_score < 85` OR any of `originality_cleared`, `security_cleared`, `rights_cleared` is `false`.
