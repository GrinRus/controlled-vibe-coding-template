# Controlled Vibe Coding Workflow

This workflow keeps the creative speed of vibe coding while adding enough engineering structure to
accept the result with evidence.

## Choose The Control Level

Do not run every change through every gate.

| Level | Flow |
| --- | --- |
| Minimal | Goal -> boundaries -> scoped implementation -> deterministic checks -> human review. |
| Practical | Discovery/brief -> planning pass for non-trivial work -> bounded slice -> checks -> live E2E -> human acceptance. |
| Extended | Practical plus dependency graph, optional quality judge/report gate, durable skills or MCP, and a learning loop. |

Use Minimal for an obvious bug or small internal change. Use Practical for user-facing or multi-file
work. Add Extended pieces only when risk, repeated failures, or repository scale justify them.

## 1. Idea

Start with a loose product or engineering idea. Do not ask the SWE agent to implement it yet.

Capture:

- Problem to solve.
- Target user or caller.
- Desired outcome.
- Why now.
- Known non-goals.

## 2. LLM Discussion And Research

Use a chat model to explore the idea:

- possible implementations;
- user/API behavior;
- risks and trade-offs;
- prior art;
- acceptance criteria;
- open questions.

The output of this stage is not code. It is a structured feature brief.

## 3. Project Discovery Pack

For non-trivial product work, capture the product base before entering the repository:

- project purpose;
- market or prior-art research;
- user stories;
- stakeholder view;
- rough architecture;
- selected technologies;
- backlog base;
- acceptance and evidence sketch.

Use `docs/templates/project-discovery-pack.md` when the project is bigger than a small bug fix or
single-slice change.

## 4. Structured Brief

Fill `docs/templates/feature-brief.md`. A useful brief includes:

- problem statement;
- target scenario;
- constraints;
- non-goals;
- suspected affected areas;
- acceptance criteria;
- evidence expectations.

## 5. Backlog Dependency Graph

Turn user stories into a lightweight dependency graph when dependencies or queue changes are hard to
manage as a flat backlog. A small project may keep a simple ordered list.

Use `docs/templates/backlog-dependency-graph.md` to decide the next task. Normal priority can be
overridden by bugs, live E2E findings, quality regressions, or dependency blockers.

## 6. Repo Planning Pass

Move into the repository and ask the SWE agent to plan before editing.

The planning pass should:

- read repo instructions;
- inspect relevant docs/code/tests;
- identify the source of truth;
- find existing related work;
- decompose the feature into slices;
- select the first safe implementation slice;
- list checks and live E2E needs;
- ask blocking questions.

For the first non-trivial slice in a new or newly adopted repository, record the result with
`docs/templates/repository-readiness.md`. Its status is `ready`, `ready_with_gaps`, or `blocked` and
must cite the inspected owner files and validation commands.

Use Plan Mode, or an explicit no-edit planning request, for complex refactors, architecture risk,
multi-file changes, unclear acceptance, or repair loops. Choose the permission profile separately:
full access controls what the agent may touch, while Plan Mode controls whether it plans or edits.
A small fix may skip the planning pass, but broader permissions never replace scope and evidence.

## 7. Slice Decomposition

Do not hand large features to the agent as one diff. Split them into bounded delivery slices, such as:

- contract/docs slice;
- backend/runtime slice;
- CLI/API/UI exposure slice;
- tests/evidence slice;
- live E2E acceptance slice;
- cleanup/follow-up slice.

Use the smallest slice that leaves the repository in a coherent state.

## 8. Implementation

After plan approval, let the agent implement one slice.

The agent should:

- keep scope fixed;
- update docs/templates/code/tests together when behavior changes;
- avoid unrelated refactors;
- run checks;
- produce a concise summary and evidence.

The final report should explain what changed, where, why, why this approach, and what alternatives
were considered if relevant. Use `docs/templates/agent-final-report.md` for larger slices.

## 9. Deterministic Checks

Run checks before acceptance:

```bash
npm run check
```

Checks answer: "Is the repository technically consistent?"

They do not prove that the user scenario is good enough.

## 10. Live E2E Acceptance

For user-facing behavior, run a black-box acceptance scenario:

```bash
npm run live:e2e
```

The template command is a local black-box CLI acceptance run. A real project may replace it with a
deployed CLI, API, browser, or integration scenario. In every case, use public interfaces, record a
step journal, and write versioned evidence under `.agent-flow/`. Record Git/runtime provenance
without machine-local absolute paths or secrets.
The demo uses subprocess stdout and stderr only to evaluate assertions; its artifacts keep the
command, exit code, assertion outcomes, and fixed diagnostic summaries, not raw streams.

Keep execution trust separate from the observed result:

```text
run_health.status = pass + scenario_status = fail
  -> a trustworthy product or implementation failure

run_health.status = fail + scenario_status = not_evaluated
  -> the scenario has not been observed reliably; repair the environment and rerun
```

This answers: "Does the scenario work as a user would exercise it?"

## 11. Optional Quality Assessment

For a complex, risky, or repeatedly repaired slice, prepare an independent semantic assessment only
after checks, `scenario_status`, and `run_health.status` all pass:

```bash
npm run quality:prepare -- --brief docs/examples/feature-brief.example.md
```

The command writes a request with evidence refs and an expected report path. A read-only SWE-agent
then uses `.agents/skills/quality-assessment/SKILL.md` to inspect the brief, code, tests, diff, and
live report. Validate its JSON and render the human summary with:

```bash
npm run quality:assess -- --report .agent-flow/reports/quality-assessment-<timestamp>.json
```

The skill-agent can answer:

- Did the implementation solve the original brief?
- Is it complete enough?
- Is it maintainable?
- Are tests and evidence adequate?
- Are there security, performance, or regression risks?

The script checks the report contract, evidence refs, and gate policy. It does not invent the quality
verdict. Missing evidence becomes `not_evaluated`, not an automatic pass.

This judge is a development-quality aid, not an automatic approval and not the product's own eval
or harness.

## 12. Human Acceptance

Accept the work from evidence, not vibes:

- feature brief;
- plan;
- diff summary;
- deterministic check output;
- live E2E report;
- quality assessment, if the optional gate was used;
- known limitations and follow-ups.

Request repair when existing behavior breaks, the implementation harms project quality, live E2E
exposes a real product gap, or the agent claims a fix that the evidence does not support.

Use `docs/templates/acceptance-report.md` when the decision needs a durable record of scope, code
version, working-tree state, checks, public observations, run health, and accepted follow-ups.

Create a follow-up when the idea is useful but does not block the approved slice.

## 13. Learning Loop

After acceptance:

- add follow-up slices;
- update `AGENTS.md` when the agent repeatedly misses repo rules;
- create or refine skills for repeated workflows;
- improve templates when humans keep asking the same clarifying questions.

For ongoing backlog work, wrap the per-slice flow in an outer loop:

```text
next task -> plan when needed -> implement -> accept -> commit -> next task
```

Bugs, regressions, and live E2E findings override the normal queue. A new idea that does not block
the approved slice becomes a follow-up instead of widening current scope.

## Development Acceptance Versus Product Evaluation

The workflow above accepts a change produced by a SWE agent. A product-specific eval or harness
answers a different question about the product itself. Keep those contracts separate. For example,
a search product may have relevance benchmarks while this workflow checks whether the agent changed
the search implementation correctly. Product-eval results may be evidence, but they do not replace
repo checks, public-surface acceptance, or the human decision.

## Adoption Levels

Use the smallest level that lets you accept work with evidence.

| Level | Use When | Required Pieces |
| --- | --- | --- |
| Minimal | A small, obvious change needs bounded execution. | Goal, explicit boundaries, scoped request, deterministic checks, human review. |
| Practical | A repo has recurring or user-facing feature work. | Brief, planning for non-trivial work, bounded slice, live E2E, ignored evidence, human acceptance. |
| Extended | A large repo or risky workflow needs durable operations. | Optional dependency graph, quality judge/report gate, skills, MCP, memory, browser/GitHub context, custom validators. |

Do not start at Extended unless the flow already works manually. Tooling should close a specific
gap, not compensate for an unclear process.
