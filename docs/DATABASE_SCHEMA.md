# Database Schema Specification

**Engine**: PostgreSQL 16 + `pgvector`  
**Migrations**: Alembic (`apps/api/migrations`)  
**Conventions**: UUIDv7/UUIDv4 primary keys (`uuid`), UTC `timestamptz` (`created_at`, `updated_at`), strict foreign keys, partial/composite indexes, immutable version tables for published prompts and designs.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ user_roles : assigned
    roles ||--o{ user_roles : maps
    roles ||--o{ permissions : grants
    users ||--o{ subscriptions : holds
    subscription_plans ||--o{ subscriptions : defines

    inspiration_sources ||--o{ source_permissions : governs
    inspiration_sources ||--o{ discovered_websites : yields
    discovered_websites ||--o{ website_captures : produces
    discovered_websites ||--o{ website_sections : contains
    website_sections ||--o{ section_assets : stores
    website_sections ||--o{ animation_captures : records
    discovered_websites ||--o{ processing_jobs : tracks
    processing_jobs ||--o{ processing_job_logs : logs

    website_sections ||--o{ ai_analysis_results : analysed_by
    ai_models ||--o{ ai_analysis_results : runs
    ai_models ||--o{ ai_usage_logs : meters

    designs ||--o{ design_versions : versions
    designs ||--o{ prompts : owns
    prompts ||--o{ prompt_versions : versions
    prompt_versions ||--o{ prompt_test_results : verified_by
    designs ||--o{ design_assets : media
    designs ||--o{ design_previews : previews
    designs ||--o{ quality_scores : scored_by
    designs ||--o{ review_requests : reviewed_via
```

---

## 2. Core Enumerations

- `processing_status`: `DISCOVERED`, `PENDING_PERMISSION_REVIEW`, `QUEUED`, `CAPTURING`, `CAPTURED`, `SEGMENTING`, `ANALYSING`, `GENERATING_PROMPT`, `GENERATING_DESIGN`, `BUILDING_PREVIEW`, `TESTING`, `PENDING_REVIEW`, `APPROVED`, `PUBLISHED`, `REJECTED`, `FAILED`, `ARCHIVED`
- `permission_status`: `UNKNOWN`, `APPROVED_SOURCE`, `EXPLICIT_PERMISSION`, `ORIGINAL_SYNTHESIS_ONLY`, `RESTRICTED`, `TAKEDOWN`
- `prompt_type`: `QUICK`, `DETAILED`, `DEVELOPER`
- `access_tier`: `FREE`, `PRO`
- `section_type`: `navigation`, `hero`, `logo_cloud`, `features`, `bento_grid`, `product_showcase`, `services`, `testimonials`, `statistics`, `case_studies`, `portfolio`, `image_gallery`, `pricing`, `faq`, `cta`, `contact_form`, `footer`, `custom`

---

## 3. DDL & Table Definitions (All Required Entities)

### 3.1 Users & Access
- **`users`**: `id`, `email (UNIQUE)`, `password_hash (nullable for OAuth)`, `oauth_provider`, `oauth_sub`, `display_name`, `avatar_url`, `is_active`, `email_verified_at`, `created_at`, `updated_at`.
- **`roles`**: `id`, `name (UNIQUE: public_user, pro_user, curator, reviewer, admin)`, `description`.
- **`permissions`**: `id`, `role_id (FK)`, `resource`, `action` (`UNIQUE(role_id, resource, action)`).
- **`user_roles`**: `user_id (FK)`, `role_id (FK)`, `assigned_at`, `assigned_by (FK)` (`PK(user_id, role_id)`).
- **`sessions`**: `id`, `user_id (FK)`, `token_hash (UNIQUE)`, `ip_hash`, `user_agent`, `expires_at`, `revoked_at`, `created_at`.
- **`subscription_plans`**: `id`, `code (UNIQUE: free, pro, team)`, `name`, `features_json (JSONB)`, `limits_json (JSONB)`, `price_cents (nullable/configurable)`, `currency`, `billing_interval`, `is_active`.
- **`subscriptions`**: `id`, `user_id (FK)`, `plan_id (FK)`, `provider (stripe|razorpay)`, `provider_customer_id`, `provider_subscription_id (UNIQUE)`, `status`, `current_period_start`, `current_period_end`, `cancel_at_period_end`.

### 3.2 Discovery & Extraction (Phase 1 Core)
- **`inspiration_sources`**: `id`, `name`, `base_url (UNIQUE)`, `source_type (manual|rss|api|csv|crawl|community)`, `is_allowlisted`, `robots_checked_at`, `daily_limit`, `rate_limit_rpm`, `config_json (JSONB)`, `is_active`, `created_at`.
- **`source_permissions`**: `id`, `source_id (FK)`, `allow_screenshots (bool)`, `allow_recordings (bool)`, `allow_automated_crawl (bool)`, `requires_attribution (bool)`, `terms_url`, `notes`, `reviewed_by (FK)`, `reviewed_at`.
- **`discovered_websites`**:
  - `id (PK)`
  - `source_id (FK nullable)`
  - `submitted_url (TEXT)`
  - `canonical_url (TEXT UNIQUE)`
  - `domain (TEXT INDEX)`
  - `title (TEXT)`
  - `category_slug (TEXT)`
  - `industry (TEXT)`
  - `designer_attribution (TEXT)`
  - `source_reference_url (TEXT)`
  - `permission_status (ENUM)`
  - `processing_status (ENUM INDEX)`
  - `relevance_score (NUMERIC(4,3))`
  - `duplicate_of_id (FK self nullable)`
  - `discovered_at (TIMESTAMPTZ)`
  - `last_processed_at (TIMESTAMPTZ)`
- **`website_captures`** (Private/Internal research captures):
  - `id (PK)`, `website_id (FK -> discovered_websites)`, `job_id (FK -> processing_jobs)`
  - `viewport_name (desktop|laptop|tablet|mobile|full_page)`
  - `viewport_width`, `viewport_height`
  - `storage_bucket`, `storage_key` (always `internal-captures/...`), `mime_type`, `byte_size`, `sha256`
  - `dom_snapshot_key` (sanitized DOM JSON in S3), `computed_styles_summary (JSONB)`
  - `http_status`, `final_url`, `load_time_ms`, `fonts_loaded (JSONB)`
  - `captured_at`
- **`website_sections`**:
  - `id (PK)`, `website_id (FK -> discovered_websites)`, `capture_id (FK -> website_captures)`
  - `section_type (ENUM)`, `section_order (INT)`, `is_manually_adjusted (BOOL)`
  - `bounding_box (JSONB: {x, y, width, height, viewport_width})`
  - `design_properties (JSONB: colors, typography, spacing, layout, transforms)`
  - `ai_classification (TEXT)`, `classification_confidence (NUMERIC(4,3))`
  - `processing_status (ENUM)`
  - `created_at`, `updated_at`
  - `INDEX(website_id, section_order)`
- **`section_assets`**:
  - `id (PK)`, `section_id (FK)`, `asset_type (desktop_crop|mobile_crop|interaction_frame)`
  - `storage_key`, `width`, `height`, `mime_type`, `created_at`
- **`animation_captures`**:
  - `id (PK)`, `website_id (FK)`, `section_id (FK nullable)`
  - `animation_type`, `trigger_type`, `observation_mode (measured|inferred)`
  - `duration_ms (nullable)`, `delay_ms (nullable)`, `easing (nullable)`, `movement_px (nullable)`
  - `recording_key`, `keyframes_sample_keys (JSONB)`, `confidence (NUMERIC(4,3))`, `created_at`

### 3.3 AI Processing & Job Queue (Phase 1 Core)
- **`ai_models`**: `id`, `provider (openai|anthropic|google|local)`, `model_name`, `capabilities (JSONB: vision, code, json_schema)`, `input_cost_per_1m`, `output_cost_per_1m`, `is_active`.
- **`ai_configurations`**: `id`, `task_type (visual_analysis|prompt_gen|design_gen|qa_eval)`, `primary_model_id (FK)`, `fallback_model_id (FK)`, `temperature`, `max_tokens`, `prompt_template_version`, `is_active`.
- **`ai_analysis_results`**:
  - `id (PK)`, `website_id (FK)`, `section_id (FK nullable)`, `model_id (FK)`
  - `schema_version (TEXT)`
  - `observed_data (JSONB)` — strictly DOM/computed-CSS facts
  - `inferred_analysis (JSONB)` — AI visual/layout/motion/accessibility/tech recommendations
  - `raw_validated_json (JSONB)` — full validated contract
  - `confidence_score (NUMERIC(4,3))`, `validation_retries (INT)`, `is_valid (BOOL)`, `created_at`
- **`ai_usage_logs`**: `id`, `job_id (FK)`, `model_id (FK)`, `task_type`, `prompt_tokens`, `completion_tokens`, `cost_usd (NUMERIC(10,6))`, `latency_ms`, `created_at`.
- **`processing_jobs`**:
  - `id (PK)`, `website_id (FK)`, `section_id (FK nullable)`, `design_id (FK nullable)`
  - `job_type (extract|segment|analyse|generate_prompt|generate_design|build_preview|qa_test)`
  - `status (ENUM)`, `priority (INT DEFAULT 5)`, `attempts (INT DEFAULT 0)`, `max_attempts (INT DEFAULT 3)`
  - `options_json (JSONB)`, `idempotency_key (TEXT UNIQUE)`
  - `celery_task_id (TEXT)`, `error_message (TEXT)`, `started_at`, `completed_at`, `created_at`
- **`processing_job_logs`**: `id`, `job_id (FK)`, `stage`, `level (info|warn|error)`, `message`, `metadata_json (JSONB)`, `created_at`.

### 3.4 Content, Prompts & Versions
- **`designs`**:
  - `id (PK)`, `slug (TEXT UNIQUE)`, `title`, `short_description`, `design_scope (website|section|animation|component|background)`
  - `source_website_id (FK nullable)`, `source_section_id (FK nullable)`
  - `access_tier (FREE|PRO)`, `complexity (beginner|intermediate|advanced)`
  - `theme_mode (light|dark|both)`, `primary_colors (TEXT[])`, `recommended_tech (TEXT[])`
  - `embedding (vector(1536) nullable)`, `search_tsv (TSVECTOR)`
  - `status (ENUM: DRAFT|PENDING_REVIEW|APPROVED|PUBLISHED|ARCHIVED)`, `published_at`, `created_at`, `updated_at`
- **`design_versions`**: `id`, `design_id (FK)`, `version_number (INT)`, `source_tsx_bundle_key`, `dependencies_json (JSONB)`, `is_immutable (BOOL)`, `created_by (FK)`, `created_at` (`UNIQUE(design_id, version_number)`).
- **`design_assets`**: `id`, `design_id (FK)`, `version_id (FK)`, `asset_kind (thumbnail|desktop_preview|mobile_preview|animated_preview)`, `storage_key` (always `public-assets/...`), `mime_type`, `width`, `height`.
- **`design_previews`**: `id`, `design_id (FK)`, `version_id (FK)`, `preview_url`, `csp_profile`, `build_status`, `created_at`.
- **`prompts`**: `id`, `design_id (FK)`, `prompt_type (QUICK|DETAILED|DEVELOPER)`, `tool_target (universal|claude_code|cursor|lovable|bolt|v0|chatgpt_codex)`, `access_tier (FREE|PRO)`, `active_version_id (FK nullable)`.
- **`prompt_versions`** (Immutable once published):
  - `id (PK)`, `prompt_id (FK)`, `version_number (INT)`
  - `sections_json (JSONB)` — structured 17-section object
  - `rendered_markdown (TEXT)` — ready-to-copy prompt text
  - `negative_instructions (JSONB)`
  - `model_id (FK nullable)`, `edited_by (FK nullable)`, `is_published_immutable (BOOL DEFAULT FALSE)`, `created_at`
  - `UNIQUE(prompt_id, version_number)`
- **`prompt_test_results`**: `id`, `prompt_version_id (FK)`, `tool_target`, `model_id (FK)`, `build_succeeded (BOOL)`, `reproducibility_score (NUMERIC(5,2))`, `desktop_screenshot_key`, `mobile_screenshot_key`, `notes`, `tested_at`.
- **`categories`**, **`tags`**, **`design_categories`**, **`design_tags`**, **`design_attributions`**, **`design_licenses`**.

### 3.5 Quality Assurance, User Engagement & Admin
- **QA**: `quality_scores` (8 weighted criteria + `total_score`), `review_requests`, `review_results` (explicit boolean gates: `originality_cleared`, `security_cleared`, `rights_cleared`), `build_results`, `security_scan_results`.
- **User Engagement**: `saved_designs (UNIQUE(user_id, design_id))`, `collections`, `collection_items (UNIQUE(collection_id, design_id))`, `design_views`, `prompt_copy_events`, `user_feedback`, `community_submissions`.
- **Administration**: `audit_logs (actor_id, action, target_type, target_id, diff_json, ip_hash, created_at)`, `system_settings (key PK, value_json, updated_by, updated_at)`, `publishing_logs`.

---

## 4. Key Indexes & Phase 1 Migration Strategy

- **Phase 1 Migration (`0001_phase1_extractor_core.py`)**: Creates `users`, `roles`, `permissions`, `user_roles`, `sessions`, `inspiration_sources`, `source_permissions`, `discovered_websites`, `website_captures`, `website_sections`, `section_assets`, `animation_captures`, `ai_models`, `ai_configurations`, `ai_analysis_results`, `ai_usage_logs`, `processing_jobs`, `processing_job_logs`, `prompts`, `prompt_versions`, `audit_logs`, `system_settings`.
- **Phase 2–5 Migrations**: Adds `designs`, `design_versions`, `design_assets`, `design_previews`, `prompt_test_results`, `quality_scores`, `review_*`, `build_results`, `security_scan_results`, `categories`/`tags`, `subscriptions`, `saved_designs`, `collections`, `pgvector` HNSW indexes, and `GIN(search_tsv)`.
