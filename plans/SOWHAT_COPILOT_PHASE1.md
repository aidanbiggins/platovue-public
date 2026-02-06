# "So What?" Copilot -- Phase 1 Plan

> **Goal:** Add a global "So what?" button on every authenticated page that opens a right-side panel. BYOK only. Uses a structured PageFactPack first, AI summarizes with evidence references. Output is structured JSON.

---

## 1. Codebase Findings

### 1.1 Global Mount Point

The `SidebarInset` wraps all authenticated content. Every tab renders inside `<main>`. The "So what?" button and panel will mount here, visible on all routes.

**Strategy:** Add a floating button in the bottom-right corner of `SidebarInset` (consistent with FAB patterns). The panel slides in from the right as a sibling of `<main>`, inside `SidebarInset`.

### 1.2 Existing AI Infrastructure (reuse, don't rebuild)

| What | Key export |
|------|------------|
| Send request to LLM proxy | `sendAiRequest(config, messages, options)` |
| AI config + BYOK state | `aiConfig`, `isAiEnabled` |
| PII redaction for AI | `redactContributor()`, `explanationToRedactedText()` |
| Anonymization maps | `buildAnonymizationMaps()`, `redactReqTitle()` |
| Citation validation | `validateAIResponse()`, `parseAIResponseJSON()` |
| AI types | `AiProviderConfig`, `AiRequest`, `AiResponse` |
| Provider adapter (edge) | Multi-provider router |

### 1.3 Existing Fact Pack Pattern

Three fact packs already exist:

| Fact Pack | Used By |
|-----------|---------|
| `AskFactPack` | Ask PlatoVue tab |
| `CommandCenterFactPack` | Command Center |
| `VelocityFactPack` | Velocity copilot |

All follow the same pattern: deterministic data -> anonymized -> sent as system prompt context -> AI summarizes -> citations validated against fact pack keys.

### 1.4 Phase 1 Scope

**Phase 1: Command Center only.** It already has a comprehensive fact pack. Adding a second page doubles the work without proving the architecture.

---

## 2. Type Contracts

### 2.1 PageFactPack

```typescript
export interface PageFactPack<T = unknown> {
  page_id: string;
  page_label: string;
  generated_at: string;
  data: T;
  valid_key_paths: string[];
  filter_context: {
    date_range?: { start: string; end: string };
    recruiters?: string[];
    functions?: string[];
  };
  data_quality: 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';
  sample_sizes: Record<string, number>;
}
```

### 2.2 EvidenceRef

```typescript
export interface EvidenceRef {
  ref: string;          // "[1]", "[2]"
  key_path: string;     // Dot-notation path into PageFactPack.data
  label: string;
  value: string | number;
  deep_link_tab?: string;
}
```

### 2.3 CopilotResponse

```typescript
export interface SoWhatInsight {
  headline: string;
  detail: string;
  severity: 'critical' | 'notable' | 'positive';
  evidence: EvidenceRef[];
  suggested_action?: string;
}

export interface CopilotResponse {
  summary: string;
  insights: SoWhatInsight[];
  model_used: string;
  generated_at: string;
  tokens_used?: number;
  latency_ms?: number;
}

export interface CopilotResult {
  success: boolean;
  response?: CopilotResponse;
  error?: string;
  used_fallback: boolean;
}
```

---

## 3. Architecture

### 3.1 Component Diagram

```
AppLayoutV2
  +-- AppSidebar
  +-- SidebarInset
       +-- FilterBar
       +-- <main> (tab content)
       |    +-- CommandCenterV2
       |         +-- useSoWhatProvider('command-center', factPack)
       +-- SoWhatButton (floating FAB, bottom-right)
       +-- SoWhatPanel (slide-in right panel)
            +-- renders CopilotResponse
```

### 3.2 File Plan

#### New Files (7)

| File | Purpose | ~Lines |
|------|---------|--------|
| `types/soWhatTypes.ts` | All type contracts | ~80 |
| `services/soWhatService.ts` | `runSoWhat()` entry point, prompt builder, response parser | ~150 |
| `services/soWhatScrubber.ts` | PII scrubber + payload size cap | ~60 |
| `services/soWhatValidation.ts` | Response validation + fallback builder | ~80 |
| `hooks/useSoWhat.ts` | React hook: panel state, trigger, result caching | ~60 |
| `components/v2/SoWhatButton.tsx` | Floating action button (FAB) | ~40 |
| `components/v2/SoWhatPanel.tsx` | Right-side panel rendering CopilotResponse | ~120 |

#### Test Files (3)

| File | Tests |
|------|-------|
| `soWhatService.test.ts` | Prompt building, response parsing, error handling |
| `soWhatScrubber.test.ts` | PII redaction, payload capping |
| `soWhatValidation.test.ts` | Citation validation, hallucination detection, fallback |

### 3.3 runSoWhat Service

Steps:
1. **Scrub** -- Remove PII, cap payload to 12,000 chars
2. **Build prompt** -- System prompt with JSON schema + scrubbed fact pack
3. **Send** -- Via existing `aiService.ts`
4. **Parse** -- Extract JSON from response (handle markdown code blocks)
5. **Validate** -- Check citations exist in `valid_key_paths`, detect hallucinated numbers
6. **Fallback** -- If validation fails, return deterministic summary built from fact pack data

### 3.4 PII Scrubber + Payload Shrinker

Progressive trimming when payload > 12,000 chars:
1. Drop `whatif` section (least actionable)
2. Drop `changes.deltas` beyond first 3
3. Drop `risk.items` beyond first 3
4. Drop `attention.items` beyond first 3
5. If still over, truncate `bottleneck.evidence` to first 2 entries

### 3.5 Deterministic Fallback

If AI is off, key is missing, or validation fails:
- **Summary**: Derive from `on_track.verdict` + `risk.total_at_risk`
- **Insights**: Map P0 attention items -> `critical` insights, KPI status -> `notable`/`positive` insights
- **Evidence**: Direct key path references

This ensures the button always works, even without BYOK.

---

## 4. Phase 1 Scope -- Exact Behaviors

### 4.1 Button

- **Placement**: Fixed position, bottom-right
- **Appearance**: Primary color, rounded, sparkle icon
- **Label**: "So what?" (text on desktop, icon-only on mobile)
- **Touch target**: 44x44px minimum
- **Z-index**: Below sidebar, above content

### 4.2 Panel

- **Slide-in from right**, 420px on desktop, full-width on mobile
- **Sections**: Header, Summary, Insight cards with severity badges, Evidence chips, Footer
- **Loading state**: Skeleton cards with rotating "Analyzing..." phrases
- **Error state**: Error message + "Try Again" button
- **No-key state**: "Set up your AI key in Settings" with link

### 4.3 Interaction Flow

1. User views Command Center -> fact pack auto-registered
2. User clicks "So what?" FAB
3. If no BYOK key -> show `no-key` state
4. If BYOK key available -> loading -> result (or deterministic fallback)
5. Result cached until fact pack changes
6. "Regenerate" button clears cache and re-runs

### 4.4 Pages Supported

| Page | Status |
|------|--------|
| Command Center | Instrumented |
| All other pages | Button visible but disabled with "Coming soon" tooltip |

---

## 5. Verification

### Unit Tests (~35 tests total)

**soWhatService.test.ts** (~15 tests):
- Correct system prompt with JSON schema
- Scrubbed fact pack included in prompt
- Valid JSON response parsing
- Markdown code block handling
- Empty/null AI response handling
- Fallback on validation failure
- Fallback when AI is disabled

**soWhatScrubber.test.ts** (~10 tests):
- Email address redaction
- Phone number redaction
- Recruiter name anonymization
- Payload capping under 12,000 chars
- Progressive section dropping
- valid_key_paths updated after trimming
- Empty/null fact pack handling

**soWhatValidation.test.ts** (~10 tests):
- Valid CopilotResponse acceptance
- Missing `summary` field rejection
- Empty `insights` array rejection
- Non-existent key_path citation rejection
- Hallucinated number detection
- 5% tolerance for numbers
- Deterministic fallback generation

---

## 6. Acceptance Criteria

| # | Criterion |
|---|-----------|
| AC1 | "So what?" button visible on all authenticated pages when data is loaded |
| AC2 | Clicking button on Command Center opens panel with AI-generated insights |
| AC3 | Each insight has at least 1 evidence citation with valid key_path |
| AC4 | PII never appears in AI request payload |
| AC5 | Payload sent to AI is under 12,000 chars |
| AC6 | Without BYOK key, panel shows "no-key" state |
| AC7 | When AI validation fails, deterministic fallback is returned |
| AC8 | Panel is responsive: 420px on desktop, full-width on mobile |
| AC9 | Button has 44x44px minimum touch target |
| AC10 | No new V2 styling violations |
| AC11 | All existing tests continue to pass |
| AC12 | Button disabled with tooltip on pages without fact pack |

---

## 7. What Phase 1 Does NOT Include

- No screenshot capture or vision model support
- No multi-turn conversation
- No history/persistence of past insights
- No pages beyond Command Center
- No custom prompts or user question input
- No streaming responses
- No token budget display or cost estimation
