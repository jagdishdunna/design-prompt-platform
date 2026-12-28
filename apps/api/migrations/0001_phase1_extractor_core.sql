-- Phase 1 Core PostgreSQL Schema Migration
-- Matches /docs/DATABASE_SCHEMA.md

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

CREATE TYPE processing_status AS ENUM (
  'DISCOVERED', 'PENDING_PERMISSION_REVIEW', 'QUEUED', 'CAPTURING', 'CAPTURED',
  'SEGMENTING', 'ANALYSING', 'GENERATING_PROMPT', 'GENERATING_DESIGN',
  'BUILDING_PREVIEW', 'TESTING', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED',
  'REJECTED', 'FAILED', 'ARCHIVED'
);

CREATE TYPE permission_status AS ENUM (
  'UNKNOWN', 'APPROVED_SOURCE', 'EXPLICIT_PERMISSION',
  'ORIGINAL_SYNTHESIS_ONLY', 'RESTRICTED', 'TAKEDOWN'
);

CREATE TYPE section_type AS ENUM (
  'navigation', 'hero', 'logo_cloud', 'features', 'bento_grid',
  'product_showcase', 'services', 'testimonials', 'statistics',
  'case_studies', 'portfolio', 'image_gallery', 'pricing', 'faq',
  'cta', 'contact_form', 'footer', 'custom'
);

CREATE TYPE prompt_type AS ENUM ('QUICK', 'DETAILED', 'DEVELOPER');

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  oauth_provider TEXT,
  oauth_sub TEXT,
  display_name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT
);

CREATE TABLE IF NOT EXISTS inspiration_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  base_url TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL,
  is_allowlisted BOOLEAN NOT NULL DEFAULT FALSE,
  daily_limit INT NOT NULL DEFAULT 10,
  rate_limit_rpm INT NOT NULL DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS source_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES inspiration_sources(id) ON DELETE CASCADE,
  allow_screenshots BOOLEAN NOT NULL DEFAULT FALSE,
  allow_recordings BOOLEAN NOT NULL DEFAULT FALSE,
  allow_automated_crawl BOOLEAN NOT NULL DEFAULT FALSE,
  requires_attribution BOOLEAN NOT NULL DEFAULT TRUE,
  terms_url TEXT,
  notes TEXT,
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS discovered_websites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID REFERENCES inspiration_sources(id) ON DELETE SET NULL,
  submitted_url TEXT NOT NULL,
  canonical_url TEXT NOT NULL UNIQUE,
  domain TEXT NOT NULL,
  title TEXT,
  category_slug TEXT,
  industry TEXT,
  designer_attribution TEXT,
  source_reference_url TEXT,
  permission_status permission_status NOT NULL DEFAULT 'UNKNOWN',
  processing_status processing_status NOT NULL DEFAULT 'DISCOVERED',
  relevance_score NUMERIC(4,3),
  duplicate_of_id UUID REFERENCES discovered_websites(id),
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_processed_at TIMESTAMPTZ
);

CREATE INDEX idx_websites_status ON discovered_websites(processing_status);
CREATE INDEX idx_websites_domain ON discovered_websites(domain);

CREATE TABLE IF NOT EXISTS processing_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
  job_type TEXT NOT NULL,
  status processing_status NOT NULL DEFAULT 'QUEUED',
  priority INT NOT NULL DEFAULT 5,
  attempts INT NOT NULL DEFAULT 0,
  max_attempts INT NOT NULL DEFAULT 3,
  options_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key TEXT UNIQUE,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS processing_job_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES processing_jobs(id) ON DELETE CASCADE,
  stage TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS website_captures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES processing_jobs(id) ON DELETE CASCADE,
  viewport_name TEXT NOT NULL,
  viewport_width INT NOT NULL,
  viewport_height INT NOT NULL,
  storage_bucket TEXT NOT NULL DEFAULT 'internal-captures',
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size BIGINT NOT NULL,
  sha256 TEXT NOT NULL,
  dom_snapshot_key TEXT,
  computed_styles_summary JSONB,
  http_status INT,
  final_url TEXT,
  load_time_ms INT,
  fonts_loaded JSONB,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS website_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
  capture_id UUID REFERENCES website_captures(id) ON DELETE SET NULL,
  section_type section_type NOT NULL DEFAULT 'custom',
  section_order INT NOT NULL,
  is_manually_adjusted BOOLEAN NOT NULL DEFAULT FALSE,
  bounding_box JSONB NOT NULL,
  design_properties JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_classification TEXT,
  classification_confidence NUMERIC(4,3),
  processing_status processing_status NOT NULL DEFAULT 'SEGMENTING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sections_website_order ON website_sections(website_id, section_order);

CREATE TABLE IF NOT EXISTS section_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES website_sections(id) ON DELETE CASCADE,
  asset_type TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  width INT NOT NULL,
  height INT NOT NULL,
  mime_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  model_name TEXT NOT NULL,
  capabilities JSONB NOT NULL DEFAULT '{}'::jsonb,
  input_cost_per_1m NUMERIC(10,4) NOT NULL DEFAULT 0,
  output_cost_per_1m NUMERIC(10,4) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ai_analysis_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES discovered_websites(id) ON DELETE CASCADE,
  section_id UUID REFERENCES website_sections(id) ON DELETE CASCADE,
  model_id UUID REFERENCES ai_models(id),
  schema_version TEXT NOT NULL DEFAULT '1.0.0',
  observed_data JSONB NOT NULL,
  inferred_analysis JSONB NOT NULL,
  raw_validated_json JSONB NOT NULL,
  confidence_score NUMERIC(4,3) NOT NULL,
  validation_retries INT NOT NULL DEFAULT 0,
  is_valid BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES processing_jobs(id) ON DELETE SET NULL,
  model_id UUID REFERENCES ai_models(id),
  task_type TEXT NOT NULL,
  prompt_tokens INT NOT NULL DEFAULT 0,
  completion_tokens INT NOT NULL DEFAULT 0,
  cost_usd NUMERIC(10,6) NOT NULL DEFAULT 0,
  latency_ms INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID REFERENCES discovered_websites(id) ON DELETE CASCADE,
  section_id UUID REFERENCES website_sections(id) ON DELETE SET NULL,
  prompt_type prompt_type NOT NULL,
  tool_target TEXT NOT NULL DEFAULT 'universal',
  access_tier TEXT NOT NULL DEFAULT 'FREE',
  active_version_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prompt_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_id UUID NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  sections_json JSONB NOT NULL,
  rendered_markdown TEXT NOT NULL,
  negative_instructions JSONB NOT NULL,
  model_id UUID REFERENCES ai_models(id),
  edited_by TEXT,
  is_published_immutable BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(prompt_id, version_number)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  diff_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
