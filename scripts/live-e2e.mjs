#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";
import {
  REPORT_SCHEMA_VERSION,
  classifyRunHealth,
  classifyScenarioStatus
} from "./quality-core.mjs";

const root = process.cwd();
const reportDir = path.join(root, ".agent-flow", "reports");
mkdirSync(reportDir, { recursive: true });

const runId = `live-e2e-${timestamp()}`;
const command = [
  process.execPath,
  "src/cli.mjs",
  "brief",
  "--idea",
  "Add saved searches to the analytics dashboard",
  "--persona",
  "analyst",
  "--outcome",
  "reuse frequent filters without rebuilding them",
  "--constraint",
  "Keep the first slice local to the template CLI",
  "--constraint",
  "Expose constraints in the generated brief",
  "--non-goal",
  "Do not add sharing or permissions",
  "--non-goal",
  "Do not add server persistence"
];

const startedAt = new Date().toISOString();
const provenance = collectProvenance();
const result = spawnSync(command[0], command.slice(1), {
  cwd: root,
  encoding: "utf8"
});
const stdout = String(result.stdout ?? "");
const stderr = String(result.stderr ?? result.error?.message ?? "");
const runHealth = classifyRunHealth({ error: result.error, signal: result.signal });

const assertions = [
  assertion("process_exit_zero", result.status === 0),
  assertion("stdout_has_problem_statement", stdout.includes("## Problem Statement")),
  assertion("stdout_has_acceptance_criteria", stdout.includes("## Acceptance Criteria")),
  assertion("stdout_has_evidence_plan", stdout.includes("## Evidence Plan")),
  assertion("stdout_has_custom_constraint", stdout.includes("Keep the first slice local to the template CLI")),
  assertion("stdout_has_second_custom_constraint", stdout.includes("Expose constraints in the generated brief")),
  assertion("stdout_has_custom_non_goal", stdout.includes("Do not add sharing or permissions")),
  assertion("stdout_has_second_custom_non_goal", stdout.includes("Do not add server persistence")),
  assertion(
    "stdout_preserves_constraint_order",
    appearsInOrder(stdout, ["Keep the first slice local to the template CLI", "Expose constraints in the generated brief"])
  ),
  assertion(
    "stdout_preserves_non_goal_order",
    appearsInOrder(stdout, ["Do not add sharing or permissions", "Do not add server persistence"])
  ),
  assertion("stderr_empty", stderr.trim().length === 0)
];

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
  command: command.slice(1),
  provenance,
  step_journal: [
    {
      step: "run_public_cli",
      status: result.status === 0 ? "pass" : "fail",
      exit_code: result.status,
      stdout_excerpt: stdout.slice(0, 1200),
      stderr_excerpt: stderr.slice(0, 1200)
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
console.log(reportPath);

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
