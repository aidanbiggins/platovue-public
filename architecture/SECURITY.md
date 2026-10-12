# Security Architecture

## Threat Model

The system handles two categories of sensitive data:

1. **Candidate PII** -- names, emails, and application details from ATS exports
2. **AI provider API keys** -- user-supplied credentials for OpenAI, Anthropic, and Google

The security architecture is designed around a zero-trust principle for API keys and a defense-in-depth approach for PII. API keys are kept in the browser tab or encrypted at rest on the server, and candidate PII is scrubbed before it reaches any external service.

## API Key Storage

The BYOK system keeps a provider key in one of two places. The February 2026 snapshot of this document described a client-side passphrase vault; the shipped product uses the model below.

| Mode | Behavior | Persistence |
|------|----------|-------------|
| Session only (default) | Key held in the browser tab's `sessionStorage` | Survives a reload of that tab; gone when the tab closes |
| Saved | Key encrypted on the server and stored as ciphertext | Survives across sessions and devices; saved for the user only, or shared with the whole organization by an admin |

### Saved-key encryption

```
  User saves a key in Settings › AI assistance
         |
         v
  ai-vault-crypto Edge Function
         |
         v
  AES-GCM encryption with a master key held only in function secrets
         |
         +---> Store {ciphertext, iv, version} in Postgres (RLS: owner or org)
         |
  On use: the LLM proxy decrypts in its runtime memory for that one request
```

**Key properties:**
- The master key never reaches the browser and is not stored in the database
- Each encryption uses a unique IV; a version field allows key rotation
- Decrypted keys exist only in a function's memory for the duration of a request
- Row-level security limits each stored key to its owner, or to the organization when shared

## PII Protection

### DataMaskingProvider

The `DataMaskingProvider` sits in the provider hierarchy between `DashboardProvider` and the UI components (see `SYSTEM_OVERVIEW.md`). When masking is enabled:

- Candidate names are replaced with pseudonymized tokens
- Email addresses are hashed and truncated
- Requisition titles and recruiter names remain visible (these are internal org data, not candidate PII)
- The underlying `DashboardState` data is not modified -- masking is applied at the render layer

This allows the same data to be displayed masked in a screen-share context and unmasked during private analysis, without re-parsing or re-computing metrics.

### PII Scrubbing for AI Calls

Before any payload leaves the browser for an AI provider, a scrubbing pass:

1. Replaces all candidate names with sequential anonymous tokens (`Candidate-001`, etc.)
2. Removes email addresses entirely
3. Strips any free-text fields that might contain candidate-identifying information
4. Validates the outbound payload against a blocklist of PII field patterns

The `AiRequest` type (see `../types/aiTypes.ts`) includes an explicit `redact_pii: boolean` flag. The client-side scrubber runs unconditionally. The flag instructs the edge function proxy to apply a secondary server-side check before forwarding to the provider.

## Supabase Row-Level Security

All data in Supabase is scoped to an organization via RLS policies. The security model:

```
  Browser
    |
    v
  Supabase Auth (email/password or OAuth)
    |
    v
  JWT issued with user_id + org_id claims
    |
    v
  Every SQL query filtered by RLS policy:
    WHERE org_id = auth.jwt() ->> 'org_id'
    |
    v
  Results scoped to user's organization
```

**Key RLS behaviors:**
- A user in Org A cannot read, write, or enumerate data belonging to Org B
- The `org_id` filter is enforced at the database level, not the application level -- even a compromised client cannot bypass it
- Service role keys (used only for migrations and admin operations) bypass RLS; these keys are never exposed to the client
- GRANT statements on each table ensure the `authenticated` role only has the permissions RLS policies allow

## Edge Function Proxy

The Supabase Edge Function acts as a secure proxy between the client and AI providers:

```
  Client                    Edge Function               Provider API
  ------                    -------------               ------------
  POST /llm-proxy           Validate JWT
    Authorization: Bearer    Extract org_id
    {provider, model,        Verify provider is
     messages, api_key}       supported
                             Forward request to
                              provider API
                             (API key in request
                              body, not stored)
                             Return response
                             Log usage (no PII,
                              no API keys)
```

**Security properties of the proxy:**
- **JWT validation** -- every request must include a valid Supabase JWT. Anonymous or expired tokens are rejected.
- **API keys are transient** -- the edge function receives the API key in the request body, uses it for the provider call, and discards it. Keys are not logged, cached, or persisted.
- **CORS protection** -- the edge function sets CORS headers to restrict which origins can call it.
- **No plaintext keys at rest** -- a session-only key never leaves the browser except inside a request to the proxy. A saved key is stored encrypted and decrypted only in an Edge Function's runtime memory for the duration of a single request.

## Auth Flow

```
  1. User signs in (email/password or OAuth provider)
         |
         v
  2. Supabase Auth issues JWT with claims:
     { sub: user_id, org_id: "org_xyz", role: "authenticated" }
         |
         v
  3. Client stores JWT in memory (Supabase client SDK manages refresh)
         |
         v
  4. Every Supabase query includes JWT automatically
         |
         v
  5. RLS policies evaluate: auth.jwt() ->> 'org_id' = row.org_id
         |
         v
  6. Only org-scoped rows returned
```

Session tokens are refreshed automatically by the Supabase client SDK. On token expiry, the SDK attempts a refresh; if the refresh token is also expired, the user is redirected to the login page. No sensitive data is cached in localStorage -- the Supabase SDK handles secure token storage.

## Defense-in-Depth Summary

| Layer | Protection |
|-------|-----------|
| **Browser** | PII scrubbing before AI calls; data masking in UI; API keys in memory only (default) |
| **Transport** | HTTPS enforced; CORS on edge functions; JWT on every request |
| **Edge Function** | JWT validation; API key transience; no logging of secrets |
| **Database** | RLS policies enforce org isolation; service role keys never exposed to client |
| **Key storage** | Session-only by default; saved keys AES-GCM encrypted with a master key held in function secrets |
