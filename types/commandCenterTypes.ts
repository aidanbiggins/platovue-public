// Command Center Types
// Types for the leader-first Command Center view

// ============================================
// CONFIDENCE & ACCOUNTABILITY
// ============================================

export type ConfidenceLevel = 'HIGH' | 'MED' | 'LOW' | 'INSUFFICIENT';
export type CapabilityStatus = 'ready' | 'limited' | 'blocked';
export type ConfidenceType = 'data' | 'risk' | 'forecast';

export interface Accountability {
  owner: string;   // Role: "Recruiter", "HM", "TA Ops", "Exec"
  due: string;     // Relative: "24h", "48h", "This week", "Today"
}

// ============================================
// SECTION STATUSES
// ============================================

export type SectionId =
  | 'cc_attention'
  | 'cc_on_track'
  | 'cc_risk'
  | 'cc_changes'
  | 'cc_whatif'
  | 'cc_bottleneck';

export interface SectionGateResult {
  sectionId: SectionId;
  status: CapabilityStatus;
  confidence: ConfidenceLevel;
  blockedReason?: string;
  limitedReason?: string;
  repairCTA?: {
    label: string;
    action: 'import' | 'map_columns' | 'import_snapshot';
  };
}

// ============================================
// SECTION 1: ATTENTION
// ============================================

export interface AttentionItem {
  action_id: string;
  priority: 'P0' | 'P1' | 'P2';
  title: string;
  owner_name: string;
  owner_type: 'RECRUITER' | 'HIRING_MANAGER' | 'TA_OPS';
  due_in_days: number;
  recommended_action: string;
  confidence: ConfidenceLevel;
  req_id?: string;
  explain_kpi?: string;
}

export interface AttentionSection {
  p0_count: number;
  p1_count: number;
  items: AttentionItem[];  // max 5
}

// ============================================
// SECTION 2: ON TRACK
// ============================================

export type KPIStatus = 'green' | 'amber' | 'red';
export type Verdict = 'ON_TRACK' | 'AT_RISK' | 'OFF_TRACK';

export interface KPIRow {
  id: string;
  label: string;
  value: number | null;
  target: number;
  status: KPIStatus;
  unit: string;
  explain_provider?: string;
  n?: number;
  numerator?: number;
  denominator?: number;
}

export interface OnTrackSection {
  kpis: KPIRow[];
  verdict: Verdict | null;
  verdict_reason: string;
}

// ============================================
// SECTION 3: RISK
// ============================================

export type ActionType = 'nudge_hm' | 'escalate' | 'reassign' | 'close_req' | 'source_more' | 'review_pipeline';

export interface RiskItem {
  req_id: string;
  req_title: string;
  days_open: number;
  failure_mode: string;
  failure_mode_label: string;
  severity: 'critical' | 'high' | 'medium';
  why: string;
  so_what: string;
  next_move: string;
  action_type: ActionType;
  accountability?: Accountability;
}

export interface RiskSection {
  total_at_risk: number;
  by_failure_mode: Record<string, number>;
  items: RiskItem[];  // max 5
}

// ============================================
// SECTION 4: CHANGES
// ============================================

export type DeltaDirection = 'up' | 'down' | 'flat';

export interface DeltaItem {
  direction: DeltaDirection;
  label: string;
  magnitude: string;
  material: boolean;
  action_type?: ActionType;
}

export interface ChangesSection {
  available: boolean;
  deltas: DeltaItem[];  // max 5
}

// ============================================
// SECTION 5: WHAT-IF
// ============================================

export type ScenarioId = 'recruiter_leaves' | 'hiring_freeze' | 'spin_up_team';

export interface ScenarioDelta {
  label: string;
  direction: 'up' | 'down' | 'neutral';
  sentiment: 'good' | 'bad' | 'neutral';
}

export interface ScenarioPreview {
  scenario_id: ScenarioId;
  title: string;
  impact_summary: string;
  relevance_reason: string;
  decision_ask: string;
  deltas?: ScenarioDelta[];
}

export interface WhatIfSection {
  available: boolean;
  scenario_previews: ScenarioPreview[];  // max 2
}

// ============================================
// SECTION 6: BOTTLENECK
// ============================================

export type BottleneckDiagnosis = 'PIPELINE_BOUND' | 'CAPACITY_BOUND' | 'BOTH' | 'HEALTHY';

export interface BottleneckSection {
  diagnosis: BottleneckDiagnosis;
  evidence: string[];
  recommendation: string;
  primary_action: {
    label: string;
    navigation_target: string;
  };
  accountability?: Accountability;
}

// ============================================
// PRIORITY ARBITRATION
// ============================================

export type PriorityCategory =
  | 'BLOCKING_ATTENTION'
  | 'OFF_TRACK'
  | 'CRITICAL_RISK'
  | 'AT_RISK_ATTENTION'
  | 'CAPACITY_BOUND'
  | 'NONE';

export type PrioritySeverity = 'critical' | 'high' | 'info';

export interface TopPriority {
  category: PriorityCategory;
  severity: PrioritySeverity;
  headline: string;
  cta_label: string;
  cta_target: string;
  source_section: SectionId;
  accountability?: Accountability;
}

export interface ChangesSummary {
  sentence: string;
  material_count: number;
}

// ============================================
// COMBINED FACT PACK
// ============================================

export interface CommandCenterFactPack {
  attention: AttentionSection;
  on_track: OnTrackSection;
  risk: RiskSection;
  changes: ChangesSection;
  whatif: WhatIfSection;
  bottleneck: BottleneckSection;
  meta: {
    computed_at: Date;
    confidence: ConfidenceLevel;
    blocked_sections: SectionId[];
  };
}

// Section blocked copy redacted — see REDACTION_NOTES.md
// export const SECTION_BLOCKED_COPY: Record<SectionId, SectionBlockedCopy> = { /* redacted */ };

export interface SectionBlockedCopy {
  title: string;
  whats_needed: string;
  cta_label: string;
  cta_action: 'import' | 'map_columns' | 'import_snapshot';
}
