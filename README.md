# Controlled Vibe Coding Template

This repository is a portable starting point for working with SWE agents without turning
development into unbounded prompt-driven coding.

Use the smallest level that matches the risk of the change:

```text
Minimal:
goal -> boundaries -> scoped implementation -> checks -> human review

Practical:
discovery/brief -> planning pass for non-trivial work -> bounded slice
  -> checks -> local black-box acceptance -> human acceptance

Extended:
Practical + optional dependency graph, quality request/read-only LLM judge/report gate,
  durable skills or MCP, and learning loop
```

Planning behavior and permission profiles are independent. A full-access agent may still be asked
to plan without edits, while a small and obvious change may skip a separate planning pass.

## What This Template Provides

- `AGENTS.md` with repo-level operating rules for coding agents.
- `WORKFLOW.md` with the feature lifecycle.
- `docs/guides/adoption-guide.md` with step-by-step setup for new and existing repositories.
- `docs/checklists/first-feature.md` with a first-hour route for proving the flow on one slice.
- `docs/guides/flow-rationale.md` with the reasoning behind the flow and acceptance gates.
- `docs/guides/ci.md` with CI versus human acceptance guidance.
- `.agents/skills/**` with repo-local workflows for planning, navigation, live E2E, and quality judging.
- `docs/templates/**` with copyable prompts, repository-readiness, and acceptance-report templates.
- `docs/examples/**` with a reproducible first-feature rollout.
- `docs/tools/mcp-and-skills-catalog.md` with tool selection guidance.
- A dependency-free Node.js demo CLI used by the sample live E2E and quality assessment scripts.

## Requirements

- Node.js 22 or newer.
- No npm dependencies are required for the baseline demo.

The repository pins Node.js 22 in `.node-version`. GitHub Actions runs the same deterministic checks
and public CLI scenario, then uploads the ignored live report as a short-lived workflow artifact.

## Quick Start

```bash
npm run check
npm run live:e2e
```

Review the public CLI output and make the human acceptance decision. For a complex or risky slice,
add the optional semantic quality gate:

```bash
npm run quality:prepare
```

Then ask a SWE-agent to use the `quality-assessment` skill. It writes the JSON path named by the
request. Validate and render it with:

```bash
npm run quality:assess -- --report .agent-flow/reports/quality-assessment-<timestamp>.json
```

Runtime evidence is written to `.agent-flow/`, which is intentionally ignored by git. The judge is a
skill-agent in the current agent environment; the Node.js scripts do not call an external model API.

## Demo Flow

The implemented feature belongs to the template: its brief generator accepts explicit constraints
and non-goals. A saved-search feature is only the content passed through that generator; this repo
does not implement a saved-search product:

```bash
npm run demo
```

Expected output includes a markdown feature brief with sections such as:

```text
## Constraints
- Keep the first slice local

## Non-Goals
- Do not add sharing
```

The acceptance scripts then exercise the same public CLI path:

- `npm run check` proves the template files and tests are consistent.
- `npm run live:e2e` writes a versioned local black-box CLI observation with separate scenario and
  run-health status plus Git/runtime provenance.
- For complex or risky slices, `npm run quality:prepare` writes an evidence-grounded judge request.
- The optional `quality-assessment` skill writes the semantic JSON verdict.
- `npm run quality:assess -- --report <path>` validates that verdict and renders markdown for human review.

An unhealthy run records `scenario_status: not_evaluated`; it does not claim that the product
scenario failed. Quality preparation requires both `run_health.status: pass` and
`scenario_status: pass`.

For the first working hour, follow `docs/checklists/first-feature.md`. For a complete acceptance
artifact, see `docs/examples/evidence-package.example.md`.

## Adopt This In An Existing Repository

1. Copy `AGENTS.md` and adapt the commands, source layout, and done definition.
2. Copy `WORKFLOW.md` and remove stages that are too heavy for your project.
3. Copy `docs/templates/**` and tune the language to your product and team.
4. Copy `.agents/skills/**` only if your agent environment supports repo-local skills.
5. Map equivalent checks and public scenarios. Add the quality request rubric and judge skill only
   when an independent semantic review is worth its cost.
6. Keep runtime reports, temporary agent state, and generated evidence out of source control.

Start with Minimal or Practical. Add the judge, MCP servers, memory, custom validators, and deeper
live E2E only after the baseline loop is stable and a concrete gap justifies them.

## Development Acceptance Versus Product Evaluation

This template evaluates a SWE agent's change: did the approved slice remain bounded, work through a
public surface, and provide trustworthy evidence? That development-acceptance flow is separate from
the product's own eval or harness. If the product evaluates model quality, search relevance, fraud
detection, recommendations, or another domain outcome, keep that product evaluation as its own
contract and include its result as evidence when relevant.

For a step-by-step rollout, see `docs/guides/adoption-guide.md`.

For the reasoning behind the template flow, see `docs/guides/flow-rationale.md`.
