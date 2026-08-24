---
name: feature-planning
description: Turn a feature idea or structured brief into a bounded SWE-agent implementation plan. Use before coding when a task needs slice decomposition, scope control, acceptance criteria, live E2E planning, or an optional quality review.
---

# Feature Planning

Use this skill before implementation.

## Inputs

Prefer a completed `docs/templates/feature-brief.md`. If the brief is missing, ask for the smallest
set of missing details needed to plan safely.

## Process

1. Read repo instructions and relevant source files.
2. Restate the user outcome and non-goals.
3. Identify affected docs, code, tests, public interfaces, and scripts.
4. Decompose the feature into bounded slices.
5. Pick the first slice that leaves the repository coherent.
6. Explain why the first slice is safe:
   - it has one outcome;
   - it avoids known non-goals;
   - it can be reviewed independently;
   - it has clear acceptance evidence.
7. Define deterministic checks for the slice.
8. Decide whether live E2E acceptance is required:
   - required for user-facing flows;
   - recommended for CLI/API behavior;
   - optional for internal-only docs or refactors.
9. Decide whether risk justifies the optional quality gate; if it does, define its dimensions.
10. Ask blocking questions only when implementation would otherwise be unsafe.

## Slice Shape

Each proposed slice should include:

- outcome;
- in-scope files or modules;
- out-of-scope items;
- acceptance criteria;
- checks;
- live E2E need;
- quality assessment decision and dimensions when applicable;
- why this slice is safe;
- follow-ups.

## Output

Return:

- context summary;
- proposed slices;
- first slice implementation plan;
- why the first slice is safe;
- checks and acceptance evidence;
- risks and open questions.
