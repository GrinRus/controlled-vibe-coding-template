# Live E2E Scenario

Use this when a feature affects a user-facing or integration-facing flow.

## Scenario Name

Short name.

## Purpose

What user-visible outcome does this scenario prove?

Live E2E is acceptance evidence for the public scenario. It is not a replacement for deterministic
checks, and it does not decide implementation quality by itself.

## Public Surface

- CLI:
- Web:
- API:
- Other:

## Preconditions

- Required environment:
- Required fixture data:
- Required credentials or explicit note that none are needed:

## Steps

1. Step through the public surface.
2. Observe the result.
3. Capture evidence.

## Expected Results

- Expected result 1.
- Expected result 2.

## Run Health Checks

- Did the scenario run without environment/tooling failure?
- If it failed, who owns the failure: product, test harness, provider, environment, operator, or unknown?
- Is the run trustworthy enough to use for acceptance?

## Quality Assessment Inputs

- Feature brief:
- Deterministic check output:
- Live E2E report:
- Diff summary:
- Known limitations:

When the optional quality gate is used, the read-only quality-assessment skill uses this report as
evidence but makes a separate decision about traceability, completeness, maintainability, risk, and
evidence strength. The validator then checks the report contract; neither layer changes the factual
live observation.
