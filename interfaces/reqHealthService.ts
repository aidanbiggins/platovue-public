// Req Health Service — Public API Contract
// Assesses requisition health and identifies ghost candidates

import type { Requisition, Candidate, Event, User } from '../types/entities';
import type { ReqHealthAssessment, GhostCandidateAssessment, DataHygieneSummary, DataHygieneExclusions } from '../types/dataHygieneTypes';

/**
 * Assess the health of a single requisition.
 * Returns ACTIVE, STALLED, ZOMBIE, or AT_RISK based on activity patterns.
 */
export declare function assessReqHealth(
  req: Requisition,
  candidates: Candidate[],
  events: Event[],
  settings?: DataHygieneExclusions,
  referenceDate?: Date
): ReqHealthAssessment;

/**
 * Assess health for all requisitions.
 * Returns one assessment per requisition.
 */
export declare function assessAllReqHealth(
  requisitions: Requisition[],
  candidates: Candidate[],
  events: Event[],
  settings?: DataHygieneExclusions,
  referenceDate?: Date
): ReqHealthAssessment[];

/**
 * Detect ghost candidates: active candidates stuck without pipeline movement.
 * Returns STAGNANT (10+ days stuck) or ABANDONED (30+ days stuck).
 */
export declare function detectGhostCandidates(
  candidates: Candidate[],
  requisitions: Requisition[],
  events: Event[],
  users: User[],
  settings?: DataHygieneExclusions,
  referenceDate?: Date
): GhostCandidateAssessment[];

/**
 * Compute overall data hygiene summary.
 * Includes req health breakdown, ghost counts, and true TTF comparison.
 */
export declare function computeDataHygieneSummary(
  requisitions: Requisition[],
  candidates: Candidate[],
  events: Event[],
  users: User[],
  settings?: DataHygieneExclusions,
  referenceDate?: Date
): DataHygieneSummary;
