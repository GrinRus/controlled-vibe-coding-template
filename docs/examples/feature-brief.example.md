# Feature Brief Example

## Idea

Improve the template brief generator so its public CLI accepts explicit constraints and non-goals.

## Demo Content

Use a saved-search feature brief to demonstrate the generator. Saved searches are not the product
feature implemented by this slice.

## Problem Statement

The demo flow currently generates a useful brief, but users cannot pass feature-specific constraints
or non-goals through the public CLI.

## Target User Or Caller

Template adopter using the demo CLI.

## Desired Outcome

The CLI accepts repeated `--constraint` and `--non-goal` flags and renders them in the generated
brief.

## User Scenario

A template adopter runs the brief command for a saved-search idea, adds local-slice constraints and
sharing/persistence non-goals, then sees those fields in the output markdown.

## Constraints

- Keep the change limited to the template CLI and feature-brief generator.
- Keep flags repeatable.
- Preserve default constraints and non-goals when no flags are passed.

## Non-Goals

- Do not build a dashboard or saved-search product feature.
- Do not add server persistence, sharing, permissions, or storage.
- Do not add external npm dependencies.

## Suspected Affected Areas

- Docs: examples, adoption docs, flow rationale if needed.
- Code: `src/cli.mjs`, `src/feature-flow.mjs`.
- Tests: CLI/brief behavior tests.
- Public interfaces: `node src/cli.mjs brief`.

## Acceptance Criteria

- A user can pass more than one `--constraint` flag.
- A user can pass more than one `--non-goal` flag.
- Generated markdown includes the supplied constraints and non-goals.
- Existing behavior still works when those flags are omitted.

## Evidence Expectations

- Unit tests for explicit constraints and non-goals.
- Live E2E for the public CLI path.
- Optional quality assessment covering traceability, completeness, maintainability, and evidence
  strength when an independent review is required.

## Open Questions

- Should the CLI reject unknown flags? Yes, to keep handoffs deterministic.
- Should the template support config files now? No, keep it as a follow-up.

## First Slice Decision

Implement repeatable CLI flags only. Config files, richer schemas, and product-specific persistence
are follow-ups.
