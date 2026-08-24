# Implementation Request Example

```text
Implement only Slice S1: repeatable brief flags.

Scope:
- Extend `node src/cli.mjs brief` with repeatable `--constraint <text>` flags.
- Extend `node src/cli.mjs brief` with repeatable `--non-goal <text>` flags.
- Pass those arrays into the existing feature brief builder.
- Add focused tests for explicit values and omitted defaults.
- Update examples and live E2E assertions for the public CLI behavior.

Acceptance criteria:
- A user can pass more than one `--constraint` flag.
- A user can pass more than one `--non-goal` flag.
- Generated markdown includes the supplied constraints and non-goals.
- Existing default constraints and non-goals still work when flags are omitted.
- Unknown flags fail deterministically.

Constraints:
- Do not build a dashboard or saved-search product feature.
- Do not add persistence, sharing, permissions, or storage.
- Do not add external npm dependencies.
- Put config-file input or richer schemas into follow-ups.

Verification:
- Run deterministic tests.
- Run live E2E for the public CLI path.
- If the approved plan requires the Extended quality gate, prepare a request, invoke the read-only
  judge skill, and validate its evidence-grounded report.

Final response:
- What changed
- What checks ran
- Live E2E status and quality assessment status if the optional gate was used
- Known follow-ups
```
