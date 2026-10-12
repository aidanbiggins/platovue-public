# System Overview

> **October 2026 update.** The sections below describe the February 2026 architecture. The main changes since:
> - **Live ATS data.** Greenhouse syncs on a 10-minute pg_cron schedule through Edge Functions into Postgres; CSV/Excel import remains for other ATSs. The browser loads with keyset paging and an IndexedDB delta cache.
> - **Workers.** Whole-dataset metric passes run in Web Workers (13 today); the main thread only arranges their results. `DashboardProvider` is now a composition of focused hooks (AI config, loading, metrics calculation, data lifecycle, event generation).
> - **Enrichment.** One shared set of rules (stage entry from any event, recruiter credit, sourced credit, held interviews) runs in the browser, the Workers, the MCP server and the nightly benchmark job, with parity tests between them.
> - **Server jobs.** Scheduled jobs build fact packs for the Claude connector, nightly anonymous benchmarks, and admin email notifications.
> - **Pages.** 25 pages in four groups (Command Center reports, top-level views, Plan, Settings with 17 pages) plus a help center, instead of the 12 listed below.

## Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| UI Framework | React 18 + TypeScript | Type safety across a 90+ file service layer; hooks-based architecture for memoized derived state |
| Styling | Tailwind CSS + Radix UI | Semantic design tokens (`bg-card`, `text-foreground`, `border-border`) with accessible primitives; dark mode via CSS custom properties |
| Charts | Recharts | Composable, React-native chart components for funnel visualizations, sparklines, and time series |
| Backend | Supabase (Postgres + RLS + Edge Functions) | Row-level security for org-scoped data isolation; Edge Functions as LLM proxy for BYOK AI |
| Date Handling | date-fns | Tree-shakeable, immutable date operations; avoids Moment.js bundle weight |
| State | React Context + useMemo | No Redux -- derived metrics are computed client-side from a single `DashboardState` context, memoized per filter change |

The decision to avoid a global state library (Redux, Zustand) is deliberate. All metrics are deterministically derived from parsed CSV data held in `DashboardState`. Memoized selectors in each tab component recompute only when upstream data or filters change, keeping the dependency graph shallow and auditable.

## Data Flow

```
  CSV File(s)               Supabase
      |                        |
      v                        v
 +----------+          +-----------+
 | csvParser |<--------| dbService  |  (load from persistence)
 +----------+          +-----------+
      |
      v
 +------------------+
 | DashboardState   |  (requisitions, candidates, events, users)
 +------------------+
      |                          |
      v                          v
 +----------------+     +------------------+
 | metricsEngine  |     | hmMetricsEngine  |
 | (recruiter)    |     | (hiring manager) |
 +----------------+     +------------------+
      |                          |
      v                          v
 +------------------------------------------------+
 |              V2 Tab Components                  |
 |  Command Center | Overview | Recruiter Detail   |
 |  Source Effectiveness | Quality | Bottlenecks    |
 |  Velocity Insights | HM Friction | Hiring Mgrs  |
 |  Data Health | Capacity | Diagnose              |
 +------------------------------------------------+
```

The parser accepts multiple ATS formats (iCIMS, Greenhouse, Lever, Workday) via column alias detection. Parsed entities conform to the interfaces defined in `../types/entities.ts`: `Requisition`, `Candidate`, `Event`, and `User`. The parser contract is specified in `../interfaces/csvParser.ts`.

The metrics engine (`../interfaces/metricsEngine.ts`) consumes these entities through pure functions -- each takes entities + `MetricFilters` and returns a typed result (`OutcomeMetrics`, `FunnelConversionMetrics`, `AgingMetrics`, etc.). No engine function mutates input data.

## Provider Hierarchy

```
<ThemeProvider>              -- Light/dark mode (CSS custom properties)
  <AuthProvider>             -- Supabase Auth session, JWT, org context
    <Router>                 -- V2 routes (/) and legacy routes (/v1)
      <DashboardProvider>    -- Parsed data, filters, metrics state
        <DataMaskingProvider>  -- PII pseudonymization for UI display
          <AppLayoutV2 />    -- Sidebar, tabs, copilot panel
```

Each provider has a single responsibility. `DashboardProvider` is the heaviest -- it owns CSV import state, filter state, Supabase persistence, and AI configuration. `DataMaskingProvider` wraps downstream components so that candidate names and emails can be pseudonymized in the UI without altering the underlying data.

## Key Architectural Decisions

**Client-side computation.** All metrics are computed in the browser. There is no metrics API. This eliminates server-side compute costs, keeps data local for privacy, and enables instant filter changes without network round-trips. The tradeoff is initial parse time on large datasets (mitigated by Web Workers for files over 10K rows).

**Context-based state, not Redux.** The `DashboardState` context holds parsed entities. Tab components select what they need via `useMemo`. This avoids action/reducer boilerplate for what is fundamentally a read-heavy, filter-driven UI.

**Memoized derived state.** Every metrics computation is wrapped in `useMemo` keyed on `[entities, filters]`. Tabs that display the same data (e.g., Overview and Command Center both use `OverviewMetrics`) share the same memoized result through the provider.

**Deterministic fallback for AI.** When no API key is configured, the copilot uses rule-based analysis against a precomputed Fact Pack. This ensures every tab always has actionable output, even without AI.

## Dashboard Pages

The application ships 12 dashboard views, each backed by a dedicated V2 component:

| Page | Purpose | Primary Metrics |
|------|---------|-----------------|
| **Command Center** | Leader-first briefing: top priority, KPI status, risk items, what-if scenarios | `CommandCenterFactPack` (see `../types/commandCenterTypes.ts`) |
| **Overview** | Team-wide KPIs with prior-period comparison | `OverviewMetrics`, `PriorPeriodMetrics` |
| **Recruiter Detail** | Individual recruiter deep-dive: outcomes, execution volume, funnel, aging | `RecruiterSummary` |
| **Source Effectiveness** | Source-level conversion funnels and hire rates | `SourceEffectivenessMetrics` |
| **Quality** | Late-stage fallout, offer acceptance, candidate experience | `QualityMetrics` |
| **Bottlenecks** | SLA breach detection, stage dwell times, delay attribution | `BottleneckSummary`, `StageDwellMetric` (see `../types/slaTypes.ts`) |
| **Velocity Insights** | Pipeline benchmarks vs. actuals, stage-by-stage performance | `PipelineHealthSummary`, `StagePerformance` (see `../types/pipelineTypes.ts`) |
| **HM Friction** | Hiring manager latency, time-tax analysis, peer comparison | `HiringManagerFriction`, `HMTimeComposition` |
| **Hiring Managers** | HM rollups: pending actions, stall reasons, fill date forecasts | `HMRollup`, `HMReqRollup` (see `../types/hmTypes.ts`) |
| **Data Health** | Req health, ghost candidates, hygiene score, true TTF | `DataHygieneSummary`, `ReqHealthAssessment` (see `../types/dataHygieneTypes.ts`) |
| **Capacity** | Workload scoring, recruiter load, fit matrix, rebalancing | `CapacityAnalysisResult` (see `../types/capacityTypes.ts`) |
| **Diagnose** | Diagnostic tooling for data issues and import debugging | Parse results, validation errors |

## Component Organization

V2 is the active UI system. All new development targets `components/v2/`.

Legacy V1 components are fenced in `components/_legacy/` and served only under the `/v1` route. V2 tabs may embed legacy sub-tabs via a wrapper pattern during migration, but no new legacy imports are permitted into V2 without explicit approval. A `ui:legacy-audit` script enforces this boundary at CI time.

```
src/productivity-dashboard/
  components/
    v2/                    -- Active UI (12 tab components + layout)
      AppLayoutV2.tsx      -- Shell: sidebar + content + copilot panel
      CommandCenterV2.tsx  -- Leader briefing (largest component)
      OverviewTabV2.tsx
      ...
      bottlenecks/         -- Feature subdirectories for complex tabs
      capacity/
      velocity-insights/
    _legacy/               -- Fenced V1 components (read-only)
  services/                -- 89 service files (parsers, engines, hygiene)
  types/                   -- Shared TypeScript interfaces and enums
  hooks/                   -- Custom React hooks (useDashboardContext, etc.)
```
