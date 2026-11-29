# First Feature Checklist

Use this checklist during the first working hour after cloning or copying the template. The time
boxes are an illustrative route, not a measured setup-time promise.

The goal is not to build a large feature. The goal is to prove that one small slice can move from
idea to accepted evidence.

## 0-10 Minutes: Verify The Baseline

Run the template from the repository root:

```bash
npm run demo
npm run check
```

Expected result:

- the demo prints a markdown feature brief;
- `npm run check` passes;
- no runtime reports are committed.

If this fails, fix the baseline before asking a SWE agent to implement anything.

## 10-20 Minutes: Create Or Select A Feature Brief

Start from one small idea. For the template demo, use:

```text
Improve the template brief generator so the CLI accepts explicit constraints and non-goals. Use a
saved-search feature only as the content of the generated brief.
```

Use `docs/templates/feature-brief.md` or adapt `docs/examples/feature-brief.example.md`.

For a real project, do not start from the brief alone if the product direction is still unclear.
Use `docs/templates/project-discovery-pack.md` first to capture project purpose, prior art, user
stories, rough architecture, selected technologies, and acceptance/evidence expectations.

The brief must name:

- the user or caller;
- the desired outcome;
- the first visible scenario;
- the scope boundary;
- acceptance criteria;
- expected evidence.

## 20-30 Minutes: Ask For A Planning Pass

Ask the SWE agent to plan before implementation for any non-trivial feature:

```text
Read AGENTS.md and WORKFLOW.md.
Use this feature brief: <paste or link brief>.
Do not edit files yet.

Return:
- affected areas;
- proposed slices;
- first slice plan;
- why the first slice is safe;
- deterministic checks;
- live E2E needs;
- whether an optional quality assessment is justified, and its dimensions if so;
- blocking questions.
```

Expected result:

- the plan names real files and commands;
- the first slice is small enough to review;
- out-of-scope work is moved to follow-ups;
- live E2E is described through a public surface.

For a new or newly adopted repository, record `ready`, `ready_with_gaps`, or `blocked` with
`docs/templates/repository-readiness.md` before approving the first slice.

## 30-40 Minutes: Approve One Slice

Approve exactly one slice.

For the template demo:

```text
S1: CLI accepts repeated --constraint and --non-goal flags and renders them in the generated brief.
```

Reject or revise the plan if it adds a dashboard, storage, sharing, permissions, or unrelated
architecture.

## 40-55 Minutes: Implement And Collect Evidence

Ask the agent to implement only the approved slice.

Practical evidence:

```bash
npm run check
npm run live:e2e
```

For a complex or risky slice, add the optional Extended quality gate:

```bash
npm run quality:prepare
# read expected_report_ref from the request and invoke the quality-assessment skill
npm run quality:assess -- --report <expected_report_ref>
```

Expected result:

- deterministic checks pass;
- local black-box CLI acceptance writes a report under `.agent-flow/reports/`;
- when used, quality prepare writes a judge request and the skill-agent/report gate add semantic evidence;
- the final answer explains what changed, why, and why those files were touched.

## 55-60 Minutes: Accept, Repair, Or Create Follow-Ups

Use the evidence package:

- accept if the approved slice is complete and evidence is trustworthy;
- request repair if checks, live E2E, run health, an optional quality assessment, existing behavior, or project
  quality show a blocker;
- create follow-up slices for valuable next work that does not block the approved slice.

Use `docs/templates/acceptance-report.md` when the decision needs a durable versioned record.

Do not merge new ideas into the current slice just because they were discovered during review.
