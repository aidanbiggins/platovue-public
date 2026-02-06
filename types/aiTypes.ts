// AI Provider Types for BYOK Multi-Provider Integration

export type AiProvider = 'openai' | 'anthropic' | 'gemini' | 'openai_compatible';

// AI writing guidelines redacted — see REDACTION_NOTES.md
// export const AI_WRITING_GUIDELINES = `...`;

export interface AiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AiRequest {
  request_id: string;
  provider: AiProvider;
  model: string;
  messages: AiMessage[];
  system_prompt?: string;
  max_tokens?: number;
  temperature?: number;
  stop_sequences?: string[];
  feature_context: string;
  redact_pii: boolean;
}

export interface AiResponse {
  request_id: string;
  provider: AiProvider;
  model: string;
  content: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  latency_ms: number;
  finish_reason: 'stop' | 'max_tokens' | 'error';
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

// UI Configuration - stored in memory only (no persistence)
export interface AiProviderConfig {
  provider: AiProvider;
  model: string;
  apiKey: string;              // In-memory only, never persisted
  baseUrl?: string;            // For openai_compatible only
  redactPii: boolean;
  temperature: number;
  maxTokens: number;
  aiEnabled: boolean;
}

// Provider model options
export interface ModelOption {
  id: string;
  name: string;
  description?: string;
  category?: string;
}

// Provider model catalog and default config redacted — see REDACTION_NOTES.md
// export const PROVIDER_MODELS: Record<AiProvider, ModelOption[]> = { /* redacted */ };
// export const DEFAULT_AI_CONFIG: Omit<AiProviderConfig, 'apiKey'> = { /* redacted */ };

export const PROVIDER_LABELS: Record<AiProvider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Google Gemini',
  openai_compatible: 'OpenAI-Compatible',
};

// ===== KEY STORAGE TYPES =====

export type AiKeyScope = 'user' | 'org';

/**
 * Storage mode for AI provider keys
 * - 'memory': Keys stored in memory only (cleared on page refresh)
 * - 'vault': Keys encrypted and stored in Supabase, unlocked with passphrase
 * - 'persisted': Keys stored in database with org-scoped access
 */
export type AiKeyStorageMode = 'memory' | 'vault' | 'persisted';

export interface StoredAiKey {
  provider: AiProvider;
  apiKey: string;
  model?: string;
  baseUrl?: string;
  scope: AiKeyScope;
  setBy?: string;
  updatedAt: Date;
}

export interface AiKeyState {
  isLoading: boolean;
  error: string | null;
  userKeys: Map<AiProvider, StoredAiKey>;
  orgKeys: Map<AiProvider, StoredAiKey>;
  userProviders: AiProvider[];
  orgProviders: AiProvider[];
}

/**
 * Vault state for UI (legacy zero-knowledge encryption mode)
 */
export interface AiVaultState {
  storageMode: AiKeyStorageMode;
  hasVaultEntries: boolean;
  isUnlocked: boolean;
  storedProviders: AiProvider[];
  isLoading: boolean;
  error: string | null;
}

// Initial state objects redacted — see REDACTION_NOTES.md
// export const INITIAL_KEY_STATE: AiKeyState = { /* redacted */ };
// export const INITIAL_VAULT_STATE: AiVaultState = { /* redacted */ };
