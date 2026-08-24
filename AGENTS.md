# AGENTS.md

This repository is a template for controlled vibe coding with SWE agents. The goal is to let users
start from a loose idea, discuss it with an LLM, then move into a repo-native workflow with bounded
scope, checks, live E2E acceptance, and human review. A read-only quality judge is an optional gate
for complex or risky slices.

## Read This First

- `README.md` for the repository purpose and quick start.
- `WORKFLOW.md` for the feature lifecycle.
- `docs/templates/feature-brief.md` before planning feature work.
- The nearest `AGENTS.md` if a subdirectory adds local rules.

## Repository Map

- `.agents/skills/**` - repo-local agent workflows.
- `docs/templates/**` - reusable handoff, planning, live E2E, and quality assessment templates.
- `docs/tools/**` - tool, MCP, and skill selection guidance.
- `src/**` - small demo CLI and library code.
- `scripts/**` - deterministic check, live E2E, and quality assessment scripts.
- `test/**` - Node.js test files.

## Commands

- `npm run check` - validate template structure and run tests.
- `npm test` - run Node.js tests.
- `npm run live:e2e` - run the local black-box CLI acceptance scenario.
- `npm run quality:prepare` - create a read-only judge request after checks and live E2E pass.
- `npm run quality:assess -- --report <path>` - validate a skill-authored report and render markdown.

## Working Rules

1. Classify the change before editing: docs, template, skill, script, demo code, or workflow.
2. For feature work, start from a feature brief or ask for the missing brief fields.
3. Use a planning pass before implementation when scope, files, or acceptance criteria are unclear.
4. Keep changes bounded to one slice of work. Put new findings into follow-ups.
5. Update docs, templates, skills, code, and tests together when the workflow contract changes.
6. Use public interfaces for live E2E acceptance. Do not bypass the user-facing path.
7. Separate deterministic checks from live E2E acceptance, optional quality assessment, and the
   final human decision.
8. Keep runtime output in `.agent-flow/`; do not commit it.
9. Do not add secrets, credentials, personal tokens, or machine-local paths to committed files.

## Done Means

- The intended slice is implemented.
- Relevant docs/templates/skills still match the behavior.
- `npm run check` passes.
- If the change affects a user-facing flow, live E2E passes and the human reviews the evidence.
- If the approved plan requires the optional quality gate, its report is validated and any blocking
  gap is repaired before acceptance.
- The final response includes what changed, what was checked, and known follow-ups.
