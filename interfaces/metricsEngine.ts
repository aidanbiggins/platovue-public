// Metrics Engine — Public API Contract
// Computes recruiter-level and overview metrics from parsed ATS data

import type { Candidate, Requisition, Event } from '../types/entities';
import type { MetricFilters, OutcomeMetrics, ExecutionVolumeMetrics, FunnelConversionMetrics, AgingMetrics, OverviewMetrics, WeightedMetrics, TimeAttribution, RecruiterSummary, WeeklyTrend, SourceEffectivenessMetrics, QualityMetrics } from '../types/metrics';

/** Compute outcome metrics (hires, offers, acceptance rate, TTF) for filtered candidates */
export declare function calculateOutcomeMetrics(
  candidates: Candidate[],
  requisitions: Requisition[],
  filter: MetricFilters
): OutcomeMetrics;

/** Compute execution volume metrics (outreach, screens, submittals) for a recruiter */
export declare function calculateExecutionVolumeMetrics(
  events: Event[],
  requisitions: Requisition[],
  recruiterId: string,
  filter: MetricFilters
): ExecutionVolumeMetrics;

/** Compute stage-by-stage funnel conversion rates */
export declare function calculateFunnelConversionMetrics(
  candidates: Candidate[],
  events: Event[],
  filter: MetricFilters
): FunnelConversionMetrics;

/** Compute open req aging distribution and stalled req detection */
export declare function calculateAgingMetrics(
  requisitions: Requisition[],
  candidates: Candidate[],
  events: Event[],
  filter: MetricFilters
): AgingMetrics;

/** Compute time attribution: who controls each segment of hiring cycle time */
export declare function calculateTimeAttribution(
  candidates: Candidate[],
  events: Event[],
  requisitions: Requisition[],
  filter: MetricFilters
): TimeAttribution;

/** Compute full overview: aggregates all metric types across the team */
export declare function calculateOverviewMetrics(
  requisitions: Requisition[],
  candidates: Candidate[],
  events: Event[],
  users: Array<{ user_id: string; name: string; role: string }>,
  filter: MetricFilters
): OverviewMetrics;

/** Compute weekly trend data for sparklines and time series charts */
export declare function calculateWeeklyTrends(
  requisitions: Requisition[],
  candidates: Candidate[],
  events: Event[],
  filter: MetricFilters
): WeeklyTrend[];

/** Compute source-level conversion and quality analysis */
export declare function calculateSourceEffectiveness(
  candidates: Candidate[],
  requisitions: Requisition[],
  filter: MetricFilters
): SourceEffectivenessMetrics;

/** Compute quality guardrails: late-stage fallout, acceptance rates, candidate experience */
export declare function calculateQualityMetrics(
  candidates: Candidate[],
  events: Event[],
  requisitions: Requisition[],
  filter: MetricFilters
): QualityMetrics;
