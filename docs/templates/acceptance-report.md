# Acceptance Report

Use this after implementation evidence exists. The implementation agent may prepare the factual
sections, but a human owns the final decision.

## Scope

- Approved slice:
- Implemented:
- Explicitly excluded:
- Follow-ups discovered:

## Version And Provenance

- Commit:
- Working tree: `clean | dirty | unavailable`
- Report schema version:
- Runtime version/platform:
- Evidence generated at:
- Code changed after evidence: `yes | no | unknown`

## Deterministic Checks

- Command:
- Exit code:
- Result: `pass | fail`
- Evidence:

## Public Scenario

- Public entry point:
- Input:
- Expected:
- Observed:
- Scenario status: `pass | fail | not_evaluated`
- Live report:

## Run Health

- Status: `pass | fail`
- Failure owner, if any:
- Environment/tooling notes:

An unhealthy run requires `scenario_status: not_evaluated`; it does not prove a product failure.

## Optional Quality Assessment

- Used: `yes | no`
- Request:
- Report:
- Decision:
- Blocking findings:

## Known Limitations

- None, or list limitations that are supported by evidence.

## Human Decision

`accept | accept_with_followups | request_repair | block`

Reason:

Accepted follow-ups:
