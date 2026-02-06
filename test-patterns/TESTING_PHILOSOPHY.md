# Testing Philosophy

PlatoVue's test suite uses three complementary layers: **invariant tests**, **contract tests**, and **fixture-based factories**. Together they provide 1,900+ assertions across 92 test files, catching regressions at every level from raw metric computation to UI display logic.

---

## Layer 1: Invariant Tests

Invariant tests encode mathematical properties that must hold regardless of input data. They are organized into three rule categories:

- **NUM-\* (Numeric rules):** No computed metric may be `NaN`, `Infinity`, or negative where negative is nonsensical. Example: time-to-fill must be `null` or a non-negative number, never `NaN`.

- **REL-\* (Relational rules):** Metrics that represent ratios or rates must be bounded. Example: conversion rates must fall in `[0, 1]`. Hires can never exceed offers. Offer declines plus offer accepts cannot exceed total offers.

- **CC-\* (Structural/completeness rules):** Every output object must contain its required fields. Example: a recruiter summary must include `recruiter_id`, `total_reqs`, and `total_candidates` -- none may be `undefined`.

Invariant tests run against randomized and edge-case data to ensure the rules hold universally.

## Layer 2: Contract Tests

Contract tests verify that UI display logic matches service output. They work by independently re-implementing the display transformation (e.g., "if TTF < 45 days, show green") and testing that the engine output, when passed through the display logic, produces the expected result.

This catches drift between the metrics engine and the component layer. If a threshold changes in the engine but not in the UI, the contract test breaks.

Contract test files follow the naming convention `*UiContract.test.ts` or `*Correctness.test.ts`.

## Layer 3: Fixture-Based Factories

All test data flows through builder functions with `Partial<Entity>` overrides. A single `createRequisition()` factory provides sensible defaults (open status, reasonable dates, standard job family). Tests override only the fields they care about.

This pattern ensures:
- Tests are concise and focused on the behavior under test.
- Default values are defined once, not scattered across test files.
- Adding a new required field to an entity type only requires updating the factory, not every test.

Fixture factories live alongside the services they support, typically in `__tests__/` directories.

---

## Summary

| Layer | What it catches | File pattern |
|-------|----------------|--------------|
| Invariant | Math violations, impossible states | `*Invariants.test.ts` |
| Contract | UI/service drift, threshold mismatches | `*UiContract.test.ts`, `*Correctness.test.ts` |
| Fixture factory | (Supporting infrastructure) | `createEntity()` builders in test utils |

92 test files. 1,900+ assertions. Three layers of defense.
