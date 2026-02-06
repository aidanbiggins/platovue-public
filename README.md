# PlatoVue — Recruiting Intelligence Dashboard

A full-stack recruiting analytics platform that turns ATS data into actionable intelligence for TA leaders, recruiters, and hiring managers.

Built solo as a deep technical project. This repo contains the architecture, domain models, and design documents. The implementation is private.

## What It Does

PlatoVue ingests CSV exports from any ATS (iCIMS, Greenhouse, Lever, etc.) and produces:

- **Executive Command Center** — KPI scorecards, on-track/off-track verdicts, attention items, and one-click exec briefs
- **Recruiter Diagnostics** — funnel conversion, time-to-fill breakdowns, stage-level velocity, bottleneck detection
- **Hiring Manager Friction Analysis** — quantifies the "Time Tax" that slow HM feedback imposes on pipeline speed
- **Data Hygiene Scoring** — identifies zombie requisitions, ghost candidates, and stalled pipelines that inflate metrics
- **Capacity Planning** — workload modeling, utilization scoring, and rebalancing recommendations
- **AI Copilot ("So What?")** — BYOK-powered contextual analysis on every page, with structured evidence citations and deterministic fallback

## Technical Highlights

| Area | Detail |
|------|--------|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Radix UI primitives |
| **State** | Context-based with memoized derived state; no Redux |
| **Backend** | Supabase (Postgres + RLS + Edge Functions) |
| **AI** | BYOK multi-provider (OpenAI, Anthropic, Google) via edge function proxy |
| **Key Vault** | Zero-knowledge encryption (PBKDF2 + AES-GCM); server never sees plaintext keys |
| **Data Pipeline** | CSV parser with 40+ column mappings, stage normalization, event stream generation |
| **Testing** | 1,900+ assertions — invariant tests, contract tests, fixture-based factories |
| **Mobile** | Responsive from 360px; 44px touch targets; collapsible sidebar navigation |

## Architecture

See [`architecture/SYSTEM_OVERVIEW.md`](architecture/SYSTEM_OVERVIEW.md) for the full picture.

**Data Flow:**
```
CSV Upload → Parser → Normalized Events → Metrics Engine → Dashboard Components
                                        → HM Metrics Engine
                                        → Req Health Service
                                        → AI Fact Packs → Copilot
```

**Key Design Decisions:**
- **Data truth policy** — no fabricated timestamps. Missing data stays `null`, not `0` or today's date.
- **Stage normalization** — maps 200+ raw ATS stage names to 10 canonical stages.
- **Deterministic fallback** — AI copilot always produces output, even without an API key. Falls back to rule-based analysis.
- **Structured AI output** — LLM responses are validated JSON with evidence citations traced back to source metrics.

## Domain Model

The type system is in [`types/`](types/). Key entities:

- **Requisition** — an open role with metadata (function, level, HM, recruiter, dates, SLA)
- **Candidate** — a person in a pipeline, with stage history and disposition
- **Event** — a timestamped stage transition (applied, screened, interviewed, offered, hired/rejected/withdrew)
- **CanonicalStage** — `LEAD → APPLIED → SCREEN → HM_SCREEN → ONSITE → FINAL → OFFER → HIRED | REJECTED | WITHDRAWN`

## Test Strategy

See [`test-patterns/TESTING_PHILOSOPHY.md`](test-patterns/TESTING_PHILOSOPHY.md).

Three layers:
1. **Invariant tests** — mathematical properties that must hold regardless of data shape (e.g., hires <= offers, conversion rates in [0,1])
2. **Contract tests** — UI components receive the exact props the service layer promises
3. **Fixture-based factories** — realistic test data generators that produce valid entity graphs

## Screenshots

| Command Center | AI Copilot | Data Health |
|:-:|:-:|:-:|
| ![Command Center](screenshots/command-center.png) | ![AI Copilot](screenshots/ai-copilot.png) | ![Data Health](screenshots/data-health.png) |

| HM Friction | Capacity Planning | Mobile |
|:-:|:-:|:-:|
| ![HM Friction](screenshots/hm-friction.png) | ![Capacity](screenshots/capacity-planning.png) | ![Mobile](screenshots/mobile-responsive.png) |

## Progress

See [`CHANGELOG.md`](CHANGELOG.md) for weekly updates.

**Current stats:**
- 490+ source files
- 92 test files
- 12 dashboard pages
- 32 type definition files

## What's Not Here

The implementation code (components, services, hooks, tests) lives in a private repo. This public repo contains:
- Domain type definitions (interfaces and enums, with business-rule constants redacted)
- Service interface contracts (function signatures, no bodies)
- Architecture and design documents
- Test strategy and sanitized examples
- Screenshots from demo data

## Built With

- React 18 + TypeScript
- Tailwind CSS + Radix UI
- Supabase (Postgres, Auth, Edge Functions, Storage)
- date-fns, Recharts, Lucide icons
- Jest + React Testing Library

---

*This is a solo portfolio project demonstrating full-stack product engineering, domain modeling, and AI integration in the recruiting analytics space.*
