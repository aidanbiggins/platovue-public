-- ============================================
-- PlatoVue Sample Schema (DDL Only)
-- ============================================
-- This file contains only CREATE TABLE and CREATE INDEX statements
-- extracted from the production migration files.
--
-- EXCLUDED: RLS policies, function bodies, triggers,
-- GRANT statements, seed data, and ALTER TABLE statements.
--
-- This schema is provided for reference and portfolio purposes.
-- It shows the multi-tenant data model used by PlatoVue.
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CORE TABLES
-- ============================================

-- Organizations (multi-tenant root)
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID,
  deleted_at TIMESTAMPTZ DEFAULT NULL
);

-- Organization memberships (many-to-many user <-> org)
CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

-- Super admins (platform-level administrators)
CREATE TABLE IF NOT EXISTS super_admins (
  user_id UUID PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization invites
CREATE TABLE IF NOT EXISTS organization_invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
  token TEXT UNIQUE NOT NULL,
  invited_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  accepted_at TIMESTAMPTZ DEFAULT NULL
);

-- Organization settings (dashboard config per org)
CREATE TABLE IF NOT EXISTS organization_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  config_version TEXT NOT NULL DEFAULT '1.0.0',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID,
  UNIQUE(organization_id)
);

-- ============================================
-- RECRUITING DATA TABLES
-- ============================================

-- Requisitions (job openings)
-- Note: requisitions table is assumed to exist from initial setup.
-- Columns added by migrations:
--   organization_id UUID REFERENCES organizations(id)
--   source TEXT

-- Candidates (applications to requisitions)
-- Note: candidates table is assumed to exist from initial setup.
-- Columns added by migrations:
--   organization_id UUID REFERENCES organizations(id)
--   source TEXT
--   current_stage_entered_at TIMESTAMPTZ

-- Events (pipeline events)
-- Note: events table is assumed to exist from initial setup.
-- Columns added by migrations:
--   organization_id UUID REFERENCES organizations(id)

-- Users (recruiting team: recruiters, HMs, coordinators)
CREATE TABLE IF NOT EXISTS public.users (
  user_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  team TEXT,
  manager_user_id TEXT,
  email TEXT,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AI KEY VAULT TABLES
-- ============================================

-- User-level AI key vault (zero-knowledge encrypted storage)
CREATE TABLE IF NOT EXISTS user_ai_vault (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('openai', 'anthropic', 'gemini', 'openai_compatible')),
  encrypted_blob JSONB,
  encrypted_key JSONB,
  api_key TEXT,
  model TEXT,
  base_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE (user_id, provider)
);

-- Organization-level AI keys (admin-managed)
CREATE TABLE IF NOT EXISTS org_ai_keys (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('openai', 'anthropic', 'gemini', 'openai_compatible')),
  api_key TEXT,
  encrypted_key JSONB,
  model TEXT,
  base_url TEXT,
  set_by UUID,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE (organization_id, provider)
);

-- ============================================
-- SNAPSHOT & EVENT STREAM TABLES
-- ============================================

-- Data snapshots (versioned imports)
CREATE TABLE IF NOT EXISTS data_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  snapshot_seq INTEGER NOT NULL,
  source_filename TEXT,
  source_hash TEXT,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  imported_by UUID,
  req_count INTEGER NOT NULL DEFAULT 0,
  candidate_count INTEGER NOT NULL DEFAULT 0,
  user_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'superseded')),
  diff_completed_at TIMESTAMPTZ,
  events_generated INTEGER DEFAULT 0,
  error_message TEXT,
  UNIQUE(organization_id, snapshot_seq),
  UNIQUE(organization_id, source_hash)
);

-- Snapshot candidates (candidate state per snapshot)
CREATE TABLE IF NOT EXISTS snapshot_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_id UUID NOT NULL REFERENCES data_snapshots(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL,
  req_id TEXT NOT NULL,
  current_stage TEXT NOT NULL,
  canonical_stage TEXT,
  disposition TEXT,
  applied_at TIMESTAMPTZ,
  current_stage_entered_at TIMESTAMPTZ,
  hired_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  withdrawn_at TIMESTAMPTZ,
  offer_extended_at TIMESTAMPTZ,
  source_row_number INTEGER,
  raw_data JSONB,
  UNIQUE(snapshot_id, candidate_id, req_id)
);

-- Snapshot requisitions (req state per snapshot)
CREATE TABLE IF NOT EXISTS snapshot_requisitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_id UUID NOT NULL REFERENCES data_snapshots(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  req_id TEXT NOT NULL,
  status TEXT,
  recruiter_id TEXT,
  hiring_manager_id TEXT,
  opened_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  source_row_number INTEGER,
  raw_data JSONB,
  UNIQUE(snapshot_id, req_id)
);

-- Snapshot events (diff-generated pipeline events)
CREATE TABLE IF NOT EXISTS snapshot_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'STAGE_CHANGE',
    'STAGE_REGRESSION',
    'DISPOSITION_CHANGE',
    'REQ_STATUS_CHANGE',
    'CANDIDATE_APPEARED',
    'CANDIDATE_DISAPPEARED',
    'REQ_APPEARED',
    'REQ_DISAPPEARED'
  )),
  candidate_id TEXT,
  req_id TEXT,
  from_value TEXT,
  to_value TEXT,
  from_canonical TEXT,
  to_canonical TEXT,
  event_at TIMESTAMPTZ NOT NULL,
  from_snapshot_id UUID REFERENCES data_snapshots(id),
  to_snapshot_id UUID NOT NULL REFERENCES data_snapshots(id),
  from_snapshot_date DATE,
  to_snapshot_date DATE NOT NULL,
  confidence TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('high', 'medium', 'low', 'inferred')),
  confidence_reasons TEXT[],
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- USER PREFERENCES & ANALYTICS
-- ============================================

-- User preferences (syncs across devices)
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  preferences JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Product analytics (lightweight, no PII)
CREATE TABLE IF NOT EXISTS product_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID,
  event_type TEXT NOT NULL,
  event_properties JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

-- Organization indexes
CREATE INDEX IF NOT EXISTS idx_organizations_slug ON organizations(slug);
CREATE INDEX IF NOT EXISTS idx_org_members_org ON organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_invites_token ON organization_invites(token);
CREATE INDEX IF NOT EXISTS idx_org_invites_email ON organization_invites(email);
CREATE INDEX IF NOT EXISTS idx_org_settings_org ON organization_settings(organization_id);

-- Recruiting data indexes
CREATE INDEX IF NOT EXISTS idx_requisitions_org ON requisitions(organization_id);
CREATE INDEX IF NOT EXISTS idx_candidates_org ON candidates(organization_id);
CREATE INDEX IF NOT EXISTS idx_candidates_source ON candidates(source);
CREATE INDEX IF NOT EXISTS idx_events_org ON events(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_org ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_organization ON public.users(organization_id);

-- AI vault indexes
CREATE INDEX IF NOT EXISTS idx_user_ai_vault_user_id ON user_ai_vault(user_id);
CREATE INDEX IF NOT EXISTS idx_org_ai_keys_org_id ON org_ai_keys(organization_id);

-- Snapshot indexes
CREATE INDEX IF NOT EXISTS idx_snapshots_org_date ON data_snapshots(organization_id, snapshot_date DESC);
CREATE INDEX IF NOT EXISTS idx_snapshots_org_seq ON data_snapshots(organization_id, snapshot_seq DESC);
CREATE INDEX IF NOT EXISTS idx_snapshots_status ON data_snapshots(status) WHERE status IN ('pending', 'processing');
CREATE INDEX IF NOT EXISTS idx_snap_cand_snapshot ON snapshot_candidates(snapshot_id);
CREATE INDEX IF NOT EXISTS idx_snap_cand_candidate ON snapshot_candidates(candidate_id, req_id);
CREATE INDEX IF NOT EXISTS idx_snap_cand_org ON snapshot_candidates(organization_id);
CREATE INDEX IF NOT EXISTS idx_snap_req_snapshot ON snapshot_requisitions(snapshot_id);
CREATE INDEX IF NOT EXISTS idx_snap_req_req ON snapshot_requisitions(req_id);
CREATE INDEX IF NOT EXISTS idx_snap_events_org ON snapshot_events(organization_id);
CREATE INDEX IF NOT EXISTS idx_snap_events_candidate ON snapshot_events(candidate_id, req_id);
CREATE INDEX IF NOT EXISTS idx_snap_events_req ON snapshot_events(req_id);
CREATE INDEX IF NOT EXISTS idx_snap_events_type ON snapshot_events(event_type);
CREATE INDEX IF NOT EXISTS idx_snap_events_time ON snapshot_events(organization_id, event_at DESC);
CREATE INDEX IF NOT EXISTS idx_snap_events_to_snap ON snapshot_events(to_snapshot_id);

-- User preferences & analytics indexes
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON public.user_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_org_created ON product_analytics(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON product_analytics(event_type, created_at DESC);
