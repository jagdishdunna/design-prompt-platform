# Security, Privacy & Legal Requirements

---

## 1. Browser Extraction SSRF & Network Defense

Because System B accepts external URLs, `apps/api` and `services/browser-extractor` implement defense-in-depth SSRF protection:
- **Scheme Allowlist**: Only `http://` and `https://` permitted; `file://`, `ftp://`, `gopher://`, `data:`, `javascript:` rejected.
- **DNS & IP Validation**: Resolve A/AAAA records via a custom resolver prior to launching Playwright and **re-validate every redirect target** and Playwright network sub-request (`page.route("**/*")`). Block:
  - Loopback (`127.0.0.0/8`, `::1`)
  - Private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`)
  - Link-local / Cloud metadata (`169.254.0.0/16`, `fe80::/10`, `metadata.google.internal`, `169.254.169.254`)
  - Carrier-grade NAT (`100.64.0.0/10`) and multicast/unspecified (`0.0.0.0/8`)
- **DNS Rebinding Mitigation**: Pin validated IP resolution or route extractor egress through a dedicated Squid/Envoy egress proxy enforcing IP deny-lists at TCP connect time.
- **Resource Caps**: Max 25 MB response payload per resource, max 30s navigation timeout, max 150 requests per page, ephemeral browser context destroyed after job.

---

## 2. Prompt Injection & Untrusted Data Handling

- All scraped titles, DOM text, CSS comments, and screenshots are treated as **untrusted adversarial input**.
- HTML is never interpolated into admin or public views with `dangerouslySetInnerHTML`.
- AI prompts isolate extracted telemetry in strict XML/JSON data blocks with explicit system instructions forbidding instruction execution from page content.

---

## 3. Generated Code & Preview Isolation

- `services/preview-builder` runs builds in ephemeral rootless containers (`--network=none`, memory/CPU/time limits).
- Static AST + dependency check rejects `eval`, `Function()`, `child_process`, `fs`, network fetchers to private hosts, and unauthorized npm packages.
- Public previews are served from a **separate origin** (`previews.<domain>`) with:
  - `Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; frame-ancestors https://<main-domain>;`
  - `<iframe sandbox="allow-scripts">` (no `allow-same-origin`).

---

## 4. Copyright, Attribution & Takedown Controls

- **Hard Bucket Separation**: `internal-captures/` (private IAM role, short-lived pre-signed URLs for admins only) vs `public-assets/` (CDN-backed).
- Source screenshots/recordings are never copied to `public-assets/` unless `source_permissions.allow_screenshots == true` and explicit rights clearance is recorded. By default, only original generated previews are published.
- Takedown workflow: Updating `permission_status = TAKEDOWN` immediately unpublishes associated designs, purges CDN cache, and logs an immutable `audit_logs` entry.

---

## 5. Application & API Security

- Server-side tier enforcement on all `PRO` prompt endpoints.
- Strict Pydantic v2 / Zod input validation, parameterized SQLAlchemy queries, CSRF protection, and Redis-backed rate limiting on auth, search, submissions, and copy events.
- Secrets managed via environment/vault injection—never committed or exposed in Next.js `NEXT_PUBLIC_*` env vars.
