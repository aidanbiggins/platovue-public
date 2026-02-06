// AI Copilot Service — Public API Contract
// "So What?" copilot: fact pack -> AI analysis -> validated insights

import type { AiProviderConfig } from '../types/aiTypes';
import type { CopilotMode, PageFactPack, CopilotResult } from '../types/soWhatTypes';

/** Options for running the copilot */
export interface RunCopilotOptions {
  mode: CopilotMode;
  factPack: PageFactPack;
  aiConfig?: AiProviderConfig | null;
  /** Timeout in ms (default: 30000) */
  timeoutMs?: number;
}

/**
 * Run the "So What?" copilot.
 *
 * Flow: scrub PII -> shrink payload -> build prompt -> call AI -> parse JSON -> validate citations -> return
 *
 * If AI is unavailable or fails, returns a deterministic fallback built from the fact pack.
 * Citations are validated against valid_key_paths in the fact pack.
 */
export declare function runCopilot(
  options: RunCopilotOptions
): Promise<CopilotResult>;

/**
 * Build the system prompt for a given fact pack and mode.
 * Includes writing guidelines, mode-specific instructions, and JSON schema.
 */
export declare function buildSystemPrompt(
  factPack: PageFactPack,
  mode: CopilotMode
): string;

/**
 * Build the user prompt for a given mode.
 * The user prompt is the instruction that triggers the analysis.
 */
export declare function buildUserPrompt(
  mode: CopilotMode
): string;

/**
 * Scrub PII from a fact pack before sending to an AI provider.
 * Replaces candidate names, email addresses, and other identifiers.
 */
export declare function scrubFactPack(
  factPack: PageFactPack
): PageFactPack;

/**
 * Validate that all citation key_paths in a copilot response
 * reference valid paths in the source fact pack.
 */
export declare function validateCitations(
  response: CopilotResult,
  factPack: PageFactPack
): { valid: boolean; invalidPaths: string[] };
