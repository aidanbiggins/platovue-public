# Changelog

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
