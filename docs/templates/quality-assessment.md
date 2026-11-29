# Quality Assessment

Use this optional Extended contract after deterministic checks and a healthy public scenario when a
complex, risky, or repeatedly repaired slice benefits from an independent semantic review. The
verdict is written by the read-only `quality-assessment` skill; the Node.js script validates its
shape and evidence refs.

Quality requests and reports use the same `schema_version` as the live evidence. Rerun the public
scenario if a report is from an older version or draft, incomplete, or internally contradictory.
The request records deterministic command status and exit code without copying raw process output.

## Commands

```bash
npm run quality:prepare -- --brief <approved-brief>
# invoke .agents/skills/quality-assessment/SKILL.md
npm run quality:assess -- --report <expected-report-path>
```

## Decisions

- `accept`: every required dimension passes with medium or strong evidence.
- `accept_with_followups`: only non-blocking warnings remain and every warning has a follow-up.
- `request_repair`: implementation quality failed or a high/blocker finding exists.
- `block`: run evidence is untrustworthy or a required dimension cannot be evaluated.

## Required Dimensions

| Dimension | Required Evidence |
| --- | --- |
| Traceability to brief | Brief criteria map to inspected behavior and scope. |
| Implementation correctness | Code behavior, edge cases, and error handling match the approved slice. |
| Implementation completeness | In-scope criteria are complete; unfinished work is explicit. |
| Scenario correctness | The public scenario passes without private shortcuts. |
| Test adequacy | Tests cover changed behavior and meaningful regressions. |
| Maintainability | The change follows local structure without avoidable complexity or temporary code. |
| Security risk | Secrets, permissions, injection, data, and unsafe writes are considered. |
| Performance/regression risk | Relevant latency, memory, cost, or regression risks are considered. |
| Evidence strength | Claims cite files, checks, and live reports actually inspected. |

Each dimension uses `pass`, `warn`, `fail`, or `not_evaluated` and evidence strength `strong`,
`medium`, `weak`, or `missing`. A warning requires an explicit follow-up. Weak, missing, or
not-evaluated evidence cannot pass the gate.

## Separation Contract

- Live observation records what happened through the public surface.
- Run health records whether the observation can be trusted.
- The skill-agent assesses implementation and outcome quality.
- The validator checks the report contract, evidence refs, and gate policy.
- A human makes the final acceptance decision.

Use the JSON shape documented in `.agents/skills/quality-assessment/SKILL.md`. Runtime reports belong
under `.agent-flow/reports/` and must not be committed.
