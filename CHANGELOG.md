# Changelog

## 0.2.0

- Version live E2E and quality-assessment artifacts with schema version 1.
- Record Git and runtime provenance without machine-local absolute paths.
- Separate unhealthy runs from product failures with `scenario_status: not_evaluated`.
- Keep raw process output out of saved live reports and quality requests; reject incomplete or
  contradictory live evidence before assessment.
- Verify the order of repeated constraints and non-goals through the public CLI.
- Add repository-readiness and durable acceptance-report templates.
- Add a minimal GitHub Actions workflow for deterministic checks and public CLI evidence.

## 0.1.0

- Establish the dependency-free controlled vibe coding template baseline.
