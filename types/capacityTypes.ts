// Capacity Fit Engine Types
// All interfaces and types for the capacity planning module

// Capacity constants (thresholds, weights, aging multipliers) redacted — see REDACTION_NOTES.md
// export const CAPACITY_CONSTANTS = { /* redacted */ };

// ===== ENUMS =====

export type ConfidenceLevel = 'HIGH' | 'MED' | 'LOW' | 'INSUFFICIENT';

export type LoadStatus = 'critical' | 'overloaded' | 'balanced' | 'available' | 'underutilized';

export type FitLabel = 'Strong Fit' | 'Good Fit' | 'Neutral' | 'Weak Fit' | 'Poor Fit';

export type CapacityDriverType =
  | 'empty_pipeline'
  | 'high_friction_hm'
  | 'aging_reqs'
  | 'niche_roles'
  | 'understaffed_function';

export type LevelBand = 'Junior' | 'Mid' | 'Senior' | 'Leadership';

// ===== SEGMENT TYPES =====

export interface SegmentKey {
  jobFamily: string;
  levelBand: LevelBand;
  locationType: string;
}

// ===== WORKLOAD SCORING =====

export interface WorkloadComponents {
  baseDifficulty: number;
  remainingWork: number;
  frictionMultiplier: number;
  agingMultiplier: number;
}

export interface ReqWithWorkload {
  reqId: string;
  reqTitle: string;
  recruiterId: string;
  workloadScore: number;
  components: WorkloadComponents;
  segment: SegmentKey;
  hasOfferOut: boolean;
  hasFinalist: boolean;
  reqAgeDays: number;
}

// ===== CAPACITY =====

export interface RecruiterCapacity {
  recruiterId: string;
  recruiterName: string;
  sustainableCapacityUnits: number;
  stableWeeksCount: number;
  usedTeamMedian: boolean;
  confidence: ConfidenceLevel;
}

export interface CapacityDriver {
  type: CapacityDriverType;
  description: string;
  impactWU: number;
  reqIds: string[];
}

export interface TeamCapacitySummary {
  teamDemand: number;
  teamCapacity: number;
  capacityGap: number;
  capacityGapPercent: number;
  confidence: ConfidenceLevel;
  topDrivers: CapacityDriver[];
  status: 'understaffed' | 'overstaffed' | 'balanced';
  totalCandidateCount: number;
  totalReqCount: number;
  teamAvgWUPerReq: number;
}

// ===== RECRUITER LOAD =====

export interface RecruiterLoadRow {
  recruiterId: string;
  recruiterName: string;
  demandWU: number;
  capacityWU: number;
  utilization: number;
  status: LoadStatus;
  topDriver: string;
  reqCount: number;
  confidence: ConfidenceLevel;
  candidateCount: number;
  avgWUPerReq: number;
}

// ===== FIT SCORING =====

export interface MetricResidual {
  metric: string;
  observed: number;
  expected: number;
  rawResidual: number;
  sampleSize: number;
  shrinkageFactor: number;
  adjustedResidual: number;
  weight: number;
  contribution: number;
}

export interface FitMatrixCell {
  recruiterId: string;
  recruiterName: string;
  segment: SegmentKey;
  segmentString: string;
  fitScore: number;
  confidence: ConfidenceLevel;
  sampleSize: number;
  metrics: {
    hires_per_wu: { value: number; residual: number; n: number };
    ttf_days: { value: number; residual: number; n: number };
    offer_accept_rate: { value: number; residual: number; n: number };
    candidate_throughput: { value: number; residual: number; n: number };
  };
}

// ===== REBALANCING =====

export interface RebalanceRecommendation {
  reqId: string;
  reqTitle: string;
  fromRecruiterId: string;
  fromRecruiterName: string;
  fromUtilization: number;
  toRecruiterId: string;
  toRecruiterName: string;
  toUtilization: number;
  rationale: string;
  fitScoreImprovement: number | null;
  demandImpact: number;
  rank: number;
}

// ===== EXPLAIN DRAWERS =====

export interface OverloadExplanation {
  recruiterId: string;
  recruiterName: string;
  currentDemand: number;
  sustainableCapacity: number;
  utilization: number;
  demandBreakdown: Array<{
    reqId: string;
    reqTitle: string;
    workloadScore: number;
    components: WorkloadComponents;
  }>;
  capacityDerivation: {
    stableWeeksCount: number;
    medianWeeklyLoad: number;
    confidenceNote: string;
  };
  recommendations: string[];
}

export interface FitExplanation {
  recruiterId: string;
  recruiterName: string;
  segment: SegmentKey;
  segmentString: string;
  fitScore: number;
  confidence: ConfidenceLevel;
  metricBreakdown: MetricResidual[];
  sampleReqs: Array<{
    reqId: string;
    reqTitle: string;
    outcome: 'hired' | 'open' | 'closed_no_hire';
    ttfDays: number | null;
  }>;
  caveat: string | null;
}

// ===== ENGINE OUTPUT =====

export interface CapacityAnalysisResult {
  blocked: boolean;
  blockReason: string | null;
  teamSummary: TeamCapacitySummary | null;
  recruiterLoads: RecruiterLoadRow[];
  fitMatrix: FitMatrixCell[];
  rebalanceRecommendations: RebalanceRecommendation[];
  reqWorkloads: ReqWithWorkload[];
  recruiterCapacities: RecruiterCapacity[];
}

// ===== BLOCKING CONDITIONS =====

export interface BlockingConditions {
  hasMinRecruiters: boolean;
  hasMinReqs: boolean;
  hasEventData: boolean;
  hasRecruiterIds: boolean;
  recruiterIdCoverage: number;
}

// Helper functions (getLoadStatus, getFitLabel, calculateConfidence, levelToLevelBand) redacted
// These encode threshold logic from CAPACITY_CONSTANTS — see REDACTION_NOTES.md

// ============================================
// ORACLE CAPACITY-AWARE TYPES (v1)
// ============================================

import { CanonicalStage, Event, Candidate, Requisition, User } from './entities';

/** Confidence reason for capacity inference */
export interface OracleCapacityConfidenceReason {
    type: 'sample_size' | 'volatility' | 'missing_data' | 'recency' | 'shrinkage';
    message: string;
    impact: 'positive' | 'neutral' | 'negative';
}

/** Stage throughput capacity */
export interface OracleStageCapacity {
    stage: CanonicalStage;
    throughput_per_week: number;
    n_weeks: number;
    n_transitions: number;
    confidence: ConfidenceLevel;
    prior_throughput?: number;
    observed_throughput?: number;
}

/** Recruiter capacity for Oracle */
export interface OracleRecruiterCapacity {
    recruiter_id: string;
    recruiter_name?: string;
    screens_per_week: OracleStageCapacity;
    hm_screens_per_week?: OracleStageCapacity;
    onsites_per_week?: OracleStageCapacity;
    offers_per_week?: OracleStageCapacity;
    overall_confidence: ConfidenceLevel;
    confidence_reasons: OracleCapacityConfidenceReason[];
    date_range: { start: Date; end: Date; weeks_analyzed: number };
}

/** Hiring Manager capacity for Oracle */
export interface OracleHMCapacity {
    hm_id: string;
    hm_name?: string;
    feedback_turnaround_hours?: {
        median: number;
        p75: number;
        n: number;
        confidence: ConfidenceLevel;
    };
    interviews_per_week?: OracleStageCapacity;
    reviews_per_week?: OracleStageCapacity;
    overall_confidence: ConfidenceLevel;
    confidence_reasons: OracleCapacityConfidenceReason[];
    date_range: { start: Date; end: Date; weeks_analyzed: number };
}

/** Cohort/global defaults used when individual data is insufficient */
export interface OracleCohortCapacityDefaults {
    screens_per_week: number;
    hm_screens_per_week: number;
    onsites_per_week: number;
    offers_per_week: number;
    hm_feedback_hours: number;
    sample_sizes: { recruiters: number; hms: number; weeks: number };
}

/** Combined capacity profile for Oracle */
export interface OracleCapacityProfile {
    recruiter: OracleRecruiterCapacity | null;
    hm: OracleHMCapacity | null;
    cohort_defaults: OracleCohortCapacityDefaults;
    overall_confidence: ConfidenceLevel;
    confidence_reasons: OracleCapacityConfidenceReason[];
    used_cohort_fallback: boolean;
}

/** Queue diagnostic for a single stage */
export interface OracleStageQueueDiagnostic {
    stage: CanonicalStage;
    stage_name: string;
    demand: number;
    service_rate: number;
    queue_delay_days: number;
    is_bottleneck: boolean;
    bottleneck_owner_type: 'recruiter' | 'hm' | 'shared' | 'none';
    confidence: ConfidenceLevel;
}

/** Result of applying capacity penalties */
export interface OracleCapacityPenaltyResult {
    adjusted_durations: Record<string, OracleAdjustedDuration>;
    stage_diagnostics: OracleStageQueueDiagnostic[];
    top_bottlenecks: OracleStageQueueDiagnostic[];
    total_queue_delay_days: number;
    confidence: ConfidenceLevel;
}

/** Adjusted duration for a stage */
export interface OracleAdjustedDuration {
    stage: CanonicalStage;
    original_median_days: number;
    queue_delay_days: number;
    adjusted_median_days: number;
    adjusted_mu?: number;
    adjusted_days?: number;
}

/** Complete capacity-aware forecast result */
export interface OracleCapacityAwareForecastResult {
    pipeline_only: {
        p10_date: Date;
        p50_date: Date;
        p90_date: Date;
        probability_by_target?: number;
        simulated_days: number[];
    };
    capacity_aware: {
        p10_date: Date;
        p50_date: Date;
        p90_date: Date;
        probability_by_target?: number;
        simulated_days: number[];
    };
    p50_delta_days: number;
    capacity_bottlenecks: OracleStageQueueDiagnostic[];
    capacity_confidence: ConfidenceLevel;
    capacity_reasons: OracleCapacityConfidenceReason[];
    capacity_constrained: boolean;
    capacity_profile: OracleCapacityProfile;
    debug: {
        iterations: number;
        seed: string;
        queue_model_version: string;
    };
}

/** Input for capacity inference */
export interface OracleInferCapacityInput {
    reqId: string;
    recruiterId: string;
    hmId: string;
    dateRange: { start: Date; end: Date };
    events: Event[];
    candidates: Candidate[];
    requisitions: Requisition[];
    users?: User[];
}

/** Pipeline by stage count */
export interface OraclePipelineByStage {
    [stage: string]: number;
}

// ============================================
// ORACLE CAPACITY-AWARE TYPES (v1.1)
// ============================================

export interface OracleGlobalDemand {
    demand_scope: 'single_req' | 'global_by_recruiter' | 'global_by_hm';
    recruiter_demand: OraclePipelineByStage;
    hm_demand: OraclePipelineByStage;
    recruiter_context: {
        recruiter_id: string | null;
        recruiter_name: string | null;
        open_req_count: number;
        total_candidates_in_flight: number;
        req_ids: string[];
    };
    hm_context: {
        hm_id: string | null;
        hm_name: string | null;
        open_req_count: number;
        total_candidates_in_flight: number;
        req_ids: string[];
    };
    selected_req_pipeline: OraclePipelineByStage;
    confidence: ConfidenceLevel;
    confidence_reasons: OracleCapacityConfidenceReason[];
}

export interface OracleGlobalDemandInput {
    selectedReqId: string;
    recruiterId: string | null;
    hmId: string | null;
    allCandidates: Candidate[];
    allRequisitions: Requisition[];
    users?: User[];
}

export interface OracleCapacityPenaltyResultV11 extends OracleCapacityPenaltyResult {
    global_demand: OracleGlobalDemand;
    recommendations: OracleCapacityRecommendation[];
}

export interface OracleCapacityRecommendation {
    type: 'increase_throughput' | 'reassign_workload' | 'reduce_demand' | 'improve_data';
    description: string;
    estimated_impact_days: number;
    details: {
        stage?: CanonicalStage;
        current_value?: number;
        target_value?: number;
        owner_type?: 'recruiter' | 'hm';
    };
}

export interface OracleCapacityAwareForecastResultV11 extends OracleCapacityAwareForecastResult {
    global_demand: OracleGlobalDemand;
    recommendations: OracleCapacityRecommendation[];
}

// Oracle capacity constants and global priors redacted — see REDACTION_NOTES.md
// export const ORACLE_CAPACITY_CONSTANTS = { /* redacted */ };
// export const ORACLE_GLOBAL_CAPACITY_PRIORS: OracleCohortCapacityDefaults = { /* redacted */ };
