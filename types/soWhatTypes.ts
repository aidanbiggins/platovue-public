// "So What?" Copilot Types
// Types for the global copilot button/panel system

// ============================================
// COPILOT MODES
// ============================================

export type CopilotMode = 'quick-take' | 'what-next' | 'deep-dive';

// Mode labels and prompt templates redacted — see REDACTION_NOTES.md
// export const COPILOT_MODE_LABELS: Record<CopilotMode, string> = { /* redacted */ };
// export const COPILOT_MODE_PROMPTS: Record<CopilotMode, string> = { /* redacted */ };

// ============================================
// PAGE FACT PACK
// ============================================

export interface PageFactPack<T = unknown> {
  /** Route-level page identifier */
  page_id: string;
  /** Human-readable page label */
  page_label: string;
  /** ISO timestamp when fact pack was built */
  generated_at: string;
  /** Page-specific structured data */
  data: T;
  /** Valid citation key paths for this page's data */
  valid_key_paths: string[];
  /** Active filters when the fact pack was built */
  filter_context: {
    date_range?: { start: string; end: string };
    recruiters?: string[];
    functions?: string[];
  };
  /** Data quality indicator */
  data_quality: 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';
  /** Sample sizes for transparency */
  sample_sizes: Record<string, number>;
}

// ============================================
// EVIDENCE REFERENCES
// ============================================

export interface EvidenceRef {
  /** Citation marker in text: "[1]", "[2]" */
  ref: string;
  /** Dot-notation path into PageFactPack.data */
  key_path: string;
  /** Human-readable label */
  label: string;
  /** The actual value from the fact pack */
  value: string | number | null;
  /** Optional: tab to navigate to for drill-down */
  deep_link_tab?: string;
}

// ============================================
// COPILOT RESPONSE (AI output contract)
// ============================================

export interface SoWhatInsight {
  /** One-line takeaway */
  headline: string;
  /** 1-3 sentence explanation */
  detail: string;
  /** Severity/urgency */
  severity: 'critical' | 'notable' | 'positive';
  /** Evidence citations using [N] markers */
  evidence: EvidenceRef[];
  /** Optional suggested action */
  suggested_action?: string;
}

export interface CopilotResponse {
  /** 1-sentence executive summary */
  summary: string;
  /** 2-5 insights ordered by importance */
  insights: SoWhatInsight[];
  /** Model that produced this */
  model_used: string;
  /** ISO timestamp */
  generated_at: string;
  /** Token usage */
  tokens_used?: number;
  /** Latency in ms */
  latency_ms?: number;
}

export interface CopilotResult {
  success: boolean;
  response?: CopilotResponse;
  error?: string;
  /** Was the result built deterministically (no AI call)? */
  used_fallback: boolean;
  /** Dev-only debug trace (no secrets) */
  debug_trace?: string;
}

// ============================================
// PANEL UI STATE
// ============================================

export type SoWhatPanelState = 'closed' | 'loading' | 'result' | 'error' | 'no-key';

// ============================================
// CONTEXT REGISTRY
// ============================================

export type CopilotProviderFn = () => PageFactPack | null;

export interface CopilotRegistryEntry {
  page_id: string;
  page_label: string;
  provider: CopilotProviderFn;
}

// Payload limits redacted — see REDACTION_NOTES.md
// export const PAYLOAD_LIMITS = { /* redacted */ };
