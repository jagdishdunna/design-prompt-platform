# Discovery Engine Specification

**Service**: `services/discovery`  
**Phase**: Phase 1 (Manual Admin URL Intake + Normalization + Dedup) · Phase 4 (Automated Source Scheduling)

---

## 1. Configurable Source Management

`inspiration_sources` & `source_permissions` maintain an explicit allowlist of approved sources:
- Initial catalog entries: Awwwards, Godly, Land-book, SiteInspire, Dribbble, Behance, Codrops, CodePen, Lapa Ninja, One Page Love, Webflow showcases, Framer showcases, Independent agency websites, Designer portfolios, Product websites, Community submissions.
- Each source stores: `source_type` (`manual`, `bulk_url`, `csv`, `api`, `rss`, `search_api`, `crawl`, `community`), `is_allowlisted`, `daily_limit`, `rate_limit_rpm`, `allow_screenshots`, `allow_recordings`, `allow_automated_crawl`, `requires_attribution`.

---

## 2. Compliance & Access Rules

1. **No Circumvention**: Never bypass login gates, paywalls, CAPTCHAs, Cloudflare Turnstile/anti-bot challenges, or rate limits. If a target responds with 401/403/429 or bot-challenge markers, mark `FAILED` / `PENDING_PERMISSION_REVIEW` and stop.
2. **`robots.txt` Enforcement**: Automated crawlers fetch and cache `robots.txt` per domain (respecting `Disallow` and `Crawl-delay`) before fetching candidate pages.
3. **No Auto-Publish**: Discovered sites enter `DISCOVERED` or `PENDING_PERMISSION_REVIEW`, never `PUBLISHED`.

---

## 3. URL Normalization, Deduplication & Relevance Scoring

1. **Normalization**: Lowercase scheme/host, strip default ports (`:80`, `:443`), strip tracking query parameters (`utm_*`, `ref`, `fbclid`, `gclid`), strip URL fragments (`#...`), normalize trailing slashes, resolve canonical `<link rel="canonical">` after initial load.
2. **Duplicate Detection**:
   - Exact `canonical_url` unique constraint check.
   - Domain + normalized path hash check (`duplicate_of_id` pointer if variant).
3. **Accessibility & SSRF Gate**: Pre-flight DNS + IP validation (see `SECURITY_REQUIREMENTS.md`), followed by lightweight `HEAD`/navigation check.
4. **Relevance Scoring (`0.000` – `1.000`)**: Weighted heuristic combining source trust tier, layout richness signals (presence of hero/sections/animations), design category match, and absence of spam/parked-domain markers.
5. **Daily Limits**: Configurable `daily_discovery_limit` per source and globally via `system_settings`.
