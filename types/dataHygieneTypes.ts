// Data Hygiene Types - For filtering out zombie reqs and ghost candidates

import { Requisition, Candidate, Event, CandidateDisposition, RequisitionStatus } from './entities';

// ===== REQ HEALTH STATUS =====

export enum ReqHealthStatus {
  ACTIVE = 'ACTIVE',
  STALLED = 'STALLED',
  ZOMBIE = 'ZOMBIE',
  AT_RISK = 'AT_RISK'
}

export interface ReqHealthAssessment {
  reqId: string;
  status: ReqHealthStatus;
  daysSinceLastActivity: number | null;
  daysOpen: number | null;  // STRICT: null if opened_at is missing
  activeCandidateCount: number;
  lastActivityDate: Date | null;
  reasons: string[];
  excludedFromMetrics: boolean;
}

// ===== GHOST CANDIDATE STATUS =====

export enum GhostCandidateStatus {
  ACTIVE = 'ACTIVE',
  STAGNANT = 'STAGNANT',
  ABANDONED = 'ABANDONED'
}

export interface GhostCandidateAssessment {
  candidateId: string;
  candidateName: string | null;
  reqId: string;
  reqTitle: string;
  currentStage: string;
  status: GhostCandidateStatus;
  daysInCurrentStage: number;
  lastActionDate: Date | null;
  recruiterName: string;
  hiringManagerName: string;
}

// ===== DATA HYGIENE SUMMARY =====

export interface DataHygieneSummary {
  activeReqCount: number;
  stalledReqCount: number;
  zombieReqCount: number;
  atRiskReqCount: number;
  stagnantCandidateCount: number;
  abandonedCandidateCount: number;
  rawMedianTTF: number | null;
  trueMedianTTF: number | null;
  ttfDifferencePercent: number | null;
  hygieneScore: number;  // 0-100
}

// ===== EXCLUSION SETTINGS =====

export interface DataHygieneExclusions {
  excludedReqIds: Set<string>;
  excludeZombiesFromTTF: boolean;
  excludeStalledFromTTF: boolean;
  zombieThresholdDays: number;
  stalledThresholdDays: number;
  ghostThresholdDays: number;
  atRiskDaysOpen: number;
  atRiskMinCandidates: number;
}

// Default threshold values redacted — see REDACTION_NOTES.md
// export const DEFAULT_HYGIENE_SETTINGS: DataHygieneExclusions = { /* redacted */ };
