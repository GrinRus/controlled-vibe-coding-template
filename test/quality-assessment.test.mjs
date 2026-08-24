import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import {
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
  const unhealthy = classifyRunHealth({ error: new Error("spawn failed"), signal: null });
  assert.deepEqual(unhealthy, {
    status: "fail",
    owner: "environment-tooling",
    phase: "public_cli_execution",
    failure_class: "process_spawn_failed",
    summary: "spawn failed"
  });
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

test("buildAssessmentRequest contains the judge rubric without quality verdicts", () => {
  const request = buildAssessmentRequest({
    timestamp: "20260710010101",
    generatedAt: "2026-07-10T01:01:01.000Z",
    briefRef: "docs/brief.md",
    liveReportRef: ".agent-flow/reports/live-e2e.json",
    liveEvidenceRefs: ["src/cli.mjs"],
    checkResult: { status: "pass", exitCode: 0, stdoutExcerpt: "ok", stderrExcerpt: "" },
    changeDetectionStatus: "available",
    changedPaths: ["scripts/quality-assess.mjs"]
  });

  assert.deepEqual(request.required_dimensions, REQUIRED_DIMENSIONS);
  assert.equal(request.schema_version, REPORT_SCHEMA_VERSION);
  assert.equal(request.evaluator.ref, "skill://quality-assessment");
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

function buildLiveReport({ runHealthStatus = "pass", scenarioStatus = "pass", evidenceRefs = [] } = {}) {
  return {
    schema_version: REPORT_SCHEMA_VERSION,
    kind: "live-e2e-report",
    status: scenarioStatus,
    scenario_status: scenarioStatus,
    run_health: { status: runHealthStatus },
    provenance: {
      git: {
        commit: "0123456789abcdef",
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
