# Executive Report: Command Center Brief

**Status**: Planning
**Created**: 2026-02-02
**Author**: Claude Code
**Related**: COMMAND_CENTER_V1.md, ASK_PLATOVUE_V1.md

---

## Executive Summary

PlatoVue will generate a one-page Executive Report (Command Center Brief) that answers a TA leader's top questions in under 30 seconds of reading. The report is:

1. **Deterministic** -- All numbers come from pre-computed Fact Packs, never fabricated
2. **Trust-gated** -- Content appears only when data coverage is sufficient
3. **Exportable** -- PDF, Markdown, and Clipboard with consistent formatting
4. **AI-enhanced (optional)** -- BYOK AI can refine language but never compute numbers

**Core principle**: The report never lies. If data is missing, the section says so -- it never shows zeros or placeholders.

---

## 1. Inventory of Existing Infrastructure

### 1.1 Data Sources Already Built

| Service | What It Provides |
|---------|------------------|
| `commandCenterService.ts` | `CommandCenterFactPack` with 6 sections + meta |
| `askFactPackService.ts` | `AskFactPack` with anonymization, KPIs, risks, actions |
| `coverageMetricsService.ts` | `CoverageMetrics` -- field coverage, sample sizes, flags |
| `scenarioNarrationService.ts` | AI narration with citation validation |
| `capabilityRegistry.ts` | Capability gating based on data coverage |
| `metricsEngine.ts` | Core metrics (TTF, accept rate, etc.) |
| `preMortemService.ts` | Risk scoring and failure mode detection |
| `actionQueueService.ts` | Unified action queue (P0/P1/P2) |

### 1.2 Fact Pack Structures

The report extends `CommandCenterFactPack` (attention, on_track, risk, changes, whatif, bottleneck, meta) with export-specific metadata.

---

## 2. One-Page Report Structure

### 2.1 Layout

Six sections in a 2x3 grid:

| Left Column | Right Column |
|-------------|--------------|
| 1. Attention Now | 2. Are We On Track? |
| 3. What's At Risk | 4. What Changed This Week |
| 5. What If... | 6. Binding Constraint |

### 2.2 Section Content Specification

| Section | Key Content | Max Items | Trust Requirement |
|---------|-------------|-----------|-------------------|
| 1. Attention | P0/P1 counts + top 3 actions | 3 | >= 1 action available |
| 2. On Track | 4 KPIs + verdict | 4 KPIs | >= 2 computable KPIs |
| 3. At Risk | Risk summary + top 3 reqs | 3 | >= 1 req assessed |
| 4. Changes | Delta bullets (up/down/flat) | 5 | 2+ snapshots OR 7-day events |
| 5. What If | 2 scenario previews | 2 | Recruiter assignment data |
| 6. Constraint | Diagnosis + evidence + recommendation | 3 evidence | Recruiter + capacity data |

---

## 3. Exec Report Fact Pack Schema

```typescript
interface ExecReportFactPack extends CommandCenterFactPack {
  export_meta: {
    org_name: string;
    data_window: {
      start_date: string;
      end_date: string;
      days: number;
    };
    sample_sizes: {
      total_reqs: number;
      total_candidates: number;
      total_hires: number;
      total_offers: number;
    };
    blocked_sections: Array<{
      section_id: SectionId;
      reason: string;
      repair_cta: string;
    }>;
    limited_sections: Array<{
      section_id: SectionId;
      limitation: string;
    }>;
    generated_at: string;
    format_version: '1.0';
  };

  ai_narration?: {
    headline?: string;
    executive_summary?: string;
    key_asks?: string[];
    caveats?: string[];
    generated_by?: string;
    validated: boolean;
  };
}
```

---

## 4. Trust Model

### 4.1 Trust Gates

Trust is binary per section: **SHOW** or **BLOCK**.

| Section | SHOW When | BLOCK When |
|---------|-----------|------------|
| Attention | >= 1 action generated | No actions (no data) |
| On Track | >= 2 KPIs computable AND >= 5 hires for TTF | < 2 KPIs OR < 5 hires |
| At Risk | >= 1 req assessed | No reqs imported |
| Changes | 2+ snapshots OR 7-day events exist | < 2 snapshots AND no events |
| What If | `hasRecruiterAssignment` flag = true | No recruiter data |
| Constraint | `hasRecruiterAssignment` AND (capacity OR events) | No recruiter data |

### 4.2 Confidence Levels

- **HIGH**: All sections enabled, good sample sizes (10+ hires, 5+ active reqs)
- **MED**: Most sections enabled (4+)
- **LOW**: Many blocked sections or very limited data

### 4.3 Blocked Section Display

Blocked sections show a descriptive message with repair instructions, never zeros or empty content.

---

## 5. Deterministic Rendering Rules

### 5.1 Text Selection Rules

Every piece of text is selected from a finite set of templates. AI can only refine phrasing, never change meaning.

**Verdict Selection:**
- 2+ red KPIs -> OFF_TRACK
- 1 red OR 2+ amber -> AT_RISK
- All green -> ON_TRACK

**Number Formatting:**

| Metric | Format | Example |
|--------|--------|---------|
| TTF (days) | Integer, no decimals | `34d` |
| Percentages | Integer with % | `76%` |
| Counts | Integer | `12 hires` |
| Deltas | Sign + value + direction | `+3 hires`, `-4 offers` |
| Ratios | One decimal | `4.2 candidates/req` |

---

## 6. Export Formats

### 6.1 Markdown Export
Full brief with all 6 sections, blocked section messages, optional AI summary, and meta footer.

### 6.2 PDF Export
Styled HTML-to-PDF with professional formatting, logo, and letter-size margins.

### 6.3 Clipboard Copy
Plain-text summary: verdict, top 3 KPIs, and top action.

---

## 7. BYOK AI Enhancement

### 7.1 AI Role

AI is **strictly optional** and can only:
- Refine phrasing (plain English, 5th grade reading level)
- Generate a 2-3 sentence executive summary
- Suggest decision questions ("asks")
- Add honest caveats/limitations

AI **cannot**:
- Compute any numbers
- Add data not in the Fact Pack
- Remove or contradict Fact Pack data
- Generate content for blocked sections

### 7.2 Validation Rules

Before using AI output:
- Headline must be <= 10 words
- Summary must be <= 3 sentences
- All citations must exist in valid key set
- All numbers must exist in fact pack (no hallucinated numbers)

---

## 8. Test Plan

- **Fact pack tests**: All 6 sections included, export meta correct, blocked sections identified
- **Trust gate tests**: Each section blocked/shown at correct thresholds
- **Export tests**: Valid markdown, blocked messages, AI summary inclusion/exclusion
- **AI validation tests**: Headline length, citation validity, number verification
- **Integration tests**: Demo data produces complete brief

---

## 9. Implementation Plan

### Phase 1: Extend Fact Pack (1-2 days)
1. Create `ExecReportFactPack` type
2. Add `buildExecReportFactPack()` service
3. Add export confidence calculation

### Phase 2: Export Generators (2-3 days)
4. Markdown export
5. Clipboard export
6. PDF export

### Phase 3: UI Components (2-3 days)
7. Export modal with preview and format selection
8. "Generate Brief" button in Command Center header

### Phase 4: AI Enhancement (1-2 days)
9. AI narration service with citation validation
10. AI toggle in export modal

### Phase 5: Testing (1-2 days)
11. Unit, export, validation, and integration tests

---

## 10. Non-Goals

- **No real-time generation**: Brief is computed on demand
- **No user customization**: Section order and content are fixed
- **No historical comparison**: Brief shows current state only
- **No multi-org briefs**: One org per export
- **No AI computation**: AI refines language only, never computes numbers
- **No hallucination**: If data is missing, section is blocked
