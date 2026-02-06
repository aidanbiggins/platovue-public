// HM-focused types for the Productivity Dashboard
// These types support the Hiring Manager analytics features

import { Requisition, Candidate, Event, User } from './entities';

// ===== HM DECISION BUCKETS =====

/**
 * Decision buckets represent stages from the HM's perspective.
 * These are used for funnel visualization and action tracking.
 */
export enum HMDecisionBucket {
    HM_REVIEW = 'HM_REVIEW',
    HM_INTERVIEW_DECISION = 'HM_INTERVIEW_DECISION',
    HM_FEEDBACK = 'HM_FEEDBACK',
    HM_FINAL_DECISION = 'HM_FINAL_DECISION',
    OFFER_DECISION = 'OFFER_DECISION',
    DONE = 'DONE',
    OTHER = 'OTHER'
}

// ===== STALL REASON CODES =====

export enum StallReasonCode {
    AWAITING_HM_FEEDBACK = 'AWAITING_HM_FEEDBACK',
    AWAITING_HM_REVIEW = 'AWAITING_HM_REVIEW',
    PIPELINE_THIN = 'PIPELINE_THIN',
    NO_ACTIVITY = 'NO_ACTIVITY',
    OFFER_STALL = 'OFFER_STALL',
    LATE_STAGE_EMPTY = 'LATE_STAGE_EMPTY',
    PROCESS_STALL_UNKNOWN = 'PROCESS_STALL_UNKNOWN',
    NONE = 'NONE'
}

export interface StallReason {
    code: StallReasonCode;
    explanation: string;
    evidence: string;
    priority: number;
}

// ===== PENDING ACTIONS =====

export enum HMActionType {
    FEEDBACK_DUE = 'FEEDBACK_DUE',
    REVIEW_DUE = 'REVIEW_DUE',
    DECISION_DUE = 'DECISION_DUE'
}

export interface HMPendingAction {
    actionType: HMActionType;
    hmUserId: string;
    hmName: string;
    reqId: string;
    reqTitle: string;
    candidateId: string;
    candidateName: string;
    triggerDate: Date | null;  // STRICT: null if date is missing from source data
    daysWaiting: number;
    daysOverdue: number;
    suggestedAction: string;
}

// ===== FILL DATE FORECAST =====

export interface FillDateForecast {
    reqId: string;
    reqTitle: string;
    hmUserId: string;
    currentBucket: HMDecisionBucket;
    activeCandidates: number;
    earliestDate: Date | null;
    likelyDate: Date | null;
    lateDate: Date | null;
    sampleSize: number;
    cohortDescription: string;
    isFallback: boolean;
}

// ===== LATENCY METRICS =====

export interface LatencyStats {
    median: number | null;
    p75: number | null;
    p90: number | null;
    max: number | null;
    sampleSize: number;
    openItems: number;
}

export interface HMLatencyMetrics {
    hmUserId: string;
    hmName: string;
    feedbackLatency: LatencyStats;
    reviewLatency: LatencyStats;
    finalDecisionLatency: LatencyStats;
    medianDaysSinceMovement: number | null;
}

// ===== PEER COMPARISON =====

export interface PeerComparisonMetric {
    metricName: string;
    hmValue: number | null;
    cohortMedian: number | null;
    cohortP75: number | null;
    percentileRank: number | null;
    isHigherBetter: boolean;
    insufficientData: boolean;
}

export interface PeerComparison {
    hmUserId: string;
    hmName: string;
    cohortDescription: string;
    cohortSize: number;
    metrics: PeerComparisonMetric[];
}

// ===== HM REQ ROLLUP =====

export interface HMReqRollup {
    reqId: string;
    reqTitle: string;
    hmUserId: string;
    hmName: string;
    function: string;
    level: string;
    location: string;
    recruiterId: string;
    recruiterName: string;
    reqAgeDays: number;
    lastMovementDate: Date | null;
    daysSinceLastMovement: number | null;
    pipelineDepth: number;
    candidatesByBucket: Record<HMDecisionBucket, number>;
    riskFlags: RiskFlag[];
    primaryStallReason: StallReason;
    forecast: FillDateForecast | null;
}

export interface RiskFlag {
    code: string;
    label: string;
    severity: 'warning' | 'danger' | 'info';
}

// ===== HM ROLLUP (AGGREGATE) =====

export interface HMRollup {
    hmUserId: string;
    hmName: string;
    team: string;
    managerUserId: string | null;
    totalOpenReqs: number;
    totalClosedReqs: number;
    reqsWithRiskFlags: number;
    totalActiveCandidates: number;
    candidatesByBucket: Record<HMDecisionBucket, number>;
    pendingActionsCount: number;
    feedbackDueCount: number;
    reviewDueCount: number;
    decisionDueCount: number;
    latencyMetrics: HMLatencyMetrics;
    peerComparison: PeerComparison | null;
    functionMix: Record<string, number>;
    levelMix: Record<string, number>;
}

// ===== FACT TABLES =====

export interface ReqFact extends Requisition {
    isOpen: boolean;
    reqAgeDays: number;
    hmName: string;
    recruiterName: string;
}

export interface CandidateFact extends Candidate {
    reqTitle: string;
    hmUserId: string;
    hmName: string;
    recruiterId: string;
    recruiterName: string;
    canonicalStage: string | null;
    decisionBucket: HMDecisionBucket;
    currentStageEnteredAt: Date | null;
    stageAgeDays: number;
    isActive: boolean;
}

export interface EventFact extends Event {
    reqTitle: string;
    candidateName: string;
    actorName: string;
    hmUserId: string;
    fromBucket: HMDecisionBucket | null;
    toBucket: HMDecisionBucket | null;
}

export interface HMFactTables {
    reqFacts: ReqFact[];
    candidateFacts: CandidateFact[];
    eventFacts: EventFact[];
    asOfDate: Date;
}

// ===== FILTER STATE =====

export interface HMFilterState {
    selectedHmUserId: string | null;
    functions: string[];
    levels: string[];
    locations: string[];
    recruiterId: string | null;
    dateWindowDays: number;
}

// ===== CONFIG TYPES =====

export interface HMRulesConfig {
    noMovementDays: number;
    feedbackDueDays: number;
    hmReviewDueDays: number;
    decisionDueDays: number;
    lowPipelineThreshold: number;
    lateStageEmptyDays: number;
    offerStallDays: number;
    cohortKeys: ('function' | 'level' | 'location')[];
    minSampleSize: number;
    minCohortSize: number;
}

export interface StageBucketMapping {
    stage: string;
    bucket: HMDecisionBucket;
    isTerminal: boolean;
}
