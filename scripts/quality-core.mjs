import { existsSync, realpathSync } from "node:fs";
import path from "node:path";

export const REPORT_SCHEMA_VERSION = 1;

export const LIVE_CLI_CONSTRAINTS = Object.freeze([
  "Keep the first slice local to the template CLI",
  "Expose constraints in the generated brief"
]);
export const LIVE_CLI_NON_GOALS = Object.freeze([
  "Do not add sharing or permissions",
  "Do not add server persistence"
]);
export const LIVE_CLI_COMMAND = Object.freeze([
  "src/cli.mjs",
  "brief",
  "--idea",
  "Add saved searches to the analytics dashboard",
  "--persona",
  "analyst",
  "--outcome",
  "reuse frequent filters without rebuilding them",
  ...LIVE_CLI_CONSTRAINTS.flatMap((value) => ["--constraint", value]),
  ...LIVE_CLI_NON_GOALS.flatMap((value) => ["--non-goal", value])
]);

export const LIVE_CLI_ASSERTIONS = Object.freeze({
  exitZero: "process_exit_zero",
  problemStatement: "stdout_has_problem_statement",
  acceptanceCriteria: "stdout_has_acceptance_criteria",
  evidencePlan: "stdout_has_evidence_plan",
  firstConstraint: "stdout_has_custom_constraint",
  secondConstraint: "stdout_has_second_custom_constraint",
  firstNonGoal: "stdout_has_custom_non_goal",
  secondNonGoal: "stdout_has_second_custom_non_goal",
  constraintOrder: "stdout_preserves_constraint_order",
  nonGoalOrder: "stdout_preserves_non_goal_order",
  emptyStderr: "stderr_empty"
});

export const REQUIRED_DIMENSIONS = Object.freeze([
  "traceability_to_brief",
  "implementation_correctness",
  "implementation_completeness",
  "scenario_correctness",
  "test_adequacy",
  "maintainability",
  "security_risk",
  "performance_regression_risk",
  "evidence_strength"
]);

export const DIMENSION_RUBRIC = Object.freeze({
  traceability_to_brief: [
    "approved brief criteria map to inspected behavior",
    "constraints and non-goals remain visible in the implementation"
  ],
  implementation_correctness: [
    "the implementation matches the approved behavior",
    "error handling and edge cases are considered"
  ],
  implementation_completeness: [
    "all in-scope criteria are implemented",
    "unfinished work is separated into explicit follow-ups"
  ],
  scenario_correctness: [
    "the public scenario passes without private shortcuts",
    "the live evidence proves user-visible behavior"
  ],
  test_adequacy: [
    "tests cover the changed behavior and meaningful failure cases",
    "tests would fail for a relevant regression"
  ],
  maintainability: [
    "the change follows local structure and avoids needless complexity",
    "dead code, duplication, and temporary workarounds are absent"
  ],
  security_risk: [
    "secrets, permissions, injection, and unsafe writes are considered",
    "security-sensitive claims cite direct evidence"
  ],
  performance_regression_risk: [
    "performance-sensitive paths are identified",
    "the report does not claim safety without relevant evidence"
  ],
  evidence_strength: [
    "claims cite inspected files, checks, and live reports",
    "missing or indirect evidence is reported explicitly"
  ]
});

const DIMENSION_STATUSES = new Set(["pass", "warn", "fail", "not_evaluated"]);
const EVIDENCE_STRENGTHS = new Set(["strong", "medium", "weak", "missing"]);
const DECISIONS = new Set(["accept", "accept_with_followups", "request_repair", "block"]);
const REPORT_STATUSES = new Set(["pass", "warn", "fail", "not_evaluated"]);
const FINDING_SEVERITIES = new Set(["low", "medium", "high", "blocker"]);
const BLOCKING_FINDING_SEVERITIES = new Set(["high", "blocker"]);
const SCENARIO_STATUSES = new Set(["pass", "fail", "not_evaluated"]);
const RUN_HEALTH_STATUSES = new Set(["pass", "fail"]);
const WORKING_TREE_STATUSES = new Set(["clean", "dirty", "unavailable"]);
const LIVE_RUN_HEALTH = Object.freeze({
  completed: Object.freeze({
    status: "pass", owner: "none", phase: "public_cli_execution", failure_class: null,
    summary: "The public CLI process ran to an observable completion."
  }),
  runnerError: Object.freeze({
    status: "fail", owner: "environment-tooling", phase: "public_cli_execution", failure_class: "process_spawn_failed",
    summary: "The runner could not collect a complete result from the public CLI process."
  }),
  signal: Object.freeze({
    status: "fail", owner: "environment-tooling", phase: "public_cli_execution", failure_class: "process_terminated_by_signal",
    summary: "The public CLI process was terminated by a signal."
  })
});

export function buildAssessmentRequest(options) {
  const requestId = `quality-assessment-request-${options.timestamp}`;
  const reportRef = `.agent-flow/reports/quality-assessment-${options.timestamp}.json`;

  return {
    schema_version: REPORT_SCHEMA_VERSION,
    request_id: requestId,
    kind: "quality-assessment-request",
    generated_at: options.generatedAt,
    evaluator: {
      kind: "skill-agent",
      ref: "skill://quality-assessment",
      mode: "post-run-outcome-quality",
      responsibility: "Assess result quality from repository and acceptance evidence without modifying the implementation."
    },
    brief_ref: options.briefRef,
    live_report_ref: options.liveReportRef,
    expected_report_ref: reportRef,
    deterministic_check: {
      command: "npm run check",
      status: options.checkResult.status,
      exit_code: options.checkResult.exitCode
    },
    change_detection: {
      status: options.changeDetectionStatus,
      changed_paths: options.changedPaths
    },
    required_dimensions: [...REQUIRED_DIMENSIONS],
    dimension_rubric: DIMENSION_RUBRIC,
    evidence_refs: uniqueStrings([
      options.briefRef,
      options.liveReportRef,
      ...options.liveEvidenceRefs,
      ...options.changedPaths
    ]),
    instructions: [
      "Use the quality-assessment skill in read-only mode.",
      "Inspect the brief, live report, changed files, tests, and relevant repository instructions.",
      "Do not rewrite factual live observations or run-health status.",
      "Use not_evaluated instead of guessing when evidence is insufficient.",
      "Write the JSON report to expected_report_ref, then run npm run quality:assess -- --report <path>."
    ]
  };
}

export function validateAssessmentReport({ root, report, request, liveReport }) {
  const issues = [];

  requireValue(
    issues,
    request.schema_version === REPORT_SCHEMA_VERSION,
    "assessment_request_ref.schema_version",
    `Assessment request must use schema version ${REPORT_SCHEMA_VERSION}.`
  );

  requireValue(
    issues,
    request.kind === "quality-assessment-request",
    "assessment_request_ref",
    "Referenced request must be a quality-assessment-request."
  );
  requireValue(
    issues,
    request.evaluator?.kind === "skill-agent" && request.evaluator?.ref === "skill://quality-assessment",
    "assessment_request_ref.evaluator",
    "Assessment request must target the quality-assessment skill-agent."
  );
  requireSameStrings(issues, request.required_dimensions, REQUIRED_DIMENSIONS, "assessment_request_ref.required_dimensions");
  requireValue(
    issues,
    request.deterministic_check?.status === "pass",
    "assessment_request_ref.deterministic_check.status",
    "Assessment request must contain a passing deterministic check."
  );
  requireValue(
    issues,
    liveReport?.kind === "live-e2e-report",
    "assessed_live_report_ref",
    "Referenced live evidence must be a live-e2e-report."
  );
  const liveContract = validateLiveReportContract(liveReport);
  for (const item of liveContract.issues) {
    issues.push(issue(`assessed_live_report_ref.${item.field}`, item.message));
  }
  requireValue(
    issues,
    report.schema_version === REPORT_SCHEMA_VERSION,
    "schema_version",
    `Quality report must use schema version ${REPORT_SCHEMA_VERSION}.`
  );
  requireValue(issues, report.kind === "quality-assessment-report", "kind", "Expected quality-assessment-report.");
  requireString(issues, report.report_id, "report_id");
  requireString(issues, report.generated_at, "generated_at");
  requireValue(
    issues,
    report.assessment_request_ref === relativeRef(root, request.__filePath),
    "assessment_request_ref",
    "Report must reference the assessment request being validated."
  );
  requireValue(
    issues,
    report.assessed_live_report_ref === request.live_report_ref,
    "assessed_live_report_ref",
    "Report must assess the live report named by the request."
  );
  requireValue(
    issues,
    samePath(report.__filePath, path.join(root, request.expected_report_ref)),
    "report_path",
    "Report must be written to expected_report_ref from the assessment request."
  );
  requireValue(
    issues,
    report.evaluator?.kind === "skill-agent" &&
      report.evaluator?.ref === "skill://quality-assessment" &&
      report.evaluator?.mode === "post-run-outcome-quality",
    "evaluator",
    "Evaluator must identify the quality-assessment skill-agent."
  );
  requireValue(issues, REPORT_STATUSES.has(report.status), "status", "Unknown report status.");
  requireValue(issues, DECISIONS.has(report.decision), "decision", "Unknown report decision.");

  const dimensions = isRecord(report.dimensions) ? report.dimensions : {};
  if (!isRecord(report.dimensions)) {
    issues.push(issue("dimensions", "Dimensions must be an object."));
  }

  for (const name of REQUIRED_DIMENSIONS) {
    validateDimension({ issues, root, name, dimension: dimensions[name] });
  }

  const extraDimensions = Object.keys(dimensions).filter((name) => !REQUIRED_DIMENSIONS.includes(name));
  if (extraDimensions.length > 0) {
    issues.push(issue("dimensions", `Unknown dimensions: ${extraDimensions.join(", ")}.`));
  }

  validateFindingList({ issues, root, findings: report.findings, field: "findings" });
  requireStringArray(issues, report.repair_instructions, "repair_instructions");
  requireStringArray(issues, report.followups, "followups");
  validateEvidenceRefs({ issues, root, refs: report.evidence_refs, field: "evidence_refs" });
  if (!Array.isArray(report.evidence_refs) || report.evidence_refs.length === 0) {
    issues.push(issue("evidence_refs", "At least one report-level evidence ref is required."));
  } else {
    for (const requiredRef of [report.assessment_request_ref, report.assessed_live_report_ref]) {
      if (!report.evidence_refs.includes(requiredRef)) {
        issues.push(issue("evidence_refs", `Report evidence must include ${requiredRef}.`));
      }
    }
  }

  const gapReport = isRecord(report.gap_report) ? report.gap_report : {};
  if (!isRecord(report.gap_report)) {
    issues.push(issue("gap_report", "Gap report must be an object."));
  }
  requireStringArray(issues, gapReport.not_evaluated_dimensions, "gap_report.not_evaluated_dimensions");
  requireStringArray(issues, gapReport.weak_signal_dimensions, "gap_report.weak_signal_dimensions");
  const actualNotEvaluated = REQUIRED_DIMENSIONS.filter((name) => dimensions[name]?.status === "not_evaluated");
  const actualWeakSignal = REQUIRED_DIMENSIONS.filter((name) =>
    ["weak", "missing"].includes(dimensions[name]?.evidence_strength)
  );
  requireSameStrings(
    issues,
    gapReport.not_evaluated_dimensions,
    actualNotEvaluated,
    "gap_report.not_evaluated_dimensions"
  );
  requireSameStrings(issues, gapReport.weak_signal_dimensions, actualWeakSignal, "gap_report.weak_signal_dimensions");

  if (liveReport?.run_health?.status !== "pass") {
    issues.push(issue("assessed_live_report_ref", "Quality cannot be assessed from an unhealthy run."));
  }
  if (liveReport?.scenario_status !== "pass") {
    issues.push(issue("assessed_live_report_ref", "Quality cannot be accepted when the public scenario failed."));
  }

  const gate = evaluateAssessmentGate(report);
  if (gate.expectedStatus !== report.status) {
    issues.push(issue("status", `Decision '${report.decision}' requires status '${gate.expectedStatus}'.`));
  }
  if (gate.inferredDecision !== report.decision) {
    issues.push(
      issue(
        "decision",
        `Evidence implies '${gate.inferredDecision}', but the report declares '${String(report.decision)}'.`
      )
    );
  }

  return { ok: issues.length === 0, issues, gate };
}

export function evaluateAssessmentGate(report) {
  const dimensions = isRecord(report.dimensions) ? report.dimensions : {};
  const values = REQUIRED_DIMENSIONS.map((name) => dimensions[name]).filter(isRecord);
  const topFindings = Array.isArray(report.findings) ? report.findings : [];
  const dimensionFindings = values.flatMap((dimension) => (Array.isArray(dimension.findings) ? dimension.findings : []));
  const findings = [...topFindings, ...dimensionFindings].filter(isRecord);
  const hasBlockingFinding = findings.some((finding) => BLOCKING_FINDING_SEVERITIES.has(finding.severity));
  const hasMediumFinding = findings.some((finding) => finding.severity === "medium");
  const hasFail = values.some((dimension) => dimension.status === "fail") || hasBlockingFinding;
  const hasMissingEvaluation = values.some(
    (dimension) =>
      dimension.status === "not_evaluated" ||
      dimension.evidence_strength === "weak" ||
      dimension.evidence_strength === "missing"
  );
  const warned = values.filter((dimension) => dimension.status === "warn");
  const warnWithoutFollowup = warned.some(
    (dimension) => !Array.isArray(dimension.followups) || dimension.followups.length === 0
  );
  const mediumFindingWithoutFollowup =
    hasMediumFinding && (!Array.isArray(report.followups) || report.followups.length === 0);
  const warningWithoutReportFollowup =
    warned.length > 0 && (!Array.isArray(report.followups) || report.followups.length === 0);

  if (hasMissingEvaluation) {
    return { inferredDecision: "block", expectedStatus: "not_evaluated", accepted: false };
  }
  if (hasFail) {
    return { inferredDecision: "request_repair", expectedStatus: "fail", accepted: false };
  }
  if (warned.length > 0 || hasMediumFinding) {
    if (warnWithoutFollowup || mediumFindingWithoutFollowup || warningWithoutReportFollowup) {
      return { inferredDecision: "request_repair", expectedStatus: "fail", accepted: false };
    }
    return { inferredDecision: "accept_with_followups", expectedStatus: "warn", accepted: true };
  }
  return { inferredDecision: "accept", expectedStatus: "pass", accepted: true };
}

export function renderMarkdownSummary({ report, gate }) {
  const rows = REQUIRED_DIMENSIONS.map((name) => {
    const dimension = report.dimensions[name];
    return `| ${escapeCell(name)} | ${dimension.status} | ${dimension.evidence_strength} | ${escapeCell(dimension.summary)} |`;
  }).join("\n");
  const evidenceRefs = renderList(report.evidence_refs, "No evidence refs recorded.");
  const repairs = renderList(report.repair_instructions, "No blocking repair instructions.");
  const followups = renderList(report.followups, "No follow-ups recorded.");

  return `# Quality Assessment Summary

## Decision

- Report status: ${report.status}
- Judge decision: ${report.decision}
- Deterministic gate: ${gate.accepted ? "accepted" : "blocked"}
- Assessment request: ${report.assessment_request_ref}
- Live report: ${report.assessed_live_report_ref}

## Dimensions

| Dimension | Status | Evidence Strength | Summary |
| --- | --- | --- | --- |
${rows}

## Evidence Refs

${evidenceRefs}

## Repair Instructions

${repairs}

## Follow-Ups

${followups}

## Human Decision

Pending. The judge report and deterministic gate inform acceptance; they do not replace it.
`;
}

export function classifyRunHealth({ error, signal }) {
  if (error) return { ...LIVE_RUN_HEALTH.runnerError };
  if (signal) return { ...LIVE_RUN_HEALTH.signal };
  return { ...LIVE_RUN_HEALTH.completed };
}

export function classifyScenarioStatus({ runHealth, assertions }) {
  if (runHealth.status !== "pass") return "not_evaluated";
  return assertions.length > 0 && assertions.every((item) => item.status === "pass") ? "pass" : "fail";
}

export function validateLiveReportContract(report) {
  const issues = [];
  requireValue(
    issues,
    report?.schema_version === REPORT_SCHEMA_VERSION,
    "schema_version",
    `Live report must use schema version ${REPORT_SCHEMA_VERSION}; rerun npm run live:e2e.`
  );
  requireValue(issues, report?.kind === "live-e2e-report", "kind", "Expected live-e2e-report.");
  requireString(issues, report?.report_id, "report_id");
  requireValue(issues, report?.public_surface === "CLI", "public_surface", "Expected the stock public CLI scenario.");
  requireValue(
    issues,
    Array.isArray(report?.command) && report.command.length === LIVE_CLI_COMMAND.length &&
      LIVE_CLI_COMMAND.every((arg, index) => report.command[index] === arg),
    "command",
    "The recorded command and arguments must match the stock public CLI scenario."
  );
  requireStringArray(issues, report?.evidence_refs, "evidence_refs");
  requireValue(issues, report?.evidence_refs?.length > 0, "evidence_refs", "Record at least one supporting evidence ref.");

  const startedAt = liveTimestamp(issues, report?.started_at, "started_at");
  const finishedAt = liveTimestamp(issues, report?.finished_at, "finished_at");
  if (startedAt !== null && finishedAt !== null) {
    requireValue(issues, finishedAt >= startedAt, "finished_at", "The run cannot finish before it starts.");
  }

  const runHealth = report?.run_health?.status;
  const scenarioStatus = report?.scenario_status;
  requireValue(
    issues,
    RUN_HEALTH_STATUSES.has(runHealth),
    "run_health.status",
    "Run health must be pass or fail."
  );
  if (RUN_HEALTH_STATUSES.has(runHealth)) {
    requireValue(
      issues,
      Object.values(LIVE_RUN_HEALTH).some((observation) =>
        Object.entries(observation).every(([key, value]) => report.run_health[key] === value)
      ),
      "run_health",
      "Run health must use the complete stock observation without raw diagnostics."
    );
  }
  requireValue(
    issues,
    SCENARIO_STATUSES.has(scenarioStatus),
    "scenario_status",
    "Scenario status must be pass, fail, or not_evaluated."
  );
  requireValue(issues, report?.status === scenarioStatus, "status", "Status must match scenario_status.");
  if (RUN_HEALTH_STATUSES.has(runHealth)) {
    requireValue(
      issues,
      (runHealth === "fail") === (scenarioStatus === "not_evaluated"),
      "scenario_status",
      "An unhealthy run must be not_evaluated; a healthy run must be pass or fail."
    );
    validateLiveJournal(issues, report?.step_journal, { runHealth, scenarioStatus });
  }

  const workingTree = report?.provenance?.git?.working_tree;
  requireValue(
    issues,
    WORKING_TREE_STATUSES.has(workingTree),
    "provenance.git.working_tree",
    "Working tree status must be clean, dirty, or unavailable."
  );
  const commit = report?.provenance?.git?.commit;
  requireValue(
    issues,
    workingTree === "unavailable" ? commit === null : typeof commit === "string" && /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/u.test(commit),
    "provenance.git.commit",
    "Record a Git object ID, or null when Git provenance is unavailable."
  );
  requireString(issues, report?.provenance?.runtime?.node_version, "provenance.runtime.node_version");
  requireString(issues, report?.provenance?.runtime?.platform, "provenance.runtime.platform");
  requireString(issues, report?.provenance?.runtime?.arch, "provenance.runtime.arch");

  return { ok: issues.length === 0, issues };
}

function liveTimestamp(issues, value, field) {
  const parsed = typeof value === "string" ? Date.parse(value) : NaN;
  if (Number.isFinite(parsed) && new Date(parsed).toISOString() === value) return parsed;
  issues.push(issue(field, "Record an ISO UTC timestamp."));
  return null;
}

function validateLiveJournal(issues, steps, { runHealth, scenarioStatus }) {
  if (!Array.isArray(steps) || steps.some((step) => !isRecord(step))) {
    issues.push(issue("step_journal", "Record the public execution and observation steps."));
    return;
  }

  const byName = new Map();
  for (const [index, step] of steps.entries()) {
    const field = `step_journal[${index}]`;
    requireString(issues, step.step, `${field}.step`);
    requireValue(issues, !byName.has(step.step), `${field}.step`, "Repeated step name.");
    requireValue(issues, SCENARIO_STATUSES.has(step.status), `${field}.status`, "Invalid step status.");
    requireValue(
      issues,
      !Object.hasOwn(step, "stdout_excerpt") && !Object.hasOwn(step, "stderr_excerpt"),
      field,
      "Raw subprocess output must not be stored in live evidence."
    );
    byName.set(step.step, step);
  }

  const execution = byName.get("run_public_cli");
  const observation = byName.get("inspect_user_visible_output");
  if (!execution || !observation) {
    issues.push(issue("step_journal", "Required execution or observation step is missing."));
    return;
  }
  requireValue(issues, steps.indexOf(execution) < steps.indexOf(observation), "step_journal", "Observation must follow execution.");
  const healthy = runHealth === "pass";
  const exitCode = execution.exit_code;
  const exitStatus = exitCode === 0 ? "pass" : "fail";
  requireValue(
    issues,
    healthy ? Number.isInteger(exitCode) && exitCode >= 0 : exitCode === null,
    "step_journal.run_public_cli.exit_code",
    "A healthy run requires an exit code; an unhealthy run has an unobserved result (null)."
  );
  requireValue(issues, execution.status === exitStatus, "step_journal.run_public_cli.status", "Status must match the exit code.");
  requireValue(issues, observation.status === scenarioStatus, "step_journal.inspect_user_visible_output.status", "Status must match scenario_status.");
  if (scenarioStatus === "pass") {
    requireValue(issues, steps.every((step) => step.status === "pass"), "step_journal", "A passing run requires all steps to pass.");
  }

  const assertions = observation.assertions;
  const field = "step_journal.inspect_user_visible_output.assertions";
  const hasValidAssertions = Array.isArray(assertions) && assertions.every((item) =>
    isRecord(item) && typeof item.name === "string" && item.name.trim() !== "" && RUN_HEALTH_STATUSES.has(item.status)
  );
  if (!hasValidAssertions) {
    issues.push(issue(field, "Record named assertions with pass or fail status."));
    return;
  }
  const byAssertion = new Map(assertions.map(({ name, status }) => [name, status]));
  requireValue(issues, byAssertion.size === assertions.length, field, "Repeated assertion name.");
  if (healthy) {
    const missing = Object.values(LIVE_CLI_ASSERTIONS).filter((name) => !byAssertion.has(name));
    if (missing.length > 0) {
      issues.push(issue(field, `Missing required CLI checks: ${missing.join(", ")}.`));
    }
    requireValue(issues, byAssertion.get(LIVE_CLI_ASSERTIONS.exitZero) === exitStatus, field, "The exit assertion must match the public CLI exit code.");
    requireValue(
      issues,
      classifyScenarioStatus({ runHealth: { status: runHealth }, assertions }) === scenarioStatus,
      field,
      "Assertion results must agree with scenario_status."
    );
  } else {
    requireValue(issues, assertions.length === 0, field, "An unhealthy run must not claim evaluated assertions.");
  }
}

function validateDimension({ issues, root, name, dimension }) {
  const field = `dimensions.${name}`;
  if (!isRecord(dimension)) {
    issues.push(issue(field, "Required dimension is missing."));
    return;
  }
  requireValue(issues, DIMENSION_STATUSES.has(dimension.status), `${field}.status`, "Unknown dimension status.");
  requireValue(
    issues,
    EVIDENCE_STRENGTHS.has(dimension.evidence_strength),
    `${field}.evidence_strength`,
    "Unknown evidence strength."
  );
  requireString(issues, dimension.summary, `${field}.summary`);
  validateEvidenceRefs({ issues, root, refs: dimension.inspected_evidence_refs, field: `${field}.inspected_evidence_refs` });
  validateFindingList({ issues, root, findings: dimension.findings, field: `${field}.findings` });
  requireStringArray(issues, dimension.followups, `${field}.followups`);

  if (["pass", "warn"].includes(dimension.status) && !["strong", "medium"].includes(dimension.evidence_strength)) {
    issues.push(issue(`${field}.evidence_strength`, "Pass or warn requires medium or strong evidence."));
  }
  if (
    ["pass", "warn"].includes(dimension.status) &&
    (!Array.isArray(dimension.inspected_evidence_refs) || dimension.inspected_evidence_refs.length === 0)
  ) {
    issues.push(issue(`${field}.inspected_evidence_refs`, "Pass or warn requires inspected evidence refs."));
  }
  if (dimension.status === "warn" && (!Array.isArray(dimension.followups) || dimension.followups.length === 0)) {
    issues.push(issue(`${field}.followups`, "A warning requires at least one explicit follow-up."));
  }
}

function validateFindingList({ issues, root, findings, field }) {
  if (!Array.isArray(findings)) {
    issues.push(issue(field, "Findings must be an array."));
    return;
  }
  for (const [index, finding] of findings.entries()) {
    const itemField = `${field}[${index}]`;
    if (!isRecord(finding)) {
      issues.push(issue(itemField, "Finding must be an object."));
      continue;
    }
    requireValue(issues, FINDING_SEVERITIES.has(finding.severity), `${itemField}.severity`, "Unknown finding severity.");
    requireString(issues, finding.summary, `${itemField}.summary`);
    validateEvidenceRefs({ issues, root, refs: finding.evidence_refs, field: `${itemField}.evidence_refs` });
    if (!Array.isArray(finding.evidence_refs) || finding.evidence_refs.length === 0) {
      issues.push(issue(`${itemField}.evidence_refs`, "A finding requires at least one evidence ref."));
    }
  }
}

function validateEvidenceRefs({ issues, root, refs, field }) {
  if (!Array.isArray(refs)) {
    issues.push(issue(field, "Evidence refs must be an array."));
    return;
  }
  for (const [index, ref] of refs.entries()) {
    if (typeof ref !== "string" || ref.trim() === "") {
      issues.push(issue(`${field}[${index}]`, "Evidence ref must be a non-empty path."));
      continue;
    }
    const resolved = path.isAbsolute(ref) ? ref : path.join(root, ref);
    if (!existsSync(resolved)) {
      issues.push(issue(`${field}[${index}]`, `Evidence ref does not exist: ${ref}.`));
    }
  }
}

function requireString(issues, value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    issues.push(issue(field, "A non-empty string is required."));
  }
}

function requireStringArray(issues, value, field) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || item.trim() === "")) {
    issues.push(issue(field, "A string array is required."));
  }
}

function requireValue(issues, condition, field, message) {
  if (!condition) issues.push(issue(field, message));
}

function requireSameStrings(issues, actual, expected, field) {
  if (!Array.isArray(actual)) return;
  const actualValues = [...new Set(actual)].sort();
  const expectedValues = [...new Set(expected)].sort();
  if (JSON.stringify(actualValues) !== JSON.stringify(expectedValues)) {
    issues.push(issue(field, `Expected [${expectedValues.join(", ")}], got [${actualValues.join(", ")}].`));
  }
}

function issue(field, message) {
  return { field, message };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function uniqueStrings(values) {
  return [...new Set(values.filter((value) => typeof value === "string" && value.trim() !== ""))];
}

function relativeRef(root, filePath) {
  return path.relative(root, filePath).split(path.sep).join("/");
}

function samePath(left, right) {
  try {
    return realpathSync(left) === realpathSync(right);
  } catch {
    return path.resolve(left) === path.resolve(right);
  }
}

function renderList(values, fallback) {
  return Array.isArray(values) && values.length > 0 ? values.map((value) => `- ${value}`).join("\n") : `- ${fallback}`;
}

function escapeCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}
