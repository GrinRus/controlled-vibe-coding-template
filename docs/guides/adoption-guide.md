# Adoption Guide

This guide shows how to add the controlled vibe coding flow to a new or existing repository.

If you are starting from the template, use `docs/checklists/first-feature.md` as the first-hour
checklist. This guide explains the setup choices behind that route.

Prerequisites: one real repository check, one small task with a clear boundary, and a person who can
accept the result. At the end, the repository should support either a Minimal flow (scoped change,
checks, human review) or a Practical flow (brief, planning, slice, live E2E, human acceptance).

## Option A: New Repository

1. Start from this template.
2. Replace the demo app in `src/**` and `test/**` with your product code.
3. Update `AGENTS.md`:
   - project map;
   - build/test commands;
   - forbidden actions;
   - done definition;
   - runtime output paths.
4. Update `WORKFLOW.md` only if your project needs a lighter or stricter flow.
5. Keep the templates:
   - `docs/templates/feature-brief.md`;
   - `docs/templates/planning-request.md`;
   - `docs/templates/implementation-request.md`;
   - `docs/templates/live-e2e-scenario.md`;
   - `docs/templates/quality-assessment.md`.
6. Replace `scripts/check.mjs` with your real deterministic checks.
7. Replace `scripts/live-e2e.mjs` with one black-box user scenario.
8. Run the Practical loop:

   ```bash
   npm run check
   npm run live:e2e
   ```

9. For a complex or risky slice, add the optional quality gate:

   ```bash
   npm run quality:prepare
   # read expected_report_ref from the request and invoke the quality-assessment skill
   npm run quality:assess -- --report <expected_report_ref>
   ```

10. Only then add optional MCP servers or memory tools.

Expected first milestone: one small feature can move from brief to human acceptance with passing
deterministic checks and live E2E evidence. The independent judge is additional evidence when used.

## Option B: Existing Repository

1. Add `AGENTS.md` at the repo root.
2. Add or adapt `WORKFLOW.md`.
3. Add `docs/templates/**`.
4. Add `.agent-flow/` to `.gitignore`.
5. Run a no-edit repository-readiness pass with `docs/templates/repository-readiness.md` before the
   first non-trivial implementation slice.
6. Map existing commands to the acceptance layers you need:

   | Layer | Existing command examples | Purpose |
   | --- | --- | --- |
   | Deterministic checks | lint, test, build, typecheck | Prove the repo is technically consistent. |
   | Live E2E | Playwright, CLI smoke test, API scenario | Prove the user-facing scenario works. |
   | Optional quality assessment | review script, evaluator, checklist | Add an independent semantic review for risky work. |

7. Add repo-local skills only after the workflow is clear:
   - `repo-navigation` first;
   - `feature-planning` next;
   - `live-e2e-acceptance` when you have a stable scenario;
   - `quality-assessment` when the agent can inspect durable evidence without editing the result.
8. Add MCP tools only for real gaps:
   - codebase memory for large repos;
   - Context7 for current library docs;
   - Playwright or Chrome DevTools for browser flows;
   - GitHub MCP for issue/PR context.

If the existing repository already has a backlog or issue tracker, do not replace it on day one.
Map its existing work unit to a bounded slice and use this template only for handoff, planning, and
acceptance.

## First Feature Rollout

Use a small feature to validate the process. The example under `docs/examples/**` uses a
saved-search brief as the content, but implements a real template-native CLI improvement:
repeatable `--constraint` and `--non-goal` flags.

Start by running the demo from the template root:

```bash
npm run demo
```

The output should be a markdown feature brief. Check that it includes the explicit constraints and
non-goals passed by the demo command. Then run the Practical acceptance loop:

```bash
npm run check
npm run live:e2e
```

The live runner writes runtime JSON under `.agent-flow/reports/`. For the optional quality gate, run
`npm run quality:prepare`, read `expected_report_ref` from the generated request, invoke the skill,
then pass that exact path to `npm run quality:assess -- --report <expected_report_ref>`. The directory
is runtime evidence, not source material, and stays ignored.

1. Discuss the feature idea with an LLM.
2. Fill `docs/templates/feature-brief.md` or start from `docs/examples/feature-brief.example.md`.
3. Ask the SWE agent to plan using `docs/templates/planning-request.md`.
4. Compare the answer with `docs/examples/planning-response.example.md`.
5. Review the plan and choose the first slice.
6. Ask the agent to implement using `docs/templates/implementation-request.md`.
7. Run deterministic checks.
8. Run live E2E if the slice affects user-facing behavior.
9. If risk justifies it, prepare a quality request and invoke the read-only quality judge skill.
10. Accept, repair, or create follow-up slices from the evidence actually collected. Use
    `docs/templates/acceptance-report.md` when the decision needs a durable record.

Use `docs/examples/evidence-package.example.md` as the shape of the final review artifact. If review
finds useful work that should not block the approved slice, record it with
`docs/templates/follow-up-slice.md`.

## Example SWE-Agent Planning Prompt

```text
Use the repository workflow.
Do not edit files yet.

Read AGENTS.md and WORKFLOW.md, then use this feature brief:
<paste brief>

Return:
- affected areas;
- proposed slices;
- first slice plan;
- why the first slice is safe;
- deterministic checks;
- live E2E scenario;
- whether an optional quality assessment is justified, and its dimensions if so;
- blocking questions.
```

## Example Implementation Prompt

```text
Implement only the first approved slice.

Constraints:
- Do not widen scope.
- Keep unrelated refactors out.
- Update docs/tests/templates when behavior changes.
- Run the relevant checks.
- If live E2E is required, run it or explain the blocker.

Final response must include:
- changed files;
- checks run;
- live E2E status;
- quality assessment status, if the optional gate was used;
- follow-ups.
```

## MCP Adoption Rule

Do not add MCP tools because they are interesting. Add them when the flow has a specific gap:

- The agent cannot reliably find relevant code.
- The agent needs current external documentation.
- The acceptance path needs a browser.
- PR/issue context is required.
- Repeated knowledge should become durable memory.

Start read-only, then widen permissions only after the workflow is stable.

## Public Surface Rule

Live E2E must use the public surface that the user or caller uses:

| Surface | Good scenario | Avoid |
| --- | --- | --- |
| CLI | Run the public command and inspect stdout/stderr. | Import internal helpers directly. |
| Web | Use browser interactions and visible UI state. | Set private component state from the test. |
| API | Call documented endpoints. | Call private service functions as shortcuts. |

This keeps live E2E as acceptance evidence instead of a second unit test. For CI placement and
manual acceptance guidance, see `docs/guides/ci.md`.

## Flow Rationale

The template keeps one portable Practical flow:

```text
brief -> planning pass -> bounded slice -> checks -> live E2E -> human acceptance
```

Use the brief as the task contract, a planning pass as the repo-reading step, the slice as the scope
boundary, deterministic checks as the technical gate, live E2E as user-scenario evidence, and the
human decision as the final gate. Add the quality judge as an independent semantic review for
complex or risky slices. Plan Mode and permission profiles are independent controls.

This development-acceptance flow evaluates the SWE agent's change. A product-specific eval or
harness remains a separate contract and may contribute evidence without replacing these gates.

For the reasoning behind these gates, read `docs/guides/flow-rationale.md`.
