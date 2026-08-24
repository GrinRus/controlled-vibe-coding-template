# Repository Readiness Report

Use this before the first non-trivial implementation slice in a new or newly adopted repository.
Base every claim on inspected repository evidence. Do not edit files during this pass.

## Status

`ready | ready_with_gaps | blocked`

- `ready`: the first slice, owner files, checks, and public evidence are known.
- `ready_with_gaps`: work can start, but named non-blocking gaps need follow-ups.
- `blocked`: a source-of-truth conflict or missing decision makes implementation unsafe.

## Project Map

- Purpose:
- Public entry point:
- Main implementation:
- Tests:
- Product or API contracts:
- Workflow instructions:

## Standard Validation

- Command:
- Required runtime/toolchain:
- Clean-checkout assumptions:

## Sources Of Truth

| Question | Owner file or system | Evidence |
| --- | --- | --- |
| Public behavior |  |  |
| Data or output format |  |  |
| Architecture decisions |  |  |
| Agent workflow |  |  |
| Validation commands |  |  |

## Tracked And Runtime Artifacts

- Files that must be committed:
- Generated files that must not be committed:
- Runtime reports directory:
- Historical evidence policy:

## Conflicts

- None, or list each conflicting source and the owner who must resolve it.

## Missing Information

- None, or list each gap and whether it blocks the first slice.

## Recommended First Slice

- Outcome:
- In scope:
- Out of scope:
- Acceptance criteria:
- Deterministic checks:
- Live E2E need:
- Optional quality gate decision:

## Human Decision

- `approve_first_slice | resolve_gaps | block`
- Reason:
