# Bad Handoff Example

This constructed example shows a prompt that looks convenient but gives a SWE agent too much room
to guess. It is not a production incident.

## Bad Request

```text
Improve the template using this saved-search idea. Make it clean and update tests.
```

## Likely Failure

The request does not say whether saved searches are product scope or merely brief content. The agent
can reasonably infer a much larger feature than the intended template change:

- add dashboard UI;
- add storage;
- add sharing or permissions;
- add broad architecture before the first user-visible proof;
- update tests only around the implementation it invented.

The result may still pass deterministic checks while missing the intended template behavior:

```text
npm run check -> pass
manual review -> generated brief still cannot render custom non-goals
```

## Why This Is Risky

- No target public surface is named.
- No first slice is selected.
- No non-goals or other boundaries are explicit.
- No live E2E scenario is requested.
- The agent can optimize for a plausible product feature instead of the brief-generator behavior.

## Controlled Correction

Clarify the category error before planning. Use a structured handoff:

```text
The product idea is not the implementation target. Use a saved-search feature only as demo content.

Implement this template-native behavior:
the brief generator CLI accepts repeated --constraint and --non-goal flags and renders them.

Do not build dashboard UI, storage, sharing, permissions, or persistence.

Before editing, return:
- affected files;
- first slice plan;
- why this slice is safe;
- checks;
- live E2E needs;
- quality dimensions.
```

Expected artifact:

```text
S1 repeatable brief flags
Affected files: src/cli.mjs, src/feature-flow.mjs, test/feature-flow.test.mjs, scripts/live-e2e.mjs.
Checks: npm run check and npm run live:e2e.
Optional Extended gate: npm run quality:prepare, then validate the skill-agent report.
Out of scope: dashboard, storage, sharing, permissions.
```
