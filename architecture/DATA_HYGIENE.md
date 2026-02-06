# Data Hygiene

## The Problem

Recruiting dashboards routinely report inflated metrics. A team might show 200 open requisitions when 60 of them have had zero candidate activity in 45 days. Time-to-fill medians get dragged up by zombie reqs that no one is actively working. Pipeline counts include candidates who were submitted months ago and never heard back.

The data hygiene system identifies and quarantines this noise so that metrics reflect actual recruiting activity. Full type definitions are in `../types/dataHygieneTypes.ts`, and the service contract is in `../interfaces/reqHealthService.ts`.

## Requisition Health Classification

Every open requisition is classified into one of four health states via the `ReqHealthStatus` enum:

```
                     Candidate activity in last 14 days?
                            /              \
                          YES               NO
                           |                 |
                        ACTIVE        Last activity 14-30 days ago?
                                          /              \
                                        YES               NO
                                         |                 |
                                      STALLED       Last activity 30+ days ago?
                                                         |
                                                       ZOMBIE
```

A separate risk check runs in parallel:

```
  Open 120+ days AND fewer than 5 active candidates?  -->  AT_RISK
```

| Status | Criteria | Impact on Metrics |
|--------|----------|------------------|
| **ACTIVE** | Candidate activity within 14 days | Included in all metrics |
| **STALLED** | 14-30 days since last candidate activity | Flagged in Data Health; optionally excluded from TTF |
| **ZOMBIE** | 30+ days since last candidate activity | Excluded from True TTF by default |
| **AT_RISK** | 120+ days open with thin pipeline (<5 candidates) | Surfaced as risk item in Command Center |

The `ReqHealthAssessment` interface captures the classification:

```typescript
interface ReqHealthAssessment {
  reqId: string;
  status: ReqHealthStatus;
  daysSinceLastActivity: number | null;
  daysOpen: number | null;           // null if opened_at is missing (data truth)
  activeCandidateCount: number;
  lastActivityDate: Date | null;
  reasons: string[];                 // Human-readable explanation
  excludedFromMetrics: boolean;
}
```

Note that `daysOpen` is `null` when the requisition's `opened_at` timestamp is missing from source data. The system does not fabricate this date. A req with `daysOpen: null` cannot be classified as AT_RISK (which requires 120+ days open), preserving the data truth policy.

## Ghost Candidate Detection

Ghost candidates are active candidates stuck in the pipeline without movement. They inflate pipeline depth and stage distribution charts.

| Status | Criteria | Meaning |
|--------|----------|---------|
| **ACTIVE** | Normal pipeline movement | No action needed |
| **STAGNANT** | 10+ days stuck in current stage | Needs recruiter follow-up |
| **ABANDONED** | 30+ days stuck in current stage | Likely fell through the cracks |

The `GhostCandidateAssessment` interface (see `../types/dataHygieneTypes.ts`) includes the candidate's current stage, days stuck, last action date, and the responsible recruiter and hiring manager names -- providing the context needed for follow-up without requiring a separate lookup.

```typescript
interface GhostCandidateAssessment {
  candidateId: string;
  candidateName: string | null;
  reqId: string;
  reqTitle: string;
  currentStage: string;
  status: GhostCandidateStatus;      // ACTIVE | STAGNANT | ABANDONED
  daysInCurrentStage: number;
  lastActionDate: Date | null;
  recruiterName: string;
  hiringManagerName: string;
}
```

Only candidates with `disposition: Active` are evaluated. Candidates who have been hired, rejected, or withdrawn are terminal and excluded.

## True Time-to-Fill

Raw median TTF includes zombie requisitions that may have been open for 200+ days with no real effort. True TTF excludes these:

```
  Raw TTF  = median(all closed reqs with a hire)
  True TTF = median(closed reqs with a hire, excluding zombies)
```

The `DataHygieneSummary` reports both values and the percentage difference:

```typescript
interface DataHygieneSummary {
  rawMedianTTF: number | null;
  trueMedianTTF: number | null;
  ttfDifferencePercent: number | null;  // How much raw TTF is inflated
  // ...
}
```

A typical result might show raw TTF of 72 days vs. true TTF of 54 days -- a 33% inflation that would misrepresent the team's actual hiring velocity.

## Hygiene Score

The Data Health tab presents a composite hygiene score from 0 to 100 in the `DataHygieneSummary.hygieneScore` field. The score incorporates:

- **Req health distribution** -- penalty for zombie and stalled reqs as a proportion of total open reqs
- **Ghost candidate rate** -- penalty for stagnant and abandoned candidates as a proportion of active pipeline
- **Data completeness** -- penalty for missing timestamps, unmapped stages, and validation errors

Higher scores indicate cleaner data. The score is designed to give TA leaders a single number to track hygiene improvement over time, not to replace the detailed breakdowns.

## Configurable Thresholds

All detection thresholds are configurable via the `DataHygieneExclusions` interface:

```typescript
interface DataHygieneExclusions {
  excludedReqIds: Set<string>;        // Manual exclusions
  excludeZombiesFromTTF: boolean;     // Default: true
  excludeStalledFromTTF: boolean;     // Default: false
  zombieThresholdDays: number;        // Default: 30
  stalledThresholdDays: number;       // Default: 14
  ghostThresholdDays: number;         // Default: 10
  atRiskDaysOpen: number;             // Default: 120
  atRiskMinCandidates: number;        // Default: 5
}
```

The `excludedReqIds` set allows manual overrides -- for example, a req that is intentionally paused during a reorg should not count as a zombie.

The service functions in `../interfaces/reqHealthService.ts` accept `settings?: DataHygieneExclusions` as an optional parameter. When omitted, the system uses internally defined defaults. When provided, the caller's thresholds override across all classification logic.

## Integration with Other Systems

Data hygiene results feed into multiple downstream consumers:

- **Command Center** -- zombie and stalled reqs surface as risk items with `failure_mode` labels; AT_RISK reqs trigger P1 attention items (see `../types/commandCenterTypes.ts`)
- **Capacity Engine** -- workload scoring uses hygiene status to discount zombie reqs, preventing them from inflating a recruiter's demand score (see `../types/capacityTypes.ts`)
- **Overview Metrics** -- `stalledReqCount` in `OverviewMetrics` drives the stalled-reqs KPI card
- **AI Copilot** -- the fact pack includes hygiene summary data, enabling the AI to flag data quality issues in its insights
- **Bottleneck Analysis** -- SLA dwell tracking (see `../types/slaTypes.ts`) excludes abandoned candidates to avoid skewing breach rates
