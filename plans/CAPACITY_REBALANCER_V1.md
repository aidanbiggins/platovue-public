# CAPACITY_REBALANCER_V1

## Overview

A manager-grade tool that answers three critical capacity planning questions:
1. **Who is overloaded vs has slack?** -- Recruiter utilization analysis
2. **Which req moves reduce delay the most?** -- Intelligent reassignment suggestions
3. **What is the predicted improvement?** -- Capacity-aware impact estimation

**Design Principles:**
- Uses global workload (not per-req) for accurate demand assessment
- Leverages existing capacity infrastructure: `inferCapacity()`, `computeGlobalDemand()`, `applyCapacityPenaltyV11()`
- Explainable and hedged with confidence badges
- Privacy-first: anonymized by default
- Fails closed with clear "unlock more" CTAs when data is insufficient

---

## 1. Formal Problem Definition

### 1.1 Inputs

| Input | Source | Required | Notes |
|-------|--------|----------|-------|
| Open requisitions | `Requisition[]` | Yes | Must have `req_id`; `recruiter_id` optional but critical |
| Candidates | `Candidate[]` | Yes | With `current_stage`, `disposition`, `req_id` |
| Capacity profile per recruiter | `inferCapacity()` | Computed | Throughput per week by stage |
| Global demand per recruiter | `computeGlobalDemand()` | Computed | Candidates in flight by stage |
| Users | `User[]` | Optional | For name lookups |
| Date range | `{ start: Date, end: Date }` | Yes | For capacity inference window |

### 1.2 Outputs

| Output | Type | Description |
|--------|------|-------------|
| Recruiter Utilization Table | `RecruiterUtilizationRow[]` | Per-recruiter demand, capacity, utilization %, status |
| Slack/Overload Classification | `LoadStatus` | GREEN/AMBER/RED with confidence and reasons |
| Suggested Reassignments | `ReassignmentSuggestion[]` | Move req X from A to B, with predicted improvement |
| Predicted Improvement | `ImpactEstimate` | Queue delay reduction, utilization delta |
| Action Plan | `ActionItem[]` | Deduped actions to execute moves |

---

## 2. Utilization Model

### 2.1 Stage-Level Utilization

For each recruiter `r` and stage `s`:

```
demand_rs = count(active candidates where req.recruiter_id === r AND current_stage === s)
capacity_rs = inferred throughput per week for stage s (or cohort default)
utilization_rs = demand_rs / max(capacity_rs, 0.1)  // epsilon to avoid divide by zero
```

### 2.2 Overall Utilization

Weighted average across capacity-limited stages:

| Stage | Weight |
|-------|--------|
| SCREEN | 0.35 |
| HM_SCREEN | 0.25 |
| ONSITE | 0.25 |
| OFFER | 0.15 |

### 2.3 Load Status Classification

| Status | Utilization Range | Color |
|--------|------------------|-------|
| critical | > 120% | Red |
| overloaded | 110-120% | Amber |
| balanced | 90-110% | Green |
| available | 70-90% | Blue |
| underutilized | < 70% | Gray |

### 2.4 Confidence Rules

- **INSUFFICIENT**: No recruiter_id present
- **HIGH**: 15+ transitions observed
- **MED**: 5-14 transitions observed
- **LOW**: < 5 transitions or using cohort fallbacks

---

## 3. Rebalancing Algorithm

### 3.1 Design Principles

1. **Req-level proxy**: Moving a req moves all its pipeline demand
2. **Simple and defensible**: Single-move greedy optimization, not complex combinatorial
3. **Constraint-aware**: Respect MAX_DEST_UTILIZATION_AFTER_MOVE, MIN_SOURCE_RELIEF
4. **Cohort matching**: Prefer target recruiters with similar job_family/level/location experience

### 3.2 Move Generation

For each overloaded recruiter, generate possible moves by:
1. Get all reqs owned by the overloaded recruiter
2. For each req with active candidates, pair with each available recruiter
3. Score each possible move

### 3.3 Move Scoring

```
score = netDelayReduction - TRANSFER_COST_DAYS
```

Where:
- `netDelayReduction = sourceDelayReduction - targetDelayIncrease`
- `TRANSFER_COST_DAYS = 2` (penalty for context-switch overhead)
- Moves that would overload the target get score = -1000

### 3.4 Ranking and Selection

1. Compute utilization for all recruiters
2. Identify overloaded and available recruiters
3. Generate all move options
4. Score each move
5. Sort by score descending, take top N
6. Convert to suggestions with explainability

---

## 4. UI Plan

### 4.1 Navigation

- **Location**: Plan tab -> Capacity Rebalancer (new sub-tab)
- **Route**: `/plan/capacity-rebalancer`

### 4.2 Page Sections

#### Overview Summary
Total demand, total capacity, overall utilization, team status.

#### Recruiter Utilization Table
Per-recruiter table with columns: Recruiter (anonymized), Reqs, Demand, Capacity, Utilization %, Status, Confidence.

Interactions: Click row to open workload drawer, sortable, filterable by status.

#### Suggested Moves
Ranked move cards showing: req title, from/to recruiter, rationale, before/after comparison, confidence badge, hedge message.

#### Drilldowns
- **Recruiter Workload Drawer**: Stage breakdown, open reqs list
- **Move Detail Drawer**: Pipeline details, per-stage impact analysis, net system improvement

---

## 5. Action Queue Integration

When "Apply Plan" is clicked, create `REASSIGN_REQ` and `NOTIFY_HM` action items with deterministic deduplication based on `hash(action_type, req_id, from_recruiter_id, to_recruiter_id)`.

---

## 6. Privacy

- **Default**: Anonymized recruiter names ("Recruiter 1", "Recruiter 2")
- **Admin override**: Real names visible to org admins
- **No candidate PII**: Only candidate counts shown, never names

---

## 7. Degraded Mode & Fallbacks

- **< 50% recruiter_id coverage**: Show partial results with "improve data coverage" CTA
- **LOW confidence**: Show utilization table with prominent hedging
- **No overloaded recruiters**: Show "Capacity Balanced" message

---

## 8. Test Plan

### Unit Tests
- Stage-level utilization calculation
- Overall utilization weighted average
- Load status boundary classification
- Confidence propagation
- Move scoring (positive improvement, constraint violation)
- Empty results when balanced

### UI Tests
- Overview summary render
- Utilization table with correct row count
- Suggested moves when imbalance exists
- "No moves needed" when balanced
- Degraded mode banner
- Anonymized recruiter names
- Apply Plan creates action items
- Deduplication on repeat Apply

---

## 9. Non-Goals (v1)

1. **Automatic reassignment** -- Apply Plan creates actions but does NOT change ATS data
2. **HM reassignment** -- v1 only reassigns recruiters, not hiring managers
3. **Multi-move optimization** -- v1 is greedy single-move; no complex combinatorial solver
4. **Skill/fit matching** -- v1 uses utilization only; no FitMatrix integration
5. **Real-time updates** -- Page refreshes on navigation; no WebSocket push
6. **Mobile-optimized layout** -- Desktop-first; mobile is readable but not optimized

---

## 10. Success Criteria Checklist

- [ ] Utilization model implemented with explicit formulas matching spec
- [ ] Load status classification uses correct thresholds (120/110/90/70)
- [ ] Move scoring picks slack recruiter over overloaded
- [ ] Global demand recomputation when req moved (not per-req only)
- [ ] Confidence propagated correctly with hedge messages
- [ ] UI matches wireframes with all sections
- [ ] Privacy anonymizes by default
- [ ] Degraded mode works with partial data and shows unlock CTAs
- [ ] Apply Plan creates deduped ActionItems
- [ ] Actions appear in Unified Action Queue
- [ ] Unit tests pass
- [ ] UI tests pass
