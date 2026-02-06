# Redaction Notes

These type files are published from a private implementation repo. The interfaces, enums, and type aliases are intact. The following categories of content have been redacted:

## What Was Removed

### Default Configuration Objects
Hardcoded threshold values, benchmark configurations, and default settings that encode business logic:
- `DEFAULT_PIPELINE_BENCHMARKS` — stage-level SLA targets and pass rate thresholds
- `DEFAULT_HYGIENE_SETTINGS` — day thresholds for zombie/stalled/ghost detection
- `DEFAULT_SLA_POLICIES` — per-stage SLA hours and owner assignments
- `DEFAULT_AI_CONFIG` — default provider, model, and parameter settings
- `CAPACITY_CONSTANTS` — utilization thresholds, fit scoring weights, aging multipliers
- `ORACLE_CAPACITY_CONSTANTS` — inference thresholds and confidence levels
- `ORACLE_GLOBAL_CAPACITY_PRIORS` — throughput priors for capacity modeling
- `SLA_THRESHOLDS` — minimum sample sizes and coverage requirements
- `PAYLOAD_LIMITS` — copilot payload size constraints
- `INITIAL_KEY_STATE` / `INITIAL_VAULT_STATE` — initial state objects

### Business Logic Functions
Functions that encode threshold interpretation or scoring logic:
- `getPerformanceStatus()` — maps actual vs target to status labels
- `getLoadStatus()` — maps utilization to load status
- `getFitLabel()` — maps fit scores to labels
- `calculateConfidence()` — maps sample sizes to confidence levels

### Prompt Templates & Copy
AI prompt engineering and product copy:
- `AI_WRITING_GUIDELINES` — system prompt writing style rules
- `COPILOT_MODE_PROMPTS` — per-mode system prompts for the AI copilot
- `COPILOT_MODE_LABELS` — UI labels for copilot modes
- `SECTION_BLOCKED_COPY` — empty-state messaging for Command Center sections
- `PROVIDER_MODELS` — model catalog organization

### Stage/Owner Mappings
Process-level configuration:
- `STAGE_OWNER_MAP` — maps canonical stages to responsible owner types

## Why

These values represent product decisions, competitive positioning, and internal process rules. The type system (interfaces, enums, type aliases) demonstrates domain modeling and engineering patterns without exposing the specific business rules that configure the system.

## What Remains

- All TypeScript interfaces and their field types
- All enums with their values
- All type aliases
- JSDoc comments describing field semantics
- Import relationships between type files
- Structural patterns (generics, extends, union types)
