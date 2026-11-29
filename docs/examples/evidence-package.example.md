# Evidence Package Example

This example shows the artifact a human reviews before accepting a SWE-agent slice.

Provenance: this is a sanitized template demo. The saved-search brief is input content; the
implemented feature is the brief-generator CLI behavior.

## Feature

Repeatable constraints and non-goals for generated feature briefs.

## Approved Slice

```text
S1: CLI accepts repeated --constraint and --non-goal flags and renders them in the generated brief.
```

## Brief Excerpt

Source: `docs/examples/feature-brief.example.md`

```text
Outcome:
The CLI accepts repeated --constraint and --non-goal flags and renders them in the generated brief.

Non-goals:
Do not build a dashboard or saved-search product feature.
Do not add server persistence, sharing, permissions, or storage.
```

## Plan Decision

Source: `docs/examples/planning-response.example.md`

- Approved first slice: `S1 repeatable brief flags`.
- Rejected scope: dashboard, storage, sharing, permissions.
- Required public evidence: CLI live E2E with custom constraints and non-goals.

## Implementation Summary

Source: `docs/examples/implementation-request.example.md`

- Parse repeated `--constraint <text>` flags.
- Parse repeated `--non-goal <text>` flags.
- Pass explicit lists into the existing brief builder.
- Preserve defaults when flags are omitted.
- Update tests and live E2E assertions for the public CLI behavior.

## Deterministic Checks

```text
npm run check -> pass
```

Decision:

```text
Repository consistency is proven for the known baseline checks.
```

## Live E2E

```text
npm run live:e2e -> pass
.agent-flow/reports/live-e2e-<timestamp>.json
```

The versioned report records the Git commit, working-tree state, runtime version/platform, separate
run health, and `scenario_status`. An unhealthy run uses `scenario_status: not_evaluated`; it is not
evidence of a product failure. The public CLI assertions also verify the order of every repeated
constraint and non-goal. The journal stores the recorded exit code and assertion results, not raw
subprocess output. Rerun the scenario if the report is incomplete or its statuses disagree.

Decision:

```text
The public CLI scenario renders custom constraints and non-goals.
```

## Optional Extended Quality Assessment

Tracked sanitized examples:

- `docs/examples/quality-assessment-request.example.json`
- `docs/examples/quality-assessment-report.example.json`
- `docs/examples/quality-assessment-summary.example.md`

```text
npm run quality:prepare -> assessment_requested
.agent-flow/reports/quality-assessment-request-<timestamp>.json
quality-assessment skill -> accept
npm run quality:assess -- --report <path> -> accepted
.agent-flow/reports/quality-assessment-<timestamp>.json
.agent-flow/reports/quality-assessment-<timestamp>.md
```

Decision when this optional gate is used:

```text
The skill-agent inspected the brief, implementation, tests, and local black-box CLI report. The
deterministic gate validated its evidence refs and report contract before human review.
```

## Human Decision

```text
Accepted S1.
```

For a durable decision, fill `docs/templates/acceptance-report.md` from the evidence above.

Reason:

- the diff stays inside the approved slice;
- checks and live E2E pass;
- the optional quality assessment also passes for this Extended demo;
- no rejected product scope was added;
- follow-ups are useful but not blockers.

## Follow-Ups

- S2: read brief fields from a markdown file.
- S3: add richer schema validation for generated briefs.
- S4: add a browser-based example only if the template needs a UI demo.
