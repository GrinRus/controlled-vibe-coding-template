#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";
import {
  LIVE_CLI_ASSERTIONS as checks,
  LIVE_CLI_COMMAND,
  LIVE_CLI_CONSTRAINTS,
  LIVE_CLI_NON_GOALS,
  REPORT_SCHEMA_VERSION,
  classifyRunHealth,
  classifyScenarioStatus
} from "./quality-core.mjs";

const root = process.cwd();
const reportDir = path.join(root, ".agent-flow", "reports");
mkdirSync(reportDir, { recursive: true });

const runId = `live-e2e-${timestamp()}`;

const startedAt = new Date().toISOString();
const provenance = collectProvenance();
const result = spawnSync(process.execPath, LIVE_CLI_COMMAND, {
  cwd: root,
  encoding: "utf8"
});
const stdout = String(result.stdout ?? "");
const runHealth = classifyRunHealth({ error: result.error, signal: result.signal });
const exitCode = runHealth.status === "pass" ? result.status : null;

const assertions = runHealth.status === "pass" ? [
  assertion(checks.exitZero, exitCode === 0),
  assertion(checks.problemStatement, stdout.includes("## Problem Statement")),
  assertion(checks.acceptanceCriteria, stdout.includes("## Acceptance Criteria")),
  assertion(checks.evidencePlan, stdout.includes("## Evidence Plan")),
  assertion(checks.firstConstraint, stdout.includes(LIVE_CLI_CONSTRAINTS[0])),
  assertion(checks.secondConstraint, stdout.includes(LIVE_CLI_CONSTRAINTS[1])),
  assertion(checks.firstNonGoal, stdout.includes(LIVE_CLI_NON_GOALS[0])),
  assertion(checks.secondNonGoal, stdout.includes(LIVE_CLI_NON_GOALS[1])),
  assertion(checks.constraintOrder, appearsInOrder(stdout, LIVE_CLI_CONSTRAINTS)),
  assertion(checks.nonGoalOrder, appearsInOrder(stdout, LIVE_CLI_NON_GOALS)),
  assertion(checks.emptyStderr, String(result.stderr ?? "").trim().length === 0)
] : [];

const scenarioStatus = classifyScenarioStatus({ runHealth, assertions });
const report = {
  schema_version: REPORT_SCHEMA_VERSION,
  report_id: runId,
  kind: "live-e2e-report",
  status: scenarioStatus,
  scenario_status: scenarioStatus,
  started_at: startedAt,
  finished_at: new Date().toISOString(),
  public_surface: "CLI",
  command: LIVE_CLI_COMMAND,
  provenance,
  step_journal: [
    {
      step: "run_public_cli",
      status: exitCode === 0 ? "pass" : "fail",
      exit_code: exitCode
    },
    {
      step: "inspect_user_visible_output",
      status: scenarioStatus,
      assertions
    }
  ],
  run_health: runHealth,
  evidence_refs: [
    "src/cli.mjs",
    "src/feature-flow.mjs",
    "test/feature-flow.test.mjs"
  ]
};

const reportPath = path.join(reportDir, `${runId}.json`);
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(`live E2E ${scenarioStatus}`);
console.log(path.relative(root, reportPath).split(path.sep).join("/"));

if (scenarioStatus !== "pass") {
  process.exit(1);
}

function assertion(name, passed) {
  return {
    name,
    status: passed ? "pass" : "fail"
  };
}

function appearsInOrder(text, values) {
  let previousIndex = -1;
  for (const value of values) {
    const index = text.indexOf(value, previousIndex + 1);
    if (index === -1 || index <= previousIndex) return false;
    previousIndex = index;
  }
  return true;
}

function collectProvenance() {
  const revision = runGit(["rev-parse", "HEAD"]);
  const status = runGit(["status", "--porcelain", "--untracked-files=normal"]);
  const gitAvailable = revision.ok && status.ok;

  return {
    git: {
      commit: gitAvailable ? revision.output : null,
      working_tree: gitAvailable ? (status.output === "" ? "clean" : "dirty") : "unavailable"
    },
    runtime: {
      node_version: process.version,
      platform: process.platform,
      arch: process.arch
    }
  };
}

function runGit(args) {
  const result = spawnSync("git", args, {
    cwd: root,
    encoding: "utf8"
  });
  return {
    ok: result.status === 0,
    output: String(result.stdout ?? "").trim()
  };
}

function timestamp() {
  return new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
}
