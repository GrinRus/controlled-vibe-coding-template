# Acceptance Summary Example

Provenance: sanitized evidence from the template CLI demo, not a saved-search product case.

## Feature

Repeatable constraints and non-goals for generated feature briefs.

## Accepted Slice

S1 repeatable brief flags.

## Evidence Package

- Feature brief: `docs/examples/feature-brief.example.md`
- Planning response: `docs/examples/planning-response.example.md`
- Implementation request: `docs/examples/implementation-request.example.md`
- Deterministic checks: `npm run check` passed.
- Live E2E: the schema-v1 local black-box report recorded trustworthy Git/runtime provenance and the
  CLI rendered every custom constraint/non-goal in the supplied order.
- Optional Extended quality assessment: a read-only skill-agent wrote an evidence-grounded JSON verdict; the deterministic
  gate validated it and rendered markdown with no blocking gaps.
- Sanitized quality excerpt: `docs/examples/quality-assessment-summary.example.md`.
- Full evidence package: `docs/examples/evidence-package.example.md`

## Human Decision

Accepted.

## Follow-Ups

- Consider file-based brief input if CLI flags become too long.
- Consider a richer schema only after the simple brief flow is used in real projects.

## Why This Is Accepted

The first slice improves the template's real public interface without turning the starter kit into a
sample dashboard product. The checks prove repository consistency, live E2E proves the CLI scenario,
and the optional validated skill-agent assessment adds a human-readable independent review.
