# AI Integration

> **October 2026 update.** The design below is the February 2026 copilot. Since then:
> - **One assistant, two surfaces, two lanes.** "Ask PlatoVue" is a drawer scoped to the current page and a full-workspace canvas. A quick lane makes one call on a fast model; a deep lane plans, answers and repairs once on the organization's chosen model.
> - **The model points, the app plots.** Answers are typed blocks (metrics, table, chart, callout, links, markdown). Metric, table and chart blocks carry only fact-pack key paths; the app resolves the values and drops anything it cannot back. A number in prose needs a `[N]` citation the validator checks against the pack.
> - **Claude connector.** An MCP server lets Claude read an organization's cached fact packs through OAuth consent, with scoped tools, saved views and filters.
> - **Help answers.** The in-app help center sends only help-article text and the question, and cites the articles it used.
> - **Model choice.** Model lists are read live from each provider; admins pick the quick and deep models.

## BYOK Multi-Provider Architecture

The AI copilot uses a Bring Your Own Key (BYOK) model. Users supply their own API keys for any supported provider. The system never stores plaintext keys on the server. Full type definitions are in `../types/aiTypes.ts`.

**Supported providers** (`AiProvider` type):

| Provider | Models |
|----------|--------|
| OpenAI | Read live from the provider's model list |
| Anthropic | Read live from the provider's model list |
| Google Gemini | Read live from the provider's model list |
| OpenAI-Compatible | Any endpoint matching the OpenAI API |

Provider configuration is modeled by `AiProviderConfig` in `../types/aiTypes.ts`. Keys are held in the browser tab only unless the user chooses to save them, in which case they are stored encrypted on the server (see `SECURITY.md`).

## Request Flow

```
 +-------------------+     +--------------------+     +-------------------+
 |  Client (Browser) |---->| Supabase Edge Fn   |---->| Provider API      |
 |                   |     | (LLM Proxy)        |     | (OpenAI/Anthropic)|
 |  1. Build fact    |     |                    |     |                   |
 |     pack          |     |  3. Validate JWT   |     |  5. Generate      |
 |  2. Scrub PII     |     |  4. Forward to     |     |     completion    |
 |                   |     |     provider       |     |                   |
 |  8. Validate      |<----|  7. Return         |<----|  6. Response      |
 |     citations     |     |     response       |     |                   |
 |  9. Render panel  |     |                    |     |                   |
 +-------------------+     +--------------------+     +-------------------+
```

**Step by step:**

1. The tab component builds a `PageFactPack` (see `../types/soWhatTypes.ts`) containing structured data, valid citation key paths, filter context, and data quality indicators.
2. PII scrubbing removes candidate names and emails before the payload leaves the browser. Recruiter and HM names are replaced with anonymized identifiers.
3. The Supabase Edge Function validates the caller's JWT and extracts org context.
4. The proxy constructs the provider-specific request (`AiRequest` in `../types/aiTypes.ts`) including the system prompt, messages, model selection, and temperature.
5. The provider generates a completion.
6. The raw response is returned to the proxy.
7. The proxy normalizes the response into `AiResponse` format with token usage, latency, and finish reason.
8. The client validates the response against the `CopilotResponse` JSON schema -- specifically, every `EvidenceRef.key_path` must exist in the fact pack's `valid_key_paths` array.
9. The validated response renders in the copilot panel.

## Structured Output Schema

AI responses must conform to the `CopilotResponse` interface defined in `../types/soWhatTypes.ts`:

```typescript
interface CopilotResponse {
  summary: string;            // 1-sentence executive summary
  insights: SoWhatInsight[];  // 2-5 insights ordered by importance
  model_used: string;
  generated_at: string;       // ISO timestamp
  tokens_used?: number;
  latency_ms?: number;
}
```

Each `SoWhatInsight` contains:
- `headline` -- one-line takeaway
- `detail` -- 1-3 sentence explanation
- `severity` -- `critical`, `notable`, or `positive`
- `evidence` -- array of `EvidenceRef` with `[N]` citation markers
- `suggested_action` -- optional recommended next step

## Citation Validation

Citations are not decorative. Every `EvidenceRef` must reference a valid dot-notation path into the fact pack's data:

```typescript
interface EvidenceRef {
  ref: string;        // "[1]", "[2]"
  key_path: string;   // "overview.totalHires" -- must exist in valid_key_paths
  label: string;      // "Total Hires"
  value: string | number | null;
  deep_link_tab?: string;
}
```

The `valid_key_paths` array in `PageFactPack` is generated at build time from the actual data structure. If the AI produces a `key_path` not in this array, the citation is invalid and the response is rejected. On validation failure, the system falls back to deterministic mode.

## Deterministic Fallback

When AI is unavailable (no API key configured, provider error, or validation failure), the copilot generates a `CopilotResult` with `used_fallback: true`. Deterministic analysis uses:

- **Precomputed Fact Pack** -- the same structured data summary built for AI context
- **Intent handlers** -- rule-based pattern matching that maps fact pack values to canned insights (e.g., "TTF > 60 days" triggers a specific insight template)
- **Threshold-based severity** -- numerical boundaries determine whether an insight is `critical`, `notable`, or `positive`

The deterministic path produces the same `CopilotResponse` structure, ensuring the UI renders identically regardless of whether AI or rules generated the content.

## Copilot Modes

The `CopilotMode` type defines three interaction levels (see `../types/soWhatTypes.ts`):

| Mode | Purpose | Typical Output |
|------|---------|----------------|
| `quick-take` | 1-2 headline insights for glanceable context | 1-2 insights, no deep analysis |
| `what-next` | Actionable next steps based on current data | 2-3 insights with `suggested_action` populated |
| `deep-dive` | Full briefing suitable for exec summary or team review | 4-5 insights with comprehensive evidence chains |

Mode selection affects the system prompt sent to the AI provider. In deterministic fallback, mode selection controls how many rule-based insights are surfaced.

## PII Scrubbing

Before any AI call, the scrubbing pipeline:

1. Replaces candidate names with anonymized tokens (`Candidate-001`, `Candidate-002`)
2. Strips email addresses
3. Preserves recruiter and HM names (these are internal staff, not candidates) unless the org has opted into full anonymization
4. Validates that no candidate PII key paths remain in the outbound payload

The `AiRequest` type includes `redact_pii: boolean` as an explicit flag. The scrubber runs regardless of this flag -- the flag controls whether the edge function applies an additional server-side check.

## Fact Pack System

Each dashboard tab registers a `CopilotProviderFn` in the copilot context registry (`../types/soWhatTypes.ts`). When the user clicks "So What?", the registry calls the provider for the current tab, which returns a `PageFactPack<T>`:

```typescript
interface PageFactPack<T = unknown> {
  page_id: string;
  page_label: string;
  generated_at: string;
  data: T;                    // Tab-specific structured data
  valid_key_paths: string[];  // Enumerated paths for citation validation
  filter_context: { ... };    // Active filters when built
  data_quality: 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';
  sample_sizes: Record<string, number>;
}
```

Fact packs are built on-demand from the same memoized metrics the tab already displays. Building a fact pack does not trigger additional computation -- it reshapes existing data into the AI context format. This ensures the AI always reasons over the same numbers the user sees on screen.
