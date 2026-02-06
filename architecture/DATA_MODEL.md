# Data Model

## Entity Relationships

The data model centers on four entities that map directly to ATS (Applicant Tracking System) exports. Full type definitions live in `../types/entities.ts`.

```
 +--------------+       1:many       +--------------+       1:many       +--------+
 | Requisition  |--------------------| Candidate    |--------------------| Event  |
 +--------------+                    +--------------+                    +--------+
 | req_id (PK)  |                    | candidate_id |                    | event_id    |
 | req_title    |                    | req_id (FK)  |                    | candidate_id|
 | function     |                    | source       |                    | req_id      |
 | level        |                    | applied_at   |                    | event_type  |
 | opened_at    |                    | disposition  |                    | from_stage  |
 | status       |                    | hired_at     |                    | to_stage    |
 | hm_id (FK)   |                    | current_stage|                    | event_at    |
 | recruiter_id |                    | stage_timestamps (optional)      | actor_id    |
 +--------------+                    +--------------+                    +--------+
       |                                                                      |
       | 1:1                                                                  | many:1
       v                                                                      v
 +--------+                                                             +--------+
 | User   |                                                             | User   |
 +--------+                                                             +--------+
 | user_id|  (Hiring Manager or Recruiter)                              | (actor)|
 | name   |
 | role   |
 +--------+
```

**Requisition** represents an open or closed job. Each req belongs to one hiring manager and one recruiter. Requisitions carry metadata used for complexity scoring: `function`, `level`, `location_type`, `location_region`, `headcount_type`, and `priority` (P0-P3).

**Candidate** represents one person applied or sourced to one requisition. The `source` field (Referral, Inbound, Sourced, Agency, Internal) drives source effectiveness analysis. The `disposition` enum (`Active`, `Rejected`, `Withdrawn`, `Hired`) tracks terminal state. Optional `StageTimestamps` provide granular interview dates when the ATS exports them (e.g., iCIMS column mapping).

**Event** represents a timestamped action: stage transitions, interviews, feedback, offers, and outreach. Events power execution volume metrics, funnel conversion, and SLA dwell-time tracking. The `EventType` enum defines 15 distinct event types (see `../types/entities.ts`).

**User** represents recruiters, hiring managers, sourcers, TA ops, and admins. Users are joined to requisitions (as owner/HM) and events (as actor).

## Canonical Stage Pipeline

Raw ATS data contains hundreds of stage name variations ("Phone Screen", "Recruiter Phone Interview", "Initial Screen", "RS - Phone", etc.). The stage normalization service maps these to 10 canonical stages via pattern matching against 200+ known aliases.

```
  Active Pipeline Stages                   Terminal States
  ========================                 ===============

  LEAD --> APPLIED --> SCREEN --> HM_SCREEN --> ONSITE --> FINAL --> OFFER --> HIRED
                         |           |           |          |         |
                         +-----+-----+-----+----+-----+----+----+----+
                               |                       |         |
                               v                       v         v
                           REJECTED                REJECTED   WITHDREW
                          (company)               (company)  (candidate)
```

The canonical stages defined in `../types/entities.ts` as `CanonicalStage`:

| Stage | Meaning |
|-------|---------|
| `LEAD` | Identified but not yet applied |
| `APPLIED` | Application submitted |
| `SCREEN` | Recruiter/phone screen |
| `HM_SCREEN` | Hiring manager screen |
| `ONSITE` | Onsite or panel interview |
| `FINAL` | Final round |
| `OFFER` | Offer extended |
| `HIRED` | Offer accepted, hire complete |
| `REJECTED` | Terminal: company rejected candidate |
| `WITHDREW` | Terminal: candidate exited process |

Terminal states (`HIRED`, `REJECTED`, `WITHDREW`) end the candidate's journey on that requisition. A candidate can only reach one terminal state per requisition.

## Recruiting Terminology

The system enforces correct recruiting terminology throughout code, types, and UI:

| Actor | Action | Correct Term | Enum Value |
|-------|--------|-------------|------------|
| **Company** (recruiter or HM) | Says no to candidate | **Reject** | `CandidateDisposition.Rejected` |
| **Candidate** | Exits process before offer | **Withdraw** | `CandidateDisposition.Withdrawn` |
| **Candidate** | Says no to an offer | **Decline** | `EventType.OFFER_DECLINED` |

"Decline" is never used for company actions. "Reject" is never used for candidate actions. This distinction is critical for accurate late-stage fallout analysis in the Quality tab, where `offerToDecline` (candidate declined offer) and `offerToWithdraw` (candidate withdrew at offer stage) are tracked separately.

## Stage Normalization

The normalization service handles the gap between raw ATS exports and canonical stages:

1. **Pattern matching** -- regex-based mapping of 200+ raw stage names to canonical stages (e.g., "Phone Screen", "RS Phone", "Recruiter Screen" all map to `SCREEN`)
2. **Fuzzy fallback** -- Levenshtein distance matching for unrecognized stage names
3. **Disposition-aware** -- if the raw stage indicates rejection/withdrawal but the normalization pattern would return a pipeline stage, the disposition takes precedence
4. **Audit trail** -- unmapped stages are logged for manual review and threshold tuning

## Snapshot Diff Event Stream

Many ATS systems do not export event-level data. Instead, they export periodic snapshots of candidate state. The system detects stage transitions by comparing consecutive CSV imports:

```
  Import T1:  Candidate A at SCREEN
  Import T2:  Candidate A at ONSITE
  ---------------------------------
  Inferred Event:  STAGE_CHANGE from SCREEN to ONSITE at T2
```

This snapshot-diff approach produces the `Event` stream that powers funnel conversion, SLA tracking, and velocity insights. The `is_observed` field on `StageDwellMetric` (see `../types/slaTypes.ts`) distinguishes events derived from snapshots vs. events provided directly by the ATS.

## Data Truth Policy

The system enforces a strict data truth policy. This is not optional -- it is embedded in the parser contract (`../interfaces/csvParser.ts`) and propagated through every metrics computation.

**No fabricated timestamps.** If a date column is missing or empty in the CSV, the parsed value is `null`. The system never substitutes today's date, epoch zero, or any sentinel value. Every nullable date field in `../types/entities.ts` is typed as `Date | null` with a `// STRICT` comment.

**Null propagation.** If an input timestamp is `null`, all derived metrics that depend on it become `null`. For example, if `opened_at` is null, `daysOpen` is null, and the requisition cannot be classified as a zombie (which requires 30+ days open). The UI displays "N/A" or "--" for null metrics, never zero.

**Terminal timestamp sourcing.** Terminal timestamps are set only from explicit source columns:

| Field | Source Column(s) |
|-------|-----------------|
| `hired_at` | "Hire/Rehire Date" |
| `rejected_at` | "Rejection Date", "Date Rejected" |
| `withdrawn_at` | "Withdrawn Date", "Withdrawal Date" |

If a terminal disposition exists (e.g., `Rejected`) but no corresponding timestamp column is present in the CSV, the timestamp stays `null`. The system logs `MISSING_TERMINAL_TIMESTAMP` and downgrades confidence on any metric that would have used that timestamp.

**Invalid sequence detection.** The parser flags records where timestamps violate causal ordering (e.g., offer date before applied date). These records are excluded from metrics and surfaced in the Data Health tab.
