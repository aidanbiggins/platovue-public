# AI BYOK Multi-Provider Integration Plan

## Overview

This plan defines a Bring-Your-Own-Key (BYOK) architecture for integrating multiple AI providers into PlatoVue. Users can connect their own API keys to enable AI-powered features (e.g., Pre-Mortem analysis, recommendations) without PlatoVue storing or managing API keys server-side.

## 1. Internal Contracts

### 1.1 AiRequest Contract

```typescript
interface AiRequest {
  // Required fields
  request_id: string;           // UUID for tracing
  provider: AiProvider;         // Target provider
  model: string;                // Model identifier (e.g., "gpt-4o", "claude-sonnet-4-20250514")
  messages: AiMessage[];        // Conversation messages

  // Optional fields
  system_prompt?: string;       // System-level instructions
  max_tokens?: number;          // Response length limit (default: 1024)
  temperature?: number;         // Creativity setting (default: 0.7)
  stop_sequences?: string[];    // Early termination triggers

  // Metadata (not sent to provider)
  feature_context: string;      // Which feature initiated request (e.g., "premortem", "explain")
  redact_pii: boolean;          // Whether PII was redacted from this request
}

interface AiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

type AiProvider =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'openai_compatible';
```

### 1.2 AiResponse Contract

```typescript
interface AiResponse {
  // Required fields
  request_id: string;           // Matches AiRequest.request_id
  provider: AiProvider;         // Provider that handled request
  model: string;                // Actual model used
  content: string;              // Generated text response

  // Usage metrics
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };

  // Metadata
  latency_ms: number;           // Round-trip time
  finish_reason: 'stop' | 'max_tokens' | 'error';

  // Error handling
  error?: {
    code: string;               // e.g., "rate_limit", "invalid_key", "model_not_found"
    message: string;
    retryable: boolean;
  };
}
```

## 2. Provider Specifications

### 2.1 Provider List (v1)

| Provider | API | Models (Initial) |
|----------|-----|------------------|
| OpenAI | Responses API | gpt-4o, gpt-4o-mini, gpt-4-turbo |
| Anthropic | Messages API | claude-sonnet-4-20250514, claude-3-5-haiku-20241022, claude-3-opus-20240229 |
| Gemini | GenerateContent | gemini-1.5-pro, gemini-1.5-flash |
| OpenAI-Compatible | OpenAI API format | User-specified |

### 2.2 Provider Adapters

Each provider requires an adapter that transforms `AiRequest` to provider-specific format and `AiResponse` back to internal format.

#### OpenAI Adapter

```typescript
function toOpenAIRequest(req: AiRequest): OpenAIRequestBody {
  return {
    model: req.model,
    input: req.messages.map(m => ({
      role: m.role,
      content: m.content
    })),
    instructions: req.system_prompt,
    max_output_tokens: req.max_tokens,
    temperature: req.temperature,
    stop: req.stop_sequences
  };
}
```

#### Anthropic Adapter

```typescript
function toAnthropicRequest(req: AiRequest): AnthropicRequestBody {
  return {
    model: req.model,
    messages: req.messages.filter(m => m.role !== 'system').map(m => ({
      role: m.role,
      content: m.content
    })),
    system: req.system_prompt || req.messages.find(m => m.role === 'system')?.content,
    max_tokens: req.max_tokens || 1024,
    temperature: req.temperature,
    stop_sequences: req.stop_sequences
  };
}
```

#### Gemini Adapter

```typescript
function toGeminiRequest(req: AiRequest): GeminiRequestBody {
  return {
    contents: req.messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    })),
    systemInstruction: req.system_prompt ? {
      parts: [{ text: req.system_prompt }]
    } : undefined,
    generationConfig: {
      maxOutputTokens: req.max_tokens,
      temperature: req.temperature,
      stopSequences: req.stop_sequences
    }
  };
}
```

## 3. Key Handling

### 3.1 Session-Only Storage (Default)

**Principle**: API keys are NEVER stored server-side. They exist only in the browser session.

```typescript
interface AiKeyStore {
  provider: AiProvider;
  apiKey: string;                    // Stored in sessionStorage only
  baseUrl?: string;                  // For openai_compatible only
  expiresAt?: number;                // Optional session timeout
}
```

### 3.2 Key Security Requirements

1. **No Logging**: Edge Function MUST NOT log the provider key header
2. **No Storage**: Key is used for single request, then discarded
3. **No Caching**: Response caching MUST NOT include the key
4. **HTTPS Only**: All requests use TLS
5. **Memory Only**: Key never touches disk on server

## 4. PII Redaction Rules

### 4.1 Redaction Scope

PII is redacted from AI requests by default. Redaction applies to:

| Field Type | Pattern | Replacement |
|------------|---------|-------------|
| Names | Detected via name fields | `[REDACTED_NAME]` |
| Emails | `/.+@.+\..+/` | `[REDACTED_EMAIL]` |
| Phone Numbers | `/\+?[\d\s\-\(\)]{10,}/` | `[REDACTED_PHONE]` |
| Candidate IDs | `candidate_id` field references | `[CANDIDATE_###]` |
| Requisition IDs | Real req IDs | `[REQ_###]` |
| Hiring Manager Names | `hm_name` field | `[REDACTED_HM]` |
| Recruiter Names | `recruiter_name` field | `[REDACTED_RECRUITER]` |

### 4.2 Redaction Toggle Behavior

- **Default**: Redaction ON
- **Toggle OFF**: User acknowledges data will be sent to third-party AI provider
- **Audit**: Log redaction status with each request (not the actual PII)

## 5. Relay Design: Supabase Edge Function

### 5.1 Architecture

```
Client (Browser) --> llm-proxy Edge Function --> AI Provider (OpenAI, etc)
                          |
                          v
                    Provider Adapters
```

### 5.2 Provider Adapter File Structure

```
supabase/functions/llm-proxy/
  index.ts                    # Main handler
  adapters/
    openai.ts              # OpenAI Responses API adapter
    anthropic.ts           # Anthropic Messages API adapter
    gemini.ts              # Gemini GenerateContent adapter
    openai-compatible.ts   # Generic OpenAI-compatible adapter
  security/
    allowlist.ts           # SSRF allowlist config
    validation.ts          # Request validation
  types.ts                   # Shared types
```

## 6. UI Settings

### 6.1 Settings Component

The AI provider settings panel allows users to:
- Select a provider (OpenAI, Anthropic, Gemini, OpenAI-Compatible)
- Select a model (dropdown filtered by provider)
- Enter their API key (stored in browser session only)
- Toggle PII redaction
- Test the connection
- Optionally enter a base URL (for OpenAI-Compatible providers)

### 6.2 Provider-Specific Model Lists

```typescript
const PROVIDER_MODELS: Record<AiProvider, { id: string; name: string }[]> = {
  openai: [
    { id: 'gpt-4o', name: 'GPT-4o (Recommended)' },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Faster)' },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
  ],
  anthropic: [
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4 (Recommended)' },
    { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku (Faster)' },
    { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
  ],
  gemini: [
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro (Recommended)' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash (Faster)' },
  ],
  openai_compatible: [],
};
```

## 7. SSRF Guardrails

### 7.1 OpenAI-Compatible Allowlist

Only approved hosts are permitted for `openai_compatible` provider:

```typescript
export const ALLOWED_OPENAI_COMPATIBLE_HOSTS = [
  'api.together.xyz',
  'api.fireworks.ai',
  'api.groq.com',
  'api.perplexity.ai',
  'api.deepinfra.com',
  'api.anyscale.com',
  'api.mistral.ai',
  'api.cohere.ai',
];

export const ALLOWED_HOST_PATTERNS = [
  /^[a-z0-9-]+\.openai\.azure\.com$/,  // Azure OpenAI
];
```

### 7.2 Additional SSRF Protections

- HTTPS required for non-local hosts
- Private IP ranges blocked (10.x, 172.16-31.x, 192.168.x, 169.254.x)
- Custom ports blocked for external hosts
- Host must be on allowlist

## 8. Testing Strategy

All tests use mocked provider responses. No real API calls are made.

- **Provider adapter tests**: Verify request/response transformation for each provider
- **PII redaction tests**: Verify email, phone, and name redaction
- **SSRF allowlist tests**: Verify approved hosts allowed, unapproved blocked
- **Key handling tests**: Verify keys stored in session only, cleared on page close
- **Error handling tests**: Verify graceful handling of rate limits, invalid keys, timeouts

## 9. Implementation Phases

### Phase 1: Foundation
1. Create `AiRequest`/`AiResponse` types
2. Implement `llm-proxy` Edge Function skeleton
3. Add OpenAI adapter (primary provider)
4. Create basic UI settings component

### Phase 2: Providers
1. Add Anthropic adapter
2. Add Gemini adapter
3. Add OpenAI-compatible adapter with SSRF checks
4. Update UI with provider selection

### Phase 3: Security
1. Implement PII redaction service
2. Add redaction toggle to UI
3. Add comprehensive tests
4. Security audit of key handling

### Phase 4: Integration
1. Wire up PreMortem to use AI service
2. Add AI-powered explain features
3. Add connection testing UI
4. Performance optimization

## 10. Success Criteria Checklist

- [ ] `AiRequest` and `AiResponse` contracts implemented with all fields
- [ ] OpenAI adapter working with Responses API
- [ ] Anthropic adapter working with Messages API
- [ ] Gemini adapter working with GenerateContent API
- [ ] OpenAI-compatible adapter with SSRF allowlist
- [ ] Session-only key storage (no server persistence)
- [ ] PII redaction with toggle
- [ ] `llm-proxy` Edge Function deployed and routing
- [ ] UI settings with provider/model/key/redact controls
- [ ] All provider calls mocked in tests
- [ ] Zero real API calls in test suite
- [ ] SSRF allowlist enforced for openai_compatible
