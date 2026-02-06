// SLA Attribution V1 - Type definitions for SLA tracking and bottleneck analysis

export type SlaOwnerType = 'HM' | 'RECRUITER' | 'OPS' | 'UNKNOWN';

export type AttributionConfidence = 'high' | 'medium' | 'low';

/**
 * SLA Policy - Defines time limits per stage
 * Stored in organization config (org_settings.sla_policies) in V2
 */
export interface SlaPolicy {
  /** Canonical stage key (e.g., 'HM_SCREEN', 'OFFER') */
  stage_key: string;
  /** Maximum hours allowed in this stage before breach */
  sla_hours: number;
  /** Default owner responsible for this stage */
  owner_type: SlaOwnerType;
  /** Whether this SLA is actively tracked */
  enabled: boolean;
  /** Human-readable stage name for display */
  display_name: string;
}

// Default SLA policies redacted — see REDACTION_NOTES.md
// export const DEFAULT_SLA_POLICIES: SlaPolicy[] = [ /* redacted */ ];
// export const STAGE_OWNER_MAP: Record<string, SlaOwnerType> = { /* redacted */ };

/**
 * Measured dwell time for a candidate in a specific stage
 * Computed from snapshot diff events
 */
export interface StageDwellMetric {
  req_id: string;
  candidate_id: string;
  candidate_name: string | null;
  stage_key: string;
  entered_at: Date;
  exited_at: Date | null;
  dwell_hours: number;
  breached: boolean;
  breach_hours: number;
  sla_policy: SlaPolicy | null;

  // Attribution
  attribution_owner_type: SlaOwnerType;
  attribution_owner_id: string | null;
  attribution_owner_name: string | null;
  attribution_confidence: AttributionConfidence;
  attribution_reasons: string[];

  // Provenance
  enter_event_id: string | null;
  exit_event_id: string | null;
  is_observed: boolean;

  // Regression tracking
  is_reentry: boolean;
  visit_number: number;
  has_regression: boolean;
}

/**
 * Aggregated bottleneck statistics for a stage
 */
export interface StageBottleneck {
  stage_key: string;
  display_name: string;
  median_dwell_hours: number;
  p90_dwell_hours: number;
  candidate_count: number;
  breach_count: number;
  breach_rate: number;
  total_breach_hours: number;
  owner_type: SlaOwnerType;
  bottleneck_score: number;
}

/**
 * Owner-level breach aggregation
 */
export interface OwnerBreachSummary {
  owner_type: SlaOwnerType;
  owner_id: string;
  owner_name: string;
  breach_count: number;
  total_breach_hours: number;
  avg_breach_hours: number;
  breach_stages: string[];
  req_ids: string[];
}

/**
 * Requisition-level breach summary
 */
export interface ReqBreachSummary {
  req_id: string;
  req_title: string;
  recruiter_id: string | null;
  recruiter_name: string | null;
  hiring_manager_id: string | null;
  hiring_manager_name: string | null;
  breach_count: number;
  total_breach_hours: number;
  worst_stage: string;
  worst_breach_hours: number;
  days_open: number;
  candidate_count: number;
}

/**
 * Coverage statistics for gating
 */
export interface SnapshotCoverage {
  snapshot_count: number;
  event_count: number;
  oldest_snapshot: Date | null;
  newest_snapshot: Date | null;
  day_span: number;
  avg_gap_days: number;
  coverage_percent: number;
  is_sufficient: boolean;
  insufficiency_reasons: string[];
}

/**
 * Complete bottleneck summary
 */
export interface BottleneckSummary {
  top_stages: StageBottleneck[];
  top_reqs: ReqBreachSummary[];
  top_owners: OwnerBreachSummary[];
  breach_counts: Record<string, number>;
  breach_by_owner_type: Record<SlaOwnerType, number>;
  coverage: SnapshotCoverage;
  date_range: { start: Date; end: Date };
  total_candidates_analyzed: number;
  total_dwell_records: number;
  computed_at: Date;
}

/**
 * Attribution result from delay attribution
 */
export interface AttributionResult {
  owner_type: SlaOwnerType;
  owner_id: string | null;
  owner_name: string | null;
  confidence: AttributionConfidence;
  reasons: string[];
}

/**
 * Internal type for building dwell periods
 */
export interface StageDwellPeriod {
  stage_key: string;
  entered_at: Date;
  exited_at: Date | null;
  enter_event_id: string | null;
  exit_event_id: string | null;
}

/**
 * Dwell period with regression tracking
 */
export interface DwellPeriodWithRegressions extends StageDwellPeriod {
  is_reentry: boolean;
  visit_number: number;
  has_regression: boolean;
  regression_count: number;
}

// SLA thresholds redacted — see REDACTION_NOTES.md
// export const SLA_THRESHOLDS = { /* redacted */ };

/**
 * Terminal stages that don't need dwell tracking
 */
export const TERMINAL_STAGES = ['HIRED', 'REJECTED', 'WITHDRAWN'] as const;
export type TerminalStage = typeof TERMINAL_STAGES[number];

export function isTerminalStage(stage: string): stage is TerminalStage {
  return TERMINAL_STAGES.includes(stage as TerminalStage);
}
