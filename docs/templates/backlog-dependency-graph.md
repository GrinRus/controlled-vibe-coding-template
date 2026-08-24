# Backlog Dependency Graph Template

Use this to turn user stories into a practical task graph.

The graph is not a rigid project-management system. It is an optional formalization for work whose
dependencies or priority overrides no longer fit a flat backlog. Keep a simple ordered list when it
is enough.

## Inputs

- Discovery pack:
- Feature brief:
- User stories:
- Current blockers:

## User Story To Task Graph

| Task ID | User story | Depends on | Public surface | Evidence needed | Status |
| --- | --- | --- | --- | --- | --- |
| T1 |  |  |  |  | queued |

## Priority Override Rules

Normal priority can be overridden when:

- a bug breaks existing behavior;
- live E2E finds a product or UX failure;
- quality assessment finds a regression or unacceptable implementation quality;
- a dependency blocks the current planned slice.

When an override happens, record why it preempts the normal queue.

## Next Task Selection

Selected task:

Why this task is next:

- Dependency reason:
- User value reason:
- Risk reason:
- Evidence needed:

## Slice Boundary

In scope:

- 

Out of scope:

- 

Follow-ups:

- 

## Human Review Notes

- Does this task preserve existing behavior?
- Does it improve or at least preserve project quality?
- Does it require a planning pass before edits, independent of the permission profile?
- Does it require human approval for architecture, release, product direction, or source-of-truth docs?
