# Command Center V1

**Status**: Planning
**Created**: 2026-01-22
**Author**: Claude Code
**Supersedes**: Control Tower (current default landing)

---

## Executive Summary

The Command Center replaces the Control Tower as the default landing page. It answers six leader questions in under 60 seconds. Every card ends in a decision or an action. Detailed analytics remain available as appendix evidence via Explain/Diagnose links.

**Primary user**: Head of Talent / Recruiting Leader.

**Hard rules**:
- Leader-first by default.
- No new metrics unless tied to a leader question.
- All cards must end in either a decision or an action.
- Detailed reports live behind Explain or Appendix links.
- Capability gating applies to every card.

---

## 1. The Six Leader Questions

| # | Question | Section ID | Card Type |
|---|----------|-----------|-----------|
| 1 | What needs attention right now? | `cc_attention` | Action queue + traffic lights |
| 2 | Are we on track? | `cc_on_track` | Traffic light + delta summary |
| 3 | What's at risk? | `cc_risk` | Ranked risk list |
| 4 | What changed since last week? | `cc_changes` | Delta bullets |
| 5 | What happens if we change something? | `cc_whatif` | Scenario summary cards |
| 6 | Pipeline or capacity -- what do we need more of? | `cc_bottleneck` | Constraint diagnosis |

---

## 2. Section Specifications

---

### 2.1 -- What needs attention right now? (`cc_attention`)

**Purpose**: Surface the highest-priority actions that require a leader's decision or delegation today.

#### Required inputs
| Source | Fact keys | Capabilities |
|--------|-----------|--------------|
| Action queue | `actions.top_p0`, `actions.top_p1` | `cap_requisitions`, `cap_candidates` |
| Health KPIs | `control_tower.kpis` | `cap_timestamps`, `cap_hires` |
| SLA breaches | SLA breach actions (`SLA_BREACH_*`) | `cap_snapshot_dwell` |

#### Output format
```
ATTENTION NOW

3 blocking actions    7 at-risk items

1. [P0] Feedback overdue: Req #1234 (3 days)
   -> Decide: Escalate to HM or reassign

2. [P0] SLA breach: Screen stage (Req #5678)
   -> Action: Review with recruiter

3. [P1] Offer pending 5 days (Req #9012)
   -> Action: Follow up or withdraw

[View all 10 actions]
```

- **Top section**: Traffic light summary (P0 count = red, P1 count = amber)
- **List**: Top 3 actions, each with one-line decision/action prompt
- **Footer**: Link to full action queue (Diagnose > Overview)

#### Confidence handling
| Level | Behavior |
|-------|----------|
| HIGH | Full list with counts |
| MED | Show actions, add note: "Some actions based on partial data" |
| LOW | Show available actions, banner: "Import more data for complete picture" |
| BLOCKED | See Section 4 (blocked behavior) |

#### Action hooks
- Each item creates/links to an `ActionItem` in the unified queue
- "Decide" items open ActionDetailDrawer with recommended_steps
- "View all" navigates to unified action queue view

#### Explain/Evidence links
- Each action links to its `evidence.explain_kpi` (ExplainDrawer)
- P0 actions link to relevant req detail or HM scorecard

---

### 2.2 -- Are we on track? (`cc_on_track`)

**Purpose**: Answer whether the team is meeting its hiring goals and velocity benchmarks.

#### Required inputs
| Source | Fact keys | Capabilities |
|--------|-----------|--------------|
| Forecast | `forecast.expected_hires`, `forecast.pipeline_gap`, `forecast.confidence` | `cap_hires`, `cap_stage_events` |
| KPIs | `control_tower.kpis` (Median TTF, Accept Rate) | `cap_timestamps`, `cap_offers` |
| Velocity | `velocity.avg_days_to_hire`, `velocity.bottleneck_stage` | `cap_stage_velocity` |

#### Output format
```
ON TRACK?

Median TTF     34 days   (target: <45)     GREEN
Accept Rate    76%       (target: >80%)    AMBER
Expected Hires 12        (goal: 14)        GREEN
Pipeline Gap   -4 offers (need 6 more)     RED

Verdict: AT RISK -- pipeline insufficient
         for Q1 hiring goals

[Explain TTF]  [Explain Gap]
```

- **Traffic lights**: 3-5 KPIs with green/amber/red against targets
- **Verdict**: One-line synthesis: ON TRACK / AT RISK / OFF TRACK
- **Links**: Explain drawers for each KPI

#### Confidence handling
| Level | Behavior |
|-------|----------|
| HIGH | Show all KPIs with verdict |
| MED | Show available KPIs, verdict includes "(based on limited hire data)" |
| LOW | Show only KPIs that can be computed, no verdict |
| BLOCKED | See Section 4 |

#### Action hooks
- If verdict is AT RISK or OFF TRACK, generate `PIPELINE_HEALTH_CHECK` action (P1)
- If Accept Rate is red, generate `REVIEW_DECLINED_OFFERS` action (P1)

#### Explain/Evidence links
- Each KPI links to its explain provider (MedianTTFProvider, OfferAcceptRateProvider)
- Pipeline Gap links to ForecastingTab role health view
- Verdict links to OracleConfidenceWidget explanation

---

### 2.3 -- What's at risk? (`cc_risk`)

**Purpose**: Surface the top requisitions most likely to miss their targets, ranked by severity.

#### Required inputs
| Source | Fact keys | Capabilities |
|--------|-----------|--------------|
| Pre-mortem | `risks.top_risks`, `risks.by_failure_mode` | `cap_requisitions`, `cap_stage_events` |
| Req health | ReqHealthAssessment (zombie, stalled, at_risk) | `cap_timestamps` |
| Role health | RoleHealthMetrics (pace vs benchmark) | `cap_hires`, `cap_opened_dates` |

#### Output format
```
AT RISK

5 reqs at risk  |  2 zombie  |  1 pipeline gap

1. [RED] Senior Engineer -- 45 days, 0 onsites
   Risk: Pipeline gap (2 screens, 0 beyond)
   -> Action: Source 5+ candidates

2. [RED] Product Manager -- 67 days, stalled
   Risk: No activity 18 days
   -> Decide: Revive or close

3. [AMBER] Data Analyst -- 32 days, HM slow
   Risk: HM feedback overdue 5 days
   -> Action: Escalate to HM

[View all risks]  [Pre-mortem analysis]
```

- **Summary bar**: Count by failure mode (stalled, zombie, pipeline gap, HM delay)
- **Ranked list**: Top 3-5 risks, each with failure mode label and action
- **Links**: Full risk view, pre-mortem analysis

---

### 2.4 -- What changed since last week? (`cc_changes`)

**Purpose**: Highlight the most material week-over-week movements in pipeline, velocity, and outcomes.

#### Output format
```
SINCE LAST WEEK

UP   3 new hires closed (total: 12 this quarter)
UP   2 new offers extended
DOWN Accept rate dropped 85% -> 76% (1 decline)
UP   4 reqs moved from stalled -> active
DOWN 2 new zombie reqs (no activity 30+ days)
--   Pipeline depth unchanged (47 active cands)

[View full changelog]
```

- **Delta bullets**: Up/down/flat arrows with plain-language descriptions
- **Prioritized**: Material changes first (hires, offers, declines), housekeeping last
- **Link**: Full changelog or snapshot diff view

---

### 2.5 -- What happens if we change something? (`cc_whatif`)

**Purpose**: Let the leader quickly preview the impact of common what-if scenarios without navigating to the full scenario library.

#### Output format
```
WHAT IF...

A recruiter leaves?          | We freeze hiring for 4 weeks?
Impact: +12 day avg TTF      | Impact: -6 offers
across 8 affected reqs       | pipeline dries up in 3 weeks
[Explore]                    | [Explore]

[Open Scenario Library]
```

- **Summary cards**: 2-3 pre-computed scenario previews (most relevant based on current state)
- **Each card**: Scenario name, one-line impact summary, "Explore" link
- **Link**: Full scenario library (Plan > Scenarios)

**Scenario selection logic** (show most relevant 2-3):
1. Always show "Recruiter Leaves" if overloaded recruiters exist
2. Show "Hiring Freeze" if pipeline gap > 0
3. Show "Spin Up Team" if open reqs > recruiter capacity

---

### 2.6 -- Pipeline or capacity -- what do we need more of? (`cc_bottleneck`)

**Purpose**: Diagnose whether the binding constraint is insufficient pipeline (source harder) or insufficient capacity (hire/reassign recruiters).

#### Output format
```
BINDING CONSTRAINT

Diagnosis: CAPACITY-BOUND

Evidence:
- 3 of 8 recruiters overloaded (>100% util)
- Pipeline is healthy: 4.2 cands/req avg
- Bottleneck stage: HM Screen (avg 8 days)

Recommendation:
Rebalance 4 reqs from overloaded recruiters
before sourcing more candidates.

[View capacity plan]  [Rebalance reqs]
```

**Diagnosis logic**:
- `PIPELINE-BOUND`: pipeline_gap > 0 AND avg utilization < 80% -> need more candidates
- `CAPACITY-BOUND`: overloaded_count > 0 AND pipeline healthy -> need more/better distributed capacity
- `BOTH`: pipeline_gap > 0 AND overloaded_count > 0 -> constrained on both fronts
- `HEALTHY`: no gap AND no overload -> on track

---

## 3. Data Sources & Computation

### 3.1 Fact Pack Integration

The Command Center renders from a `CommandCenterFactPack` computed once on data load and on filter changes. This is a subset/view of the existing `AskFactPack`.

```typescript
interface CommandCenterFactPack {
  // Section 1: Attention
  attention: {
    p0_count: number;
    p1_count: number;
    top_actions: ActionItem[];  // max 3, from actions.top_p0 + actions.top_p1
  };

  // Section 2: On Track
  on_track: {
    kpis: Array<{
      id: string;
      label: string;
      value: number | null;
      target: number;
      status: 'green' | 'amber' | 'red';
      unit: string;
    }>;
    verdict: 'ON_TRACK' | 'AT_RISK' | 'OFF_TRACK';
    verdict_reason: string;
  };

  // Section 3: Risk
  risk: {
    total_at_risk: number;
    by_failure_mode: Record<string, number>;
    top_risks: Array<{
      req_id: string;
      req_title: string;
      days_open: number;
      failure_mode: string;
      severity: 'critical' | 'high' | 'medium';
      action_label: string;
      action_type: ActionType;
    }>;
  };

  // Section 4: Changes
  changes: {
    available: boolean;  // false if no prior snapshot
    deltas: Array<{
      direction: 'up' | 'down' | 'flat';
      label: string;
      magnitude: string;  // e.g., "3 new hires" or "85% -> 76%"
      material: boolean;  // true = show first
    }>;
  };

  // Section 5: What-If
  whatif: {
    available: boolean;
    scenario_previews: Array<{
      scenario_id: ScenarioId;
      title: string;
      impact_summary: string;
      relevance_reason: string;
    }>;
  };

  // Section 6: Bottleneck
  bottleneck: {
    diagnosis: 'PIPELINE_BOUND' | 'CAPACITY_BOUND' | 'BOTH' | 'HEALTHY';
    evidence: string[];
    recommendation: string;
    primary_action: {
      label: string;
      navigation_target: string;  // route to navigate to
    };
  };

  // Meta
  meta: {
    computed_at: Date;
    confidence: 'HIGH' | 'MED' | 'LOW';
    blocked_sections: string[];  // section IDs that couldn't compute
  };
}
```

### 3.2 Computation Pipeline

```
DashboardState (on data load / filter change)
  -> metricsEngine.ts (KPIs, health indicators)
  -> actionQueueService.ts (P0/P1 actions)
  -> preMortemService.ts (risks)
  -> forecastingService.ts (expected hires, gap)
  -> capacityRebalancerService.ts (utilization)
  -> snapshotDiffService (weekly deltas)
  -> scenarioEngine.ts (pre-computed previews)
  -> CommandCenterFactPack (assembled, passed to sections)
```

No new metric engines. All data comes from existing services.

---

## 4. Blocked & Limited Behavior

### 4.1 Section-Level Gating

Each section has a minimum capability set. When not met, the section renders a blocked state.

| Section | Minimum Capabilities | Limited When | Blocked When |
|---------|---------------------|--------------|--------------|
| `cc_attention` | `cap_requisitions` | Missing `cap_stage_events` (no SLA actions) | No data imported |
| `cc_on_track` | `cap_requisitions`, `cap_timestamps` | Missing `cap_hires` (no TTF/verdict) | No timestamps |
| `cc_risk` | `cap_requisitions` | Missing `cap_stage_events` (no pipeline gap detection) | No reqs |
| `cc_changes` | `cap_snapshots` | Only 2 snapshots (limited comparison) | < 2 snapshots |
| `cc_whatif` | `cap_recruiter_assignment`, `cap_stage_events` | Missing `cap_capacity_history` (no utilization impact) | No recruiter data |
| `cc_bottleneck` | `cap_recruiter_assignment` | Missing `cap_capacity_history` OR `cap_funnel_stages` | No recruiter assignment |

### 4.2 Blocked State Template

All blocked sections use the same structural template with an icon, blocked title, what's needed description, and an unlock CTA button.

### 4.3 Copy Templates (per section)

| Section | Blocked Title | What's Needed | CTA |
|---------|--------------|---------------|-----|
| `cc_attention` | "No data to surface actions" | "Import a CSV with requisition and candidate data to see what needs your attention." | "Import Data" |
| `cc_on_track` | "Can't assess progress" | "Needs application dates and hire outcomes. Map the 'Applied Date' and 'Hire Date' columns." | "Map Columns" |
| `cc_risk` | "No requisitions to assess" | "Import requisition data to see which roles are at risk." | "Import Data" |
| `cc_changes` | "Need a prior snapshot" | "Import a second data snapshot to see week-over-week changes. PlatoVue compares your latest import against the previous one." | "Import Snapshot" |
| `cc_whatif` | "Can't model scenarios" | "Needs recruiter assignment data. Map the 'Recruiter' column to see what-if analysis." | "Map Columns" |
| `cc_bottleneck` | "Can't diagnose constraints" | "Needs recruiter assignment data to distinguish pipeline vs capacity bottlenecks." | "Map Columns" |

---

## 5. Information Architecture & Navigation

### 5.1 Updated Bucket Mapping

#### Command Center (Default Landing)
- **Route**: `/` or `/command-center`
- **Contains**: Six leader question sections
- **No submenu** (single view)

#### Diagnose (Appendix + Explain)
- **Route**: `/diagnose/*`
- **Purpose**: Drill-down evidence for leader questions
- **Submenu**:
  - Overview (`/diagnose/overview`) -- KPI detail + action queue
  - Recruiter Performance (`/diagnose/recruiter/:id?`)
  - HM Latency (`/diagnose/hm-friction`)
  - HM Scorecard (`/diagnose/hiring-managers`)
  - Quality Guardrails (`/diagnose/quality`)
  - Source Effectiveness (`/diagnose/sources`)
  - Pipeline Velocity (`/diagnose/velocity`)
  - Bottleneck Analysis (`/diagnose/bottlenecks`) -- SLA dwell times

#### Plan (Scenarios, Oracle, Rebalancer)
- **Route**: `/plan/*`
- **Purpose**: Forward-looking decisions and resource allocation
- **Submenu**:
  - Hiring Forecast (`/plan/forecast`) -- Oracle, role health, pre-mortem
  - Scenarios (`/plan/scenarios`) -- What-if library
  - Capacity Rebalancer (`/plan/rebalancer`) -- Load optimization

#### Settings (Data Health, Repairs, Config)
- **Route**: `/settings/*`
- **Purpose**: Data management, system configuration

---

## 6. Export: Weekly TA Brief

The "Weekly TA Brief" mirrors the Command Center structure exactly. It renders to Markdown, PDF, and Clipboard formats.

- Located in Command Center header (top-right)
- Opens a preview modal with format selection
- Uses the same `CommandCenterFactPack` that powers the live view
- Blocked sections show "[Section blocked -- import X to unlock]" in the brief
- No AI generation required -- purely template-based from computed data

---

## 7. Test Plan

- **30 gating tests**: 6 sections x 5 states (enabled, limited, blocked, correct copy, dismissible banner)
- **10 demo integration tests**: All sections enabled with demo data
- **9 partial data tests**: Mixed enabled/blocked states
- **5 placeholder safety tests**: No zero/null placeholders when data is missing
- **5 export tests**: Markdown, blocked messages, numeric consistency
- **7 navigation tests**: Route correctness, explain links, action links

---

## 8. Implementation Sequence

### Phase 1: Core Infrastructure
1. Define `CommandCenterFactPack` type
2. Create service to assemble fact pack from existing services
3. Create React hook wrapping service + capability gates
4. Define section-level capability gates

### Phase 2: Section Components
5. Layout shell component
6. Six section components (Attention, OnTrack, Risk, Changes, WhatIf, Bottleneck)
7. Feature gate wrappers with blocked/limited states

### Phase 3: Navigation
8. Update routing: `/` -> CommandCenterView
9. Update nav structure
10. Move sub-tabs into correct buckets

### Phase 4: Export
11. Template-based markdown generation
12. Export modal with format selection
13. "Generate Exec Brief" button

### Phase 5: Testing
14. Section-level gating tests
15. Demo integration tests
16. Partial data tests
17. Export tests
18. Navigation tests

---

## 9. Non-Goals (Explicit Exclusions)

- **No new metrics**: Every number shown already exists in a service
- **No AI generation**: Brief is template-based, not LLM-generated
- **No real-time updates**: Refresh on import or filter change only
- **No user customization**: Section order and content are fixed for V1
- **No multi-tenant views**: Single org context per session
- **No historical Command Center**: No "show me last week's Command Center"
- **No alert/notification system**: Actions surface in-app only
