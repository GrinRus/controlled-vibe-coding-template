# SWE Agent Implementation Request

Use this after reviewing and accepting the planning pass.

```text
Implement only this slice:
<slice name and outcome>

Scope:
<files/modules/surfaces that may change>

Acceptance criteria:
<criteria from the brief and plan>

Constraints:
- Keep unrelated refactors out.
- Do not widen scope without asking.
- Update docs/templates/tests when behavior changes.
- Put new findings into follow-ups.

Verification:
- Run the relevant deterministic checks.
- Run live E2E if this changes a user-facing flow.
- If the approved plan requires the optional quality gate, prepare its request after checks and the
  public scenario pass; do not self-author the judge verdict.

Final response:
- What changed
- What checks ran
- Live E2E status and quality-request path if the optional gate was used
- Known follow-ups
```
