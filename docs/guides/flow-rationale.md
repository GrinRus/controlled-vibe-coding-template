# Flow Rationale

This template is built around one portable idea: keep the early creative work loose, then move the
SWE agent into a repository-native flow with explicit scope and evidence.

## Control Levels

```text
Minimal:
goal -> boundaries -> scoped implementation -> checks -> human review

Practical:
discovery/brief -> planning pass for non-trivial work -> bounded slice
  -> implementation -> checks -> local black-box acceptance -> human acceptance

Extended:
Practical + optional dependency graph, quality request/read-only judge/report gate,
  durable skills or MCP, and learning loop
```

## Why These Steps Exist

| Step | Why It Exists | Output |
| --- | --- | --- |
| Idea | Keep exploration cheap before code changes exist. | Loose product or engineering intent. |
| LLM discussion | Explore behavior, trade-offs, risks, and open questions. | Discussion summary. |
| Structured brief | Turn the idea into a minimum task contract. | Brief with constraints, non-goals, acceptance, and evidence. |
| Repo planning pass | Force the agent to read local rules and code before editing. | Planning response with affected areas and slices. |
| Bounded slice | Avoid handing the agent an unbounded feature. | One approved implementation slice. |
| Implementation | Let the agent make the scoped change. | Diff, docs/tests updates, implementation summary. |
| Deterministic checks | Prove the repository is technically consistent. | Lint, tests, build, typecheck, or equivalent. |
| Local black-box acceptance | Prove the demo scenario through a public path and record run health separately. | CLI observation and step journal. |
| Optional quality assessment | For risky work, let a read-only skill-agent judge outcome quality from durable evidence. | Dimension-by-dimension JSON report. |
| Optional report gate | Validate report identity, evidence refs, statuses, and follow-up policy. | Validated JSON plus markdown summary. |
| Human acceptance | Accept the evidence package, not just the diff. | Accept, repair, or create follow-ups. |
| Learning loop | Move repeated failures into durable repo guidance. | Updated instructions, skills, templates, or checks. |

## Gate Separation

The acceptance layers answer different questions:

| Layer | Question | Typical Evidence |
| --- | --- | --- |
| Deterministic checks | Is the repo still technically consistent? | Test/build/typecheck output. |
| Live E2E acceptance | Does the scenario work through the public surface? | CLI/API/browser step journal. |
| Skill-agent assessment | Is the implementation acceptable for the approved slice? | Traceability, completeness, maintainability, risk review. |
| Report gate | Is the verdict structurally valid and evidence-grounded? | Contract and local-ref validation. |

Do not collapse the layers you use into one green status. A passing test suite can miss a broken user
scenario. A passing live run can still hide weak design or missing regression coverage. A quality
review cannot rescue an untrustworthy run.

The first two layers plus human review form the Practical acceptance path. The skill-agent and
report gate are additional evidence when complexity or risk justifies them.

## Development Acceptance Is Not Product Evaluation

These gates evaluate a change made by a SWE agent. They do not define the product's own eval or
harness. A model-backed product, search engine, recommender, or other quality-sensitive system may
have separate datasets, scorers, and release thresholds. Keep those product contracts independent
and attach their results to the development evidence only when the slice affects them.

## Adoption Principle

Start with the smallest flow that can produce trustworthy evidence:

- Minimal: goal, boundaries, scoped implementation, deterministic checks, human review.
- Practical: add a brief, planning for non-trivial work, a bounded slice, live E2E, and ignored evidence output.
- Extended: add dependency graphs, quality judging, durable skills, memory, browser, GitHub, or documentation tools only when they close a specific gap.

The template demonstrates the Extended quality path, but adopters do not need to make it mandatory.
Its portable baseline is Minimal or Practical, selected by change risk.
