# PlatoVue — Recruiting Intelligence Dashboard

A full-stack recruiting analytics platform that turns ATS data into actionable intelligence for TA leaders, recruiters, and hiring managers.

Built solo as a deep technical project. This repo contains the architecture, domain models, and design documents. The implementation is private.

## What It Does

PlatoVue connects to Greenhouse (a live sync every 10 minutes) or takes CSV/Excel exports from any ATS (iCIMS, Lever, Workday, etc.), and answers the questions a recruiting team asks every week:

- **Command Center** — hires per week with expected hires from pending offers, average and trend lines, and a split by exempt status or job level; starts; the hiring runway; what needs attention now
- **Open Req Status** — every open role's pipeline by stage, what each one needs next, and a page per role with scorecard votes
- **Leader View** — open roles, pipeline and time to fill for a leader's org, shareable as a login-free link
- **Interview Calendar** — every interview in a week, including interviews recorded only by a scorecard and never booked in the ATS
- **People** — recruiter performance, weekly productivity against goals, hiring manager wait times and "Time Tax", interviewer load and owed scorecards, sourcer output (sourced vs referral vs inbound, with Juicebox outreach)
- **Funnel diagnostics** — bottlenecks against response targets, velocity, quality, offers (including equity and sign-on terms), source mix
- **Data Health** — zombie and stalled requisitions, ghost candidates, stage coverage, hygiene score, true time to fill
- **Planning** — capacity from observed screen load, a rebalancer, forecasting, a hiring blueprint from your own history, what-if scenarios, and an on-track plan per role
- **Ask PlatoVue** — an AI assistant on every page and a full-workspace canvas, with cited answers and a deterministic fallback when AI is off
- **Claude connector** — connect Claude to your PlatoVue numbers through an MCP server with OAuth
- **Help Center** — searchable guides to every page, setting and metric; with an AI key, ask in your own words and get an answer drawn only from the guides
- **Benchmarks** — opt-in, anonymous cross-company comparisons built nightly from aggregates only

Every number in the app opens the rows it was counted from, in one shared drawer.

## Technical Highlights

| Area | Detail |
|------|--------|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Radix UI primitives, Recharts |
| **State** | Context composed from focused hooks; whole-dataset passes run in 13 Web Workers, the main thread only arranges results |
| **Backend** | Supabase: Postgres with row-level security on every table, 117 migrations, 13 Edge Functions, pg_cron schedules |
| **ATS sync** | Greenhouse Harvest API: scheduled delta syncs, interview bookings and scorecards, a daily deletion sweep, an hourly cancelled-booking sweep |
| **AI** | Bring-your-own-key for OpenAI, Anthropic, Google Gemini and OpenAI-compatible providers, through an Edge Function proxy. Two lanes: a fast one and a deep one with a plan step |
| **AI output** | The model points at values in a precomputed fact pack; the app draws them. Every number in prose carries a citation the validator checks against the pack |
| **Key storage** | A key lives only in the browser tab, or is saved encrypted on the server (AES-GCM, master key held in function secrets) |
| **Privacy** | Candidate PII is scrubbed before any AI call; candidate names sit behind a per-member permission in an encrypted store; data masking for screen sharing |
| **Server jobs** | MCP server and nightly benchmark job on Vercel; email notifications through Resend |
| **Testing** | 10,700+ Jest tests, plus CI audits for styling, legacy imports, routes, tenant isolation, and "every number opens its rows" |
| **Mobile** | Responsive from 360px; 44px touch targets; bottom tab bar and phone card layouts for tables |

## Architecture

See [`architecture/SYSTEM_OVERVIEW.md`](architecture/SYSTEM_OVERVIEW.md) for the full picture.

**Data Flow:**
```
Greenhouse (Harvest API) ──scheduled sync──▶ Supabase Postgres (RLS)
CSV / Excel export ───────parser──────────▶        │
                                                   ▼
                       Browser: keyset-paged load + IndexedDB cache
                                                   │
                                                   ▼
                        Enrichment (stage entry, credit, sourcing)
                                                   │
                         Metrics Workers ──▶ Dashboard pages + evidence drawer
                                                   │
                         Fact packs ──▶ Ask PlatoVue / Claude connector (MCP)
```

**Key Design Decisions:**
- **Data truth policy** — no fabricated timestamps. Missing data stays `null` and shows as "–", never `0` or today's date.
- **Every number opens its rows** — each tile, bar, row and cell carries the ids it counted; a CI audit fails any number without them.
- **One counting rule per concept** — held interviews, stage entry, recruiter credit and sourcing each have one shared rule, used by the app, the Workers, the MCP server and the benchmark job alike.
- **Deterministic fallback** — every AI surface still answers without a key, from rule-based analysis of the same fact pack.
- **Admin-owned definitions** — admins map ATS stages and interview steps to the funnel; the app asks them, in the app and by email, when a step is unmapped.

## Domain Model

The type system is in [`types/`](types/). Key entities:

- **Requisition** — an open role with metadata (function, level, HM, recruiter, dates, SLA)
- **Candidate** — a person in a pipeline, with stage history and disposition
- **Event** — a timestamped stage transition, interview or scorecard (applied, screened, interviewed, offered, hired/rejected/withdrew)
- **CanonicalStage** — `LEAD → APPLIED → SCREEN → HM_SCREEN → ONSITE → FINAL → OFFER → HIRED | REJECTED | WITHDREW`

The files in `types/` and `interfaces/` are a February 2026 snapshot; the model has grown since (interview sittings, offers, outreach, benchmarks), as the changelog describes.

## Test Strategy

See [`test-patterns/TESTING_PHILOSOPHY.md`](test-patterns/TESTING_PHILOSOPHY.md).

Three layers:
1. **Invariant tests** — mathematical properties that must hold regardless of data shape (e.g., hires <= offers, conversion rates in [0,1])
2. **Contract tests** — UI components receive the exact props the service layer promises
3. **Fixture-based factories** — realistic test data generators that produce valid entity graphs

Plus drift tests that keep the app honest with itself: the help center's links and articles against the route table, server parity tests that prove the MCP server counts the same way the app does, and a tenant-isolation suite run against Postgres.

## Screenshots

From demo data. No real candidate or company data is shown.

| Command Center | Data Health | HM Friction |
|:-:|:-:|:-:|
| ![Command Center](screenshots/command-center.png) | ![Data Health](screenshots/data-health.png) | ![HM Friction](screenshots/hm-friction.png) |

| Capacity Planning | Help Center | Mobile |
|:-:|:-:|:-:|
| ![Capacity](screenshots/capacity-planning.png) | ![Help Center](screenshots/help-center.png) | ![Mobile](screenshots/mobile-responsive.png) |

## Progress

See [`CHANGELOG.md`](CHANGELOG.md) for updates.

**Current stats (October 2026):**
- 1,000+ source files
- 750 test files, 10,700+ tests
- 25 dashboard pages and 17 settings pages
- 117 database migrations, 13 Edge Functions
- 1,200+ commits since the first public snapshot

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
- Supabase (Postgres, Auth, Edge Functions, pg_cron)
- Vercel (hosting, serverless functions)
- date-fns, Recharts, Lucide icons
- Jest + React Testing Library, Playwright

---

*This is a solo portfolio project demonstrating full-stack product engineering, domain modeling, and AI integration in the recruiting analytics space.*
