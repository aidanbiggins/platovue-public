# Changelog

## 2026-10-11 — Eight months of progress

Since the first public snapshot: about 1,200 commits, from a CSV analytics tool to a live, multi-tenant product used with real Greenhouse data.

### Data and integrations
- **Live Greenhouse sync** — Harvest API sync on a 10-minute schedule (pg_cron → Edge Function), delta passes, interview bookings and scorecards, a daily deletion sweep, an hourly sweep for cancelled bookings, and a move to Harvest v3 with shadow parity checks
- **Juicebox connector** — sourcing outreach by week, on the Sourcers page, Command Center, the recruiter view and in AI answers
- **Admin data window** — each organization chooses how far back every device loads; candidate-scoped history so long-running applications stay whole
- **Fast loading** — keyset-paged reads (never offsets), a delta cache, snapshot-first paint, and every whole-dataset pass moved into Web Workers

### New pages
- **Open Req Status** with a page per role, scorecard votes and per-stage health marks
- **Leader View** — an org-chart-scoped view for executives, shareable as a login-free link
- **Interview Calendar**, **Interviewers** (load and owed scorecards), **Sourcers** (sourced vs referral vs inbound), **Productivity** (weekly activity against team goals), **Hiring Managers**
- **Funnel report**, **Hiring Blueprint**, **On-track plan**, **Starts**, and a hiring runway on the Command Center
- **Help Center** — 67 searchable articles; page articles share their text with each page's own help panel

### Counting the right things
- One rule for a held interview everywhere, including interviews recorded only by a scorecard and never booked; unbooked interview lengths estimated from the person's own median, else the organization's
- Admin-mapped interview steps: the app asks admins, in the app and by email, where an unmapped step should count
- Stage entry read from any event that moves a candidate into a stage; outcomes credited to the right recruiter; sourced credit only for real sourcing channels
- Hires dated by the ATS "mark as hired" event, expected hires from pending offers, and offer states that separate a candidate's decline from a company's rejection
- Hires can be split by exempt status or by job level

### AI
- **Ask PlatoVue** rebuilt as one assistant with two lanes (quick and deep). The model points at fact-pack values and the app draws them; every cited number is validated, and answers fall back to rule-based analysis when AI is off
- **Claude connector** — an MCP server with OAuth consent, scoped tools over cached fact packs, saved views and filters
- **AI mapping suggestions** for ATS stages, reviewed before they apply
- Help questions answered only from the help articles, citing them

### Trust and security
- Row-level security tightened across every table, views set to run as the caller, and a tenant-isolation test suite run against Postgres
- Candidate names behind a per-member permission (including an initials-only level) in an encrypted store
- "Every number opens its rows" enforced by a CI audit across the app
- Invite-only access, then self-serve sign-up with email

### Quality
- Test suite grew from 1,900 assertions to 10,700+ tests
- Whole-app UI/UX reviews (consistency, discoverability, mobile at 360px) run as audited waves, with screenshots before each release
- Cross-company benchmarks: opt-in, anonymous, aggregates only, built nightly

## 2026-02-06 — Initial Public Release

First public snapshot of PlatoVue architecture and domain models.

### Shipped Features (Private Repo)

- **Executive Command Center** — KPI scorecards with on-track/off-track verdicts, attention items, and one-click PDF exec briefs
- **Recruiter Diagnostics** — per-recruiter funnel conversion, TTF breakdown, stage velocity, bottleneck detection
- **Hiring Manager Friction** — Time Tax quantification, HM peer comparison, decision latency analysis
- **Data Hygiene** — zombie req detection (30+ days), ghost candidate detection (10+ days), stalled pipeline flagging
- **Capacity Planning** — workload modeling per recruiter, utilization scoring, rebalancing recommendations
- **AI Copilot ("So What?")** — BYOK multi-provider support (OpenAI, Anthropic, Google), structured JSON output with evidence citations, deterministic fallback mode
- **Source Effectiveness** — source-level conversion and quality analysis
- **Quality Metrics** — offer acceptance rates, decline analysis, pipeline quality scoring
- **Velocity Insights** — stage-level timing, SLA breach detection, bottleneck attribution
- **Data Import** — CSV parser supporting iCIMS, Greenhouse, Lever, Workday column formats with 40+ field mappings
- **Auth + Multi-Tenant** — Supabase Auth, org-scoped RLS, invite system
- **Zero-Knowledge Key Vault** — PBKDF2 + AES-GCM encrypted API key storage, cross-device sync
- **Mobile Responsive** — 360px minimum viewport, 44px touch targets, collapsible sidebar

### What's in This Repo

- Architecture documents (system overview, data model, AI integration, data hygiene, security)
- Redacted domain type definitions (10 files)
- Service interface contracts (5 files)
- Test pattern examples (invariant, fixture factory, UI contract)
- Design documents for 5 major features
- DDL-only database schema
