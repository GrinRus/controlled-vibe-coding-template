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
- If run health failed, record the scenario as `not_evaluated`, not as a product failure.

## Provenance

- Report schema version:
- Git commit, or explicit unavailable status:
- Working tree: clean | dirty | unavailable
- Runtime version, platform, and architecture:
- Started and finished timestamps:

Do not record secrets, credentials, or machine-local absolute paths.
Use a command or step description that can be published without exposing credentials. Keep raw
process output and exception messages out of saved reports. Record the observed exit or result,
named assertions, and a short diagnostic summary instead.

The stock CLI report uses `run_public_cli` and `inspect_user_visible_output` journal entries. The
validator checks the recorded public command against `LIVE_CLI_COMMAND`, and checks that exit code,
timestamps, run health, scenario status, and named assertions agree. Healthy runs must include
every check in `LIVE_CLI_ASSERTIONS`; an exit code alone does not prove user-visible behavior. An
unhealthy run has an unobserved exit code (`null`) and no evaluated assertions. If you replace the
runner with a different public surface, adapt the command, journal and required checks together.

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
