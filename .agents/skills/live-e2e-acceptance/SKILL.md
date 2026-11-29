---
name: live-e2e-acceptance
description: Prepare, run, or assess black-box live E2E acceptance for SWE-agent work. Use when a feature affects user-facing CLI, web, API, or integration behavior and needs evidence beyond lint, tests, build, or green CI.
---

# Live E2E Acceptance

Use this skill when deterministic checks are not enough to accept a result.

## Principles

- Use public interfaces only.
- Treat live E2E as acceptance evidence, not as another unit test.
- Keep run health separate from implementation quality.
- Record a step journal that explains what happened.
- Write runtime evidence under `.agent-flow/`.
- Do not treat green CI as final acceptance for user-facing behavior.

## Process

1. Confirm the feature brief and target scenario.
2. Run deterministic checks first when practical.
3. Define the public surface: CLI, web, API, or integration.
4. Execute the scenario without private shortcuts.
5. Record:
   - command or interaction steps;
   - observed results; keep raw subprocess output and diagnostics out of saved artifacts;
   - assertions;
   - run health, including owner when failed;
   - `scenario_status: not_evaluated` when run health failed;
   - report schema version and Git/runtime provenance without machine-local absolute paths;
   - evidence refs.
6. Classify run health separately from result quality:
   - environment/tooling/provider/harness issues affect trust in the run;
   - product or implementation issues affect the accepted slice;
   - unknown ownership blocks acceptance until investigated.
   - never convert an unhealthy run into a factual product failure.
7. If the approved plan requires an independent quality review, prepare it separately after scenario
   and run health pass:
   - traceability to brief;
   - implementation completeness;
   - scenario correctness;
   - test adequacy;
   - maintainability;
   - security and performance risk;
   - evidence strength.
8. When that optional gate is used, invoke the read-only `quality-assessment` skill, validate its
   report, and keep the final human decision separate from the judge recommendation.
   Record the human decision with `docs/templates/acceptance-report.md` when a durable handoff is needed.

## Output

Return:

- live E2E status;
- report path or evidence summary;
- run-health owner if failed;
- quality assessment status, if requested by the approved plan;
- blocking gaps and follow-ups.
