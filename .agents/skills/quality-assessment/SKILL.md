---
name: quality-assessment
description: Assess an implemented SWE-agent slice from a prepared quality request, repository evidence, and live E2E output. Use after deterministic checks and a healthy public scenario when an independent read-only judge should recommend acceptance, follow-up, repair, or blocking.
---

# Quality Assessment

Use this skill only after `npm run quality:prepare` creates a request under `.agent-flow/reports/`.

## Boundaries

- Work read-only. Do not edit implementation, tests, docs, or the factual live report.
- Prefer a fresh agent session after the implementation session when practical.
- Treat the live report and run-health fields as facts to inspect, not values to rewrite.
- Do not infer pass from the existence of a test, file, or report.
- Use `not_evaluated` when evidence is missing or too weak.
- Keep raw logs, secrets, credentials, and machine-local details out of the report.

## Process

1. Read `AGENTS.md`, `WORKFLOW.md`, and the prepared request.
2. Read the approved brief, live report, changed paths, tests, and evidence refs named by the request.
3. Inspect the current diff when the repository has one. Use source files when the demo is already committed or copied without history.
4. Assess every required dimension against the request rubric.
5. Cite only evidence files you actually inspected.
6. Record findings with `low`, `medium`, `high`, or `blocker` severity.
7. Use:
   - `accept` only when every dimension passes with medium or strong evidence;
   - `accept_with_followups` only for non-blocking warnings with explicit follow-ups;
   - `request_repair` for implementation failures or high/blocker findings;
   - `block` when a required dimension cannot be evaluated.
8. Write the report to `expected_report_ref` from the request.
9. Run `npm run quality:assess -- --report <expected_report_ref>` to validate the contract and render Markdown.
   Leave the final decision to the human; see `docs/templates/acceptance-report.md` for the handoff.

## Report Shape

```json
{
  "schema_version": 1,
  "report_id": "quality-assessment-<timestamp>",
  "kind": "quality-assessment-report",
  "generated_at": "<ISO timestamp>",
  "evaluator": {
    "kind": "skill-agent",
    "ref": "skill://quality-assessment",
    "mode": "post-run-outcome-quality"
  },
  "assessment_request_ref": ".agent-flow/reports/quality-assessment-request-<timestamp>.json",
  "assessed_live_report_ref": ".agent-flow/reports/live-e2e-<timestamp>.json",
  "status": "pass",
  "decision": "accept",
  "dimensions": {
    "<required_dimension>": {
      "status": "pass",
      "evidence_strength": "strong",
      "summary": "Evidence-grounded assessment.",
      "inspected_evidence_refs": ["path/to/evidence"],
      "findings": [],
      "followups": []
    }
  },
  "gap_report": {
    "not_evaluated_dimensions": [],
    "weak_signal_dimensions": []
  },
  "findings": [],
  "repair_instructions": [],
  "followups": [],
  "evidence_refs": ["path/to/evidence"]
}
```

Include every dimension listed in the prepared request. Do not copy a sample verdict without inspecting
the current evidence.
