// Pipeline Benchmark Types for Ideal vs Actual Performance Tracking

import { CanonicalStage } from './entities';

// ===== BENCHMARK CONFIGURATION =====

export interface StageBenchmark {
  stage: CanonicalStage;
  targetDays: number;      // SLA target for time in stage
  maxDays: number;         // Red flag threshold
  targetPassRate: number;  // Expected conversion % (0-1)
  minPassRate: number;     // Red flag threshold (0-1)
}

export interface PipelineBenchmarkConfig {
  stages: StageBenchmark[];
  targetTotalTTF: number;  // Total target time-to-fill in days
  lastUpdated: Date | null;
  source: 'manual' | 'historical' | 'default';
}

// Default benchmark values redacted — see REDACTION_NOTES.md
// export const DEFAULT_PIPELINE_BENCHMARKS: PipelineBenchmarkConfig = { /* redacted */ };

// ===== PERFORMANCE STATUS =====

export type PerformanceStatus = 'ahead' | 'on-track' | 'behind' | 'critical';

// Performance status calculation function redacted — see REDACTION_NOTES.md
// export function getPerformanceStatus(...): PerformanceStatus { /* redacted */ }

// ===== STAGE PERFORMANCE =====

export interface StagePerformance {
  stage: CanonicalStage;
  stageName: string;

  // Duration metrics
  targetDays: number;
  maxDays: number;
  actualMedianDays: number;
  actualP25Days: number;
  actualP75Days: number;
  durationVariance: number;
  durationStatus: PerformanceStatus;
  durationSampleSize: number;

  // Pass rate metrics
  targetPassRate: number;
  minPassRate: number;
  actualPassRate: number;
  passRateVariance: number;
  passRateStatus: PerformanceStatus;
  passRateSampleSize: number;

  // Volume metrics
  candidatesEntered: number;
  candidatesPassed: number;
  candidatesRejected: number;
  candidatesWithdrawn: number;

  // Root cause insights
  insights: PipelineInsight[];
  primaryBlocker: string | null;
}

// ===== PIPELINE INSIGHTS =====

export type InsightSeverity = 'info' | 'warning' | 'critical';
export type InsightCategory = 'hm-latency' | 'recruiter-latency' | 'volume' | 'rejection-rate' | 'bottleneck' | 'positive';

export interface PipelineInsight {
  category: InsightCategory;
  severity: InsightSeverity;
  message: string;
  dataPoint: string;
  recommendation: string;
  affectedEntities?: Array<{ id: string; name: string; value: number }>;
}

// ===== OVERALL PIPELINE HEALTH =====

export interface PipelineHealthSummary {
  overallStatus: PerformanceStatus;
  healthScore: number;  // 0-100
  targetTTF: number;
  actualMedianTTF: number;
  ttfVariance: number;
  ttfStatus: PerformanceStatus;
  stagePerformance: StagePerformance[];
  stagesAhead: number;
  stagesOnTrack: number;
  stagesBehind: number;
  stagesCritical: number;
  topInsights: PipelineInsight[];
  periodStart: Date;
  periodEnd: Date;
  sampleSize: number;
}

// ===== RECRUITER GOALS =====

export interface RecruiterGoal {
  recruiterId: string;
  periodStart: Date;
  periodEnd: Date;
  hiresTarget: number;
  weightedHiresTarget: number;
  offersTarget: number;
  screensTarget: number;
  submittalsTarget: number;
  ttfTargetDays: number | null;
  passRateTarget: number | null;
}

export interface RecruiterGoalProgress {
  recruiterId: string;
  recruiterName: string;
  goal: RecruiterGoal;
  actualHires: number;
  actualWeightedHires: number;
  actualOffers: number;
  actualScreens: number;
  actualSubmittals: number;
  actualMedianTTF: number | null;
  actualPassRate: number | null;
  hiresProgress: number;
  weightedHiresProgress: number;
  offersProgress: number;
  screensProgress: number;
  submittalsProgress: number;
  overallProgress: number;
  status: 'exceeding' | 'on-track' | 'behind' | 'at-risk';
  daysRemaining: number;
  projectedHires: number;
}

// ===== FUNCTION/LEVEL BENCHMARKS =====

export interface CohortBenchmarkOverride {
  cohortKey: string;
  function?: string;
  level?: string;
  benchmarks: Partial<PipelineBenchmarkConfig>;
}

// ===== HISTORICAL BENCHMARK GENERATION =====

export interface HistoricalBenchmarkResult {
  benchmarks: PipelineBenchmarkConfig;
  confidence: 'high' | 'medium' | 'low';
  sampleSize: number;
  dataRange: { start: Date; end: Date };
  notes: string[];
}
