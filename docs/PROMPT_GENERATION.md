# Prompt Generation Engine Specification

**Service**: `services/prompt-generator`  
**Phase**: **Phase 1 Core Deliverable**

---

## 1. Objective

Transform structured `ai_analysis_results` + verified `observed` design tokens into deterministic, implementation-ready AI coding prompts—never vague prose like *"make a modern landing page."*

Every generated prompt uses **original domain-neutral content placeholders** (no copied brand names, proprietary copy, or copyrighted asset URLs).

---

## 2. Mandatory 17-Section Standard Prompt Structure

Every `DETAILED` and `DEVELOPER` prompt must populate all 17 structured sections (`sections_json` stored alongside rendered Markdown):

1. **Design objective** — Purpose of the page/section and target user action.
2. **Visual direction** — Aesthetic style, mood, surface treatment, contrast posture.
3. **Layout structure** — Container `max-width`, grid/flex topology, column ratios, vertical rhythm.
4. **Typography system** — Font families/fallbacks, weight hierarchy, exact `rem`/`px` scale, line-height, tracking.
5. **Colour system** — Semantic token table (`background`, `surface`, `foreground`, `muted`, `border`, `accent`) in hex/HSL + light/dark mode behaviour.
6. **Spacing system** — 4px/8px base unit, section padding (`py`), inner container padding, grid/flex gaps.
7. **Component specifications** — Exact anatomy, states (`default`, `hover`, `focus-visible`, `active`, `disabled`) for buttons, cards, nav, forms, badges.
8. **Animation specifications** — Entrance, scroll, hover, and continuous motion specs (explicitly tagging `measured` vs `inferred` timings).
9. **Interaction behaviour** — Keyboard navigation, drawer/modal toggles, tab switching, state transitions.
10. **Desktop layout (`>= 1280px` / `1440×900`)** — Multi-column proportions and alignment.
11. **Tablet layout (`768×1024`)** — Breakpoint adaptations and spacing compaction.
12. **Mobile layout (`390×844`)** — Stack order, touch targets (`>= 44px`), overflow prevention.
13. **Accessibility requirements** — Semantic landmarks, heading order, contrast >= 4.5:1 / 3:1, `prefers-reduced-motion`, ARIA attributes.
14. **Technical implementation** — Next.js `.tsx`, React, TypeScript strict props, Tailwind CSS classes, Motion/GSAP/Three.js guidance only when justified.
15. **Performance requirements** — Server/client boundary, lazy loading, `next/image` sizing, GPU-composited transforms (`transform`/`opacity` only).
16. **Negative instructions** — Tailored guardrails (e.g., no arbitrary rainbow gradients, no bloated `box-shadow` blobs, no horizontal scroll overflow, no generic SaaS card grids when editorial asymmetry is specified, no unnecessary dependencies).
17. **Expected deliverables** — Exact `.tsx` file list, props interface, responsive verification checklist.

---

## 3. Prompt Variants & Tool Targets

| Variant | Target Audience | Access Tier (Configurable) | Contents |
|---|---|---|---|
| **Quick Prompt** | Rapid prototyping / Vibe coders | `FREE` (selected) | Condensed visual direction, layout, palette, typography, core negative rules |
| **Detailed Prompt** | Full visual + responsive fidelity | `PRO` (or `FREE` for free-tier designs) | All 17 sections with exact tokens, breakpoints, states, and negative instructions |
| **Developer Prompt** | Production React/Next.js `.tsx` engineers | `PRO` | All 17 sections + component tree, TypeScript interfaces, Motion variants, accessibility & perf checklist |

Optional tool-specific adaptations (`claude_code`, `cursor`, `lovable`, `bolt`, `v0`, `chatgpt_codex`) wrap the universal 17-section specification with environment-appropriate file/component framing (e.g., App Router `app/page.tsx` + `components/*.tsx` for Claude Code/Cursor vs single self-contained React preview for v0).

---

## 4. Versioning & Immutability

- Every edit or regeneration creates a new `prompt_versions` row (`version_number + 1`) storing `sections_json`, `rendered_markdown`, `model_id`, and `edited_by`.
- Once a design is `PUBLISHED`, its referenced `prompt_versions` row is flagged `is_published_immutable = true`. Subsequent edits create a new draft version without mutating historical snapshots.
- Admins in `apps/admin` can diff any two versions side-by-side and restore a previous version as the active draft.
