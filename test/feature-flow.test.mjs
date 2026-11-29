import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import {
  assessBriefCompleteness,
  buildFeatureBrief,
  renderMarkdownBrief
} from "../src/feature-flow.mjs";

test("buildFeatureBrief creates acceptance and evidence sections", () => {
  const brief = buildFeatureBrief({
    idea: "Add saved searches to the dashboard",
    persona: "analyst",
    outcome: "reuse frequent filters"
  });

  assert.equal(brief.targetUser, "analyst");
  assert.match(brief.userScenario, /reuse frequent filters/);
  assert.ok(brief.acceptanceCriteria.length >= 3);
  assert.ok(brief.evidencePlan.length >= 2);
  assert.match(brief.acceptanceCriteria.at(-1), /If an independent quality assessment is required/);
  assert.match(brief.evidencePlan.at(-1), /Optional quality assessment report/);
});

test("renderMarkdownBrief includes headings used by live E2E", () => {
  const brief = buildFeatureBrief({ idea: "Export a report" });
  const markdown = renderMarkdownBrief(brief);

  assert.match(markdown, /## Problem Statement/);
  assert.match(markdown, /## Acceptance Criteria/);
  assert.match(markdown, /## Evidence Plan/);
});

test("buildFeatureBrief preserves explicit constraints and non-goals", () => {
  const brief = buildFeatureBrief({
    idea: "Add saved searches",
    constraints: ["Keep the first slice local", "Use public CLI output"],
    nonGoals: ["Do not add sharing", "Do not add server persistence"]
  });
  const markdown = renderMarkdownBrief(brief);

  assert.deepEqual(brief.constraints, ["Keep the first slice local", "Use public CLI output"]);
  assert.deepEqual(brief.nonGoals, ["Do not add sharing", "Do not add server persistence"]);
  assert.match(markdown, /Keep the first slice local/);
  assert.match(markdown, /Do not add sharing/);
});

test("buildFeatureBrief preserves default constraints and non-goals when flags are omitted", () => {
  const brief = buildFeatureBrief({ idea: "Add saved searches" });
  const markdown = renderMarkdownBrief(brief);

  assert.match(markdown, /Keep the first implementation slice small enough to review/);
  assert.match(markdown, /Do not redesign unrelated flows/);
});

test("brief CLI renders every repeated constraint and non-goal", () => {
  const result = spawnSync(
    process.execPath,
    [
      "src/cli.mjs",
      "brief",
      "--idea",
      "Add saved searches",
      "--constraint",
      "Keep the first slice local",
      "--constraint",
      "Expose every constraint",
      "--non-goal",
      "Do not add sharing",
      "--non-goal",
      "Do not add persistence"
    ],
    { encoding: "utf8" }
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Keep the first slice local/);
  assert.match(result.stdout, /Expose every constraint/);
  assert.match(result.stdout, /Do not add sharing/);
  assert.match(result.stdout, /Do not add persistence/);
  assert.ok(result.stdout.indexOf("Keep the first slice local") < result.stdout.indexOf("Expose every constraint"));
  assert.ok(result.stdout.indexOf("Do not add sharing") < result.stdout.indexOf("Do not add persistence"));
});

test("brief CLI renders default constraints and non-goals when repeatable flags are omitted", () => {
  const result = spawnSync(process.execPath, ["src/cli.mjs", "brief", "--idea", "Add saved searches"], {
    encoding: "utf8"
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Keep the first implementation slice small enough to review/);
  assert.match(result.stdout, /Do not redesign unrelated flows/);
});

test("brief CLI rejects unknown flags deterministically", () => {
  const result = spawnSync(process.execPath, ["src/cli.mjs", "brief", "--idea", "Export", "--unknown", "x"], {
    encoding: "utf8"
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown flag: --unknown/);
});

test("assessBriefCompleteness fails incomplete briefs", () => {
  const assessment = assessBriefCompleteness({
    problemStatement: "",
    targetUser: "operator",
    desiredOutcome: "finish setup",
    acceptanceCriteria: [],
    evidencePlan: []
  });

  assert.equal(assessment.status, "fail");
  assert.ok(assessment.failed.includes("problem_statement"));
  assert.ok(assessment.failed.includes("acceptance_criteria"));
});
