# Original Design Generation & Preview Hosting Specification

**Services**: `services/design-generator` + `services/preview-builder`  
**Phase**: Phase 2 (after Phase 1 extractor validation)

---

## 1. Originality & Copyright Safeguards

`services/design-generator` generates **brand-new React + TypeScript (`.tsx`) + Tailwind CSS** implementations derived strictly from the abstracted structural `ai_analysis_results` and 17-section prompt—never from raw scraped HTML/CSS.

Mandatory rules enforced in code generation:
1. Original placeholder copy, brand names, and neutral editorial data.
2. Original SVG/geometric graphics or verified open-license placeholders (no hotlinked third-party brand logos, illustrations, or proprietary photos).
3. Strictly allowlisted dependencies (`react`, `react-dom`, `next`, `lucide-react`, `motion`, plus `gsap` or `three` only when `recommended_technologies` explicitly justifies them).
4. Fully responsive across `1440×900`, `1280×800`, `768×1024`, and `390×844`.

---

## 2. Isolated Execution & Build Sandbox (`services/preview-builder`)

Generated code **never** executes on the main FastAPI or Next.js application servers.

### Container Hardening
- Base template: Pre-baked Next.js / Vite React `.tsx` harness with locked `pnpm-lock.yaml` dependencies pre-cached inside the worker image.
- Dependency gate: Reject any generated `package.json` or import outside the verified allowlist; run lockfile/static AST check (`security_scan_results`) before build.
- Runtime flags:
  - `--network=none` during `npm/pnpm build`
  - Non-root UID/GID, `--cap-drop=ALL`, `--read-only` root filesystem with size-limited `/tmp`
  - Resource limits: 2 vCPU, 1.5 GB RAM, 90s hard build timeout (process group killed on timeout).

---

## 3. Preview Artifacts & Separate-Origin Hosting

On successful build, `preview-builder` publishes:
- Static compiled preview bundle to isolated preview origin (`https://previews.<domain>/p/{design_slug}/v{version}/`)
- Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`390×844`) rendered screenshots + WebP thumbnails
- Optional short animated WebM/MP4 preview clip
- Build logs & bundle metrics stored in `build_results`

`apps/web` embeds previews via `<iframe sandbox="allow-scripts" loading="lazy" referrerpolicy="no-referrer">` with strict Content-Security-Policy on the preview origin (`default-src 'self'; connect-src 'none'; frame-ancestors https://<main-domain>`).
