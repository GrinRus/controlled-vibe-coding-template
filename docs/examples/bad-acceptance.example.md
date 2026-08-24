# Bad Acceptance Example

This example shows why a green technical check is not enough to accept a SWE-agent result.

## Bad Acceptance

```text
Agent: Implemented repeatable brief flags. Tests pass.
Human: Accepted.
```

## What Was Missed

The repository can be technically consistent while the approved scenario is still unproven.

Example:

```text
npm run check -> pass
manual review -> generated brief does not include custom non-goals
live E2E -> not run
quality assessment -> not run
```

This accepts the agent summary instead of the result.

## Controlled Acceptance

Run the Practical evidence layers separately:

```bash
npm run check
npm run live:e2e
```

For a complex or risky slice, optionally add `npm run quality:prepare`, the read-only skill, and
`npm run quality:assess -- --report <expected_report_ref>`.

Then review the evidence package:

```text
checks -> pass
live E2E -> pass through public CLI
run health -> trusted
optional quality assessment -> pass
human decision -> accepted S1
```

## Repair Decision

If live E2E fails because the public CLI output misses a custom non-goal:

```text
Decision: request repair.
Owner: implementation.
Repair: fix public CLI behavior and rerun check and live E2E; rerun the optional judge flow if it was
part of the approved evidence plan.
```

If live E2E passes but quality assessment fails on test adequacy:

```text
Decision: request repair.
Owner: implementation/tests.
Repair: add focused coverage for repeated flags, then rerun the full evidence loop.
```

If a useful next idea appears, record it as a follow-up instead of widening the accepted slice.
