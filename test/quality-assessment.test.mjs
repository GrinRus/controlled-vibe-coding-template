import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import {
  LIVE_CLI_ASSERTIONS,
  LIVE_CLI_COMMAND,
  REPORT_SCHEMA_VERSION,
  REQUIRED_DIMENSIONS,
  buildAssessmentRequest,
  classifyRunHealth,
  classifyScenarioStatus,
  evaluateAssessmentGate,
  renderMarkdownSummary,
  validateAssessmentReport,
  validateLiveReportContract
} from "../scripts/quality-core.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..");
const scriptPath = path.join(repoRoot, "scripts", "quality-assess.mjs");
const liveScriptPath = path.join(repoRoot, "scripts", "live-e2e.mjs");
const privateDiagnostic = "/synthetic/local/private/diagnostic";
const tempRoots = [];

after(() => {
  for (const root of tempRoots) {
    rmSync(root, { recursive: true, force: true });
  }
});

test("classifyRunHealth separates observable scenario failures from infrastructure failures", () => {
  const healthy = classifyRunHealth({ error: null, signal: null });
  assert.equal(healthy.status, "pass");
  assert.equal(
    classifyScenarioStatus({
      runHealth: healthy,
      assertions: [{ status: "pass" }, { status: "fail" }]
    }),
    "fail"
  );
  const unhealthy = classifyRunHealth({ error: new Error(`spawn failed: ${privateDiagnostic}`), signal: null });
  assert.deepEqual(unhealthy, {
    status: "fail",
    owner: "environment-tooling",
    phase: "public_cli_execution",
    failure_class: "process_spawn_failed",
    summary: "The runner could not collect a complete result from the public CLI process."
  });
  assert.equal(unhealthy.summary.includes(privateDiagnostic), false);
  assert.equal(classifyScenarioStatus({ runHealth: unhealthy, assertions: [] }), "not_evaluated");
});

test("validateLiveReportContract rejects legacy and contradictory run evidence", () => {
  const legacy = validateLiveReportContract({
    kind: "live-e2e-report",
    scenario_status: "fail",
    run_health: { status: "fail" }
  });
  assert.equal(legacy.ok, false);
  assert.ok(legacy.issues.some((item) => item.field === "schema_version"));
  assert.ok(legacy.issues.some((item) => /not_evaluated/u.test(item.message)));
});

test("validateLiveReportContract accepts complete passing, failing, and unobserved runs", () => {
  for (const liveReport of [
    buildLiveReport(),
    buildLiveReport({ scenarioStatus: "fail", exitCode: 1 }),
    buildLiveReport({ scenarioStatus: "fail" }),
    buildLiveReport({ runHealthStatus: "fail", scenarioStatus: "not_evaluated" })
  ]) {
    const validation = validateLiveReportContract(liveReport);
    assert.equal(validation.ok, true, JSON.stringify(validation.issues));
  }
});

test("validateLiveReportContract rejects incomplete or inconsistent passing evidence", () => {
  const scenarios = [
    ["missing command", { command: undefined }, "command"],
    ["empty command", { command: [] }, "command"],
    ["different command inputs", { command: LIVE_CLI_COMMAND.slice(0, 2) }, "command"],
    ["different public surface", { public_surface: "API" }, "public_surface"],
    ["incomplete run health", { run_health: { status: "pass" } }, "run_health"],
    ["unsafe health summary", { run_health: { ...buildLiveReport().run_health, summary: privateDiagnostic } }, "run_health"],
    ["invalid time", { started_at: "not a timestamp" }, "started_at"],
    ["reversed times", { finished_at: "2026-07-10T01:01:00.000Z" }, "finished_at"],
    ["missing journal", { step_journal: undefined }, "step_journal"],
    ["no evidence refs", { evidence_refs: [] }, "evidence_refs"],
    ["missing execution", { step_journal: [buildLiveReport().step_journal[1]] }, "step_journal"],
    ["reversed journal", { step_journal: buildLiveReport().step_journal.reverse() }, "step_journal"],
    ["conflicting status", { status: "fail" }, "status"]
  ];
  for (const [label, overrides, field] of scenarios) {
    const validation = validateLiveReportContract({ ...buildLiveReport(), ...overrides });
    assert.equal(validation.ok, false, label);
    assert.ok(validation.issues.some((item) => item.field === field), label);
  }

  const changedAssertion = buildLiveReport();
  changedAssertion.step_journal[1].assertions[1].status = "fail";
  const missingAssertions = buildLiveReport();
  missingAssertions.step_journal[1].assertions = [];
  const missingOrder = buildLiveReport();
  missingOrder.step_journal[1].assertions = missingOrder.step_journal[1].assertions.filter(
    ({ name }) => name !== LIVE_CLI_ASSERTIONS.nonGoalOrder
  );
  const falseExecution = buildLiveReport();
  falseExecution.step_journal[0].exit_code = 1;
  const copiedDiagnostics = buildLiveReport();
  copiedDiagnostics.step_journal[0].stderr_excerpt = privateDiagnostic;
  const falselyObserved = buildLiveReport({ runHealthStatus: "fail", scenarioStatus: "not_evaluated" });
  falselyObserved.step_journal[1].assertions = [{ name: "output_correct", status: "pass" }];

  for (const [report, message] of [
    [changedAssertion, /Assertion results must agree/u],
    [missingAssertions, /exit assertion/u],
    [missingOrder, /Missing required CLI checks: stdout_preserves_non_goal_order/u],
    [falseExecution, /Status must match the exit code/u],
    [copiedDiagnostics, /Raw subprocess output/u],
    [falselyObserved, /must not claim evaluated assertions/u]
  ]) {
    const validation = validateLiveReportContract(report);
    assert.equal(validation.ok, false);
    assert.ok(validation.issues.some((item) => message.test(item.message)), JSON.stringify(validation.issues));
  }
});

test("live CLI writes a useful failure report without retaining subprocess streams", () => {
  const root = makeTempRoot();
  writeFixtureFile(root, "src/cli.mjs", [
    `console.log(${JSON.stringify(privateDiagnostic)});`,
    `console.error(${JSON.stringify(privateDiagnostic)});`,
    "process.exitCode = 1;"
  ].join("\n"));
  const run = spawnSync(process.execPath, [liveScriptPath], { cwd: root, encoding: "utf8" });
  assert.equal(run.status, 1, run.stderr);
  assert.match(run.stdout, /live E2E fail/u);
  const reportRef = run.stdout.trim().split("\n").at(-1);
  assert.match(reportRef, /^\.agent-flow\/reports\/live-e2e-\d+\.json$/u);
  const json = readFileSync(path.join(root, reportRef), "utf8");
  assert.equal(json.includes(privateDiagnostic), false);
  const report = JSON.parse(json);
  assert.equal(report.run_health.status, "pass");
  assert.equal(report.scenario_status, "fail");
  assert.deepEqual(report.step_journal[0], { step: "run_public_cli", status: "fail", exit_code: 1 });
  assert.ok(report.step_journal[1].assertions.some((item) => item.name === "stderr_empty" && item.status === "fail"));
  assert.deepEqual(validateLiveReportContract(report), { ok: true, issues: [] });
});

test("buildAssessmentRequest contains the judge rubric without quality verdicts", () => {
  const request = buildAssessmentRequest({
    timestamp: "20260710010101",
    generatedAt: "2026-07-10T01:01:01.000Z",
    briefRef: "docs/brief.md",
    liveReportRef: ".agent-flow/reports/live-e2e.json",
    liveEvidenceRefs: ["src/cli.mjs"],
    checkResult: { status: "pass", exitCode: 0, stdoutExcerpt: privateDiagnostic, stderrExcerpt: privateDiagnostic },
    changeDetectionStatus: "available",
    changedPaths: ["scripts/quality-assess.mjs"]
  });

  assert.deepEqual(request.required_dimensions, REQUIRED_DIMENSIONS);
  assert.equal(request.schema_version, REPORT_SCHEMA_VERSION);
  assert.equal(request.evaluator.ref, "skill://quality-assessment");
  assert.deepEqual(request.deterministic_check, { command: "npm run check", status: "pass", exit_code: 0 });
  assert.equal(JSON.stringify(request).includes(privateDiagnostic), false);
  assert.equal(JSON.stringify(request).includes('"status":true'), false);
  assert.equal(JSON.stringify(request).includes('"status":"pass"'), true);
  assert.equal(request.expected_report_ref, ".agent-flow/reports/quality-assessment-20260710010101.json");
});

test("validateAssessmentReport accepts an evidence-grounded all-pass report", () => {
  const fixture = createFixture();
  const report = buildReport(fixture);
  const validation = validateAssessmentReport(fixture.validationInput(report));

  assert.equal(validation.ok, true, JSON.stringify(validation.issues));
  assert.deepEqual(validation.gate, {
    inferredDecision: "accept",
    expectedStatus: "pass",
    accepted: true
  });
  assert.match(renderMarkdownSummary({ report, gate: validation.gate }), /Human Decision/);
});

test("validateAssessmentReport rejects missing dimensions and missing evidence refs", () => {
  const fixture = createFixture();
  const report = buildReport(fixture);
  delete report.dimensions.test_adequacy;
  report.evidence_refs.push("missing-evidence.txt");
  const validation = validateAssessmentReport(fixture.validationInput(report));

  assert.equal(validation.ok, false);
  assert.ok(validation.issues.some((item) => item.field === "dimensions.test_adequacy"));
  assert.ok(validation.issues.some((item) => /missing-evidence/u.test(item.message)));
});

test("validateAssessmentReport rejects a passing verdict backed by contradictory live evidence", () => {
  const fixture = createFixture();
  fixture.liveReport.step_journal[1].assertions[1].status = "fail";
  const validation = validateAssessmentReport(fixture.validationInput(buildReport(fixture)));
  assert.equal(validation.ok, false);
  assert.ok(validation.issues.some((item) => item.field.startsWith("assessed_live_report_ref.step_journal")));
});

test("not_evaluated evidence produces a valid blocking decision", () => {
  const fixture = createFixture();
  const report = buildReport(fixture);
  report.dimensions.security_risk = {
    status: "not_evaluated",
    evidence_strength: "missing",
    summary: "No direct security evidence was available.",
    inspected_evidence_refs: [],
    findings: [],
    followups: []
  };
  report.gap_report.not_evaluated_dimensions = ["security_risk"];
  report.gap_report.weak_signal_dimensions = ["security_risk"];
  report.status = "not_evaluated";
  report.decision = "block";
  const validation = validateAssessmentReport(fixture.validationInput(report));

  assert.equal(validation.ok, true, JSON.stringify(validation.issues));
  assert.equal(validation.gate.accepted, false);
});

test("a warning is accepted only with an explicit follow-up", () => {
  const fixture = createFixture();
  const report = buildReport(fixture);
  report.dimensions.performance_regression_risk.status = "warn";
  report.dimensions.performance_regression_risk.followups = ["Measure the path if input size grows."];
  report.followups = ["Measure the path if input size grows."];
  report.status = "warn";
  report.decision = "accept_with_followups";
  const accepted = validateAssessmentReport(fixture.validationInput(report));
  assert.equal(accepted.ok, true, JSON.stringify(accepted.issues));
  assert.equal(accepted.gate.accepted, true);

  report.dimensions.performance_regression_risk.followups = [];
  report.followups = [];
  report.status = "fail";
  report.decision = "request_repair";
  const rejected = validateAssessmentReport(fixture.validationInput(report));
  assert.equal(rejected.ok, false);
  assert.ok(rejected.issues.some((item) => item.field.endsWith("followups")));
});

test("a high finding requires repair", () => {
  const fixture = createFixture();
  const report = buildReport(fixture);
  report.dimensions.implementation_correctness.findings.push({
    severity: "high",
    summary: "The public output contradicts the brief.",
    evidence_refs: [fixture.evidenceRef]
  });
  report.status = "fail";
  report.decision = "request_repair";

  const validation = validateAssessmentReport(fixture.validationInput(report));
  assert.equal(validation.ok, true, JSON.stringify(validation.issues));
  assert.equal(validation.gate.accepted, false);
});

test("quality assess validates a report and writes markdown", () => {
  const fixture = createFixture();
  const report = buildReport(fixture);
  writeJson(fixture.reportPath, report);

  const result = spawnSync(process.execPath, [scriptPath, "assess", "--report", fixture.reportPath], {
    cwd: fixture.root,
    encoding: "utf8"
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /quality assessment accept/);
  assert.match(readFileSync(fixture.reportPath.replace(/\.json$/u, ".md"), "utf8"), /Deterministic gate: accepted/);
});

test("quality prepare fails before judging missing or untrusted live evidence", () => {
  const root = makeTempRoot();
  let result = runScript(root, ["prepare"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /No live E2E reports/);

  writeFixtureFile(root, "docs/examples/feature-brief.example.md", "# Brief\n");
  writeJson(
    path.join(root, ".agent-flow/reports/live-e2e-unhealthy.json"),
    buildLiveReport({ runHealthStatus: "fail", scenarioStatus: "not_evaluated" })
  );
  result = runScript(root, ["prepare"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /run health is not pass/);

  const scenarioRoot = makeTempRoot();
  writeFixtureFile(scenarioRoot, "docs/examples/feature-brief.example.md", "# Brief\n");
  writeJson(
    path.join(scenarioRoot, ".agent-flow/reports/live-e2e-scenario-fail.json"),
    buildLiveReport({ runHealthStatus: "pass", scenarioStatus: "fail" })
  );
  result = runScript(scenarioRoot, ["prepare"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /public live E2E scenario did not pass/);

  const contradiction = buildLiveReport();
  contradiction.step_journal[1].assertions[1].status = "fail";
  writeJson(path.join(scenarioRoot, ".agent-flow/reports/live-e2e-contradictory.json"), contradiction);
  result = runScript(scenarioRoot, ["prepare", "--live-report", ".agent-flow/reports/live-e2e-contradictory.json"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Rerun npm run live:e2e/u);
  assert.match(result.stderr, /Assertion results must agree/u);
  assert.equal(result.stdout.includes("assessment_requested"), false);

  const exitOnly = buildLiveReport();
  exitOnly.step_journal[1].assertions = [{ name: LIVE_CLI_ASSERTIONS.exitZero, status: "pass" }];
  writeJson(path.join(scenarioRoot, ".agent-flow/reports/live-e2e-exit-only.json"), exitOnly);
  result = runScript(scenarioRoot, ["prepare", "--live-report", ".agent-flow/reports/live-e2e-exit-only.json"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Missing required CLI checks/u);
  assert.equal(result.stdout.includes("assessment_requested"), false);

  writeJson(path.join(scenarioRoot, ".agent-flow/reports/live-e2e-mismatched-command.json"), {
    ...buildLiveReport(),
    command: LIVE_CLI_COMMAND.slice(0, 2)
  });
  result = runScript(scenarioRoot, ["prepare", "--live-report", ".agent-flow/reports/live-e2e-mismatched-command.json"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /recorded command and arguments must match/u);
  assert.equal(result.stdout.includes("assessment_requested"), false);
});

test("quality prepare blocks failed checks and creates a request after passing checks", () => {
  const root = makeTempRoot();
  writeFixtureFile(root, "docs/examples/feature-brief.example.md", "# Brief\n");
  writeFixtureFile(root, "src/evidence.mjs", "export const evidence = true;\n");
  writeJson(
    path.join(root, ".agent-flow/reports/live-e2e-pass.json"),
    buildLiveReport({ evidenceRefs: ["src/evidence.mjs"] })
  );
  writeJson(path.join(root, "package.json"), {
    private: true,
    scripts: { check: "node -e \"process.exit(1)\"" }
  });
  let result = runScript(root, ["prepare"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /npm run check failed/);

  writeJson(path.join(root, "package.json"), {
    private: true,
    scripts: { check: "node -e \"console.log('fixture check passed')\"" }
  });
  result = runScript(root, ["prepare"]);
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, "assessment_requested");
});

function createFixture() {
  const root = makeTempRoot();
  const evidenceRef = "src/evidence.mjs";
  const briefRef = "docs/brief.md";
  const liveRef = ".agent-flow/reports/live-e2e-pass.json";
  const requestRef = ".agent-flow/reports/quality-assessment-request-test.json";
  const reportRef = ".agent-flow/reports/quality-assessment-test.json";
  writeFixtureFile(root, evidenceRef, "export const evidence = true;\n");
  writeFixtureFile(root, briefRef, "# Brief\n");
  const liveReport = buildLiveReport({ evidenceRefs: [evidenceRef] });
  writeJson(path.join(root, liveRef), liveReport);
  const request = {
    schema_version: REPORT_SCHEMA_VERSION,
    request_id: "quality-assessment-request-test",
    kind: "quality-assessment-request",
    evaluator: {
      kind: "skill-agent",
      ref: "skill://quality-assessment"
    },
    deterministic_check: { status: "pass" },
    live_report_ref: liveRef,
    expected_report_ref: reportRef,
    required_dimensions: REQUIRED_DIMENSIONS
  };
  const requestPath = path.join(root, requestRef);
  const reportPath = path.join(root, reportRef);
  writeJson(requestPath, request);
  request.__filePath = requestPath;

  return {
    root,
    evidenceRef,
    briefRef,
    liveRef,
    requestRef,
    reportRef,
    reportPath,
    request,
    liveReport,
    validationInput(report) {
      report.__filePath = reportPath;
      return { root, report, request, liveReport };
    }
  };
}

function buildReport(fixture) {
  return {
    schema_version: REPORT_SCHEMA_VERSION,
    report_id: "quality-assessment-test",
    kind: "quality-assessment-report",
    generated_at: "2026-07-10T01:01:01.000Z",
    evaluator: {
      kind: "skill-agent",
      ref: "skill://quality-assessment",
      mode: "post-run-outcome-quality"
    },
    assessment_request_ref: fixture.requestRef,
    assessed_live_report_ref: fixture.liveRef,
    status: "pass",
    decision: "accept",
    dimensions: Object.fromEntries(
      REQUIRED_DIMENSIONS.map((name) => [
        name,
        {
          status: "pass",
          evidence_strength: "strong",
          summary: `${name} was inspected from direct evidence.`,
          inspected_evidence_refs: [fixture.evidenceRef],
          findings: [],
          followups: []
        }
      ])
    ),
    gap_report: {
      not_evaluated_dimensions: [],
      weak_signal_dimensions: []
    },
    findings: [],
    repair_instructions: [],
    followups: [],
    evidence_refs: [fixture.requestRef, fixture.briefRef, fixture.liveRef, fixture.evidenceRef]
  };
}

function makeTempRoot() {
  const root = mkdtempSync(path.join(os.tmpdir(), "controlled-vibe-quality-"));
  tempRoots.push(root);
  return root;
}

function writeFixtureFile(root, relativePath, text) {
  const filePath = path.join(root, relativePath);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, text);
  return filePath;
}

function writeJson(filePath, value) {
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function buildLiveReport({ runHealthStatus = "pass", scenarioStatus = "pass", exitCode = 0, evidenceRefs = ["src/cli.mjs"] } = {}) {
  const healthy = runHealthStatus === "pass";
  const exitStatus = healthy && exitCode === 0 ? "pass" : "fail";
  return {
    schema_version: REPORT_SCHEMA_VERSION,
    report_id: "live-e2e-fixture",
    kind: "live-e2e-report",
    status: scenarioStatus,
    scenario_status: scenarioStatus,
    public_surface: "CLI",
    command: [...LIVE_CLI_COMMAND],
    started_at: "2026-07-10T01:01:01.000Z",
    finished_at: "2026-07-10T01:01:02.000Z",
    run_health: classifyRunHealth({ error: healthy ? null : new Error("fixture runner error") }),
    step_journal: [
      { step: "run_public_cli", status: exitStatus, exit_code: healthy ? exitCode : null },
      {
        step: "inspect_user_visible_output",
        status: scenarioStatus,
        assertions: healthy ? Object.values(LIVE_CLI_ASSERTIONS).map((name) => ({
          name,
          status: name === LIVE_CLI_ASSERTIONS.exitZero ? exitStatus :
            name === LIVE_CLI_ASSERTIONS.problemStatement ? scenarioStatus : "pass"
        })) : []
      }
    ],
    provenance: {
      git: {
        commit: "0123456789abcdef0123456789abcdef01234567",
        working_tree: "clean"
      },
      runtime: {
        node_version: process.version,
        platform: process.platform,
        arch: process.arch
      }
    },
    evidence_refs: evidenceRefs
  };
}

function runScript(root, args) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: root,
    encoding: "utf8"
  });
}
