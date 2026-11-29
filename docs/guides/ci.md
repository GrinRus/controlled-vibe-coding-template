# CI And Acceptance Guide

CI should protect repository consistency. It should not replace human acceptance.

## Recommended Baseline

The included `.github/workflows/check.yml` uses Node.js 22, runs `npm run check`, executes the local
public CLI scenario, and uploads its ignored JSON report as a short-lived workflow artifact. The
workflow has read-only repository permissions and does not run the semantic quality judge.

Run deterministic checks in CI:

```bash
npm run check
```

This command should include the checks your repository can run reliably without credentials, local
state, or external services.

## Manual Or Scheduled Acceptance

Run the public scenario when the environment is trusted:

```bash
npm run live:e2e
```

For a complex or risky slice, prepare an optional quality request, invoke the read-only
`quality-assessment` skill, and validate its report with
`npm run quality:assess -- --report <path>`. Browser, service, account, and model-backed judging may
run manually or on a trusted machine after baseline CI is stable. Keep the deterministic report
validator in CI if your workflow materializes the judge report before that job.

```bash
npm run quality:prepare
```

## Why CI Is Not The Final Gate

`npm run check` can prove that known deterministic checks pass. It cannot prove:

- the selected user scenario was exercised through a public surface;
- the run environment was trustworthy;
- the implementation is complete enough for the approved slice;
- the human accepts the trade-offs and follow-ups.

The final decision should use an evidence package, not just a green pipeline.

This guide concerns development acceptance of an agent-produced change. Product-specific evals and
harnesses remain separate release evidence.

## Public Surface Rule

Live E2E should use the same surface a user or caller uses:

| Surface | Good live E2E | Avoid |
| --- | --- | --- |
| CLI | Run the public command and inspect stdout/stderr. | Import internal CLI helpers directly. |
| Web | Drive the browser through visible user actions. | Set private component state from the test. |
| API | Call the documented endpoint. | Call private service functions as a shortcut. |

If the scenario needs a private shortcut to pass, the product behavior is not proven yet.
