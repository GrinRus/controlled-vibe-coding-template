#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";
import {
  buildAssessmentRequest,
  renderMarkdownSummary,
  validateAssessmentReport,
  validateLiveReportContract
} from "./quality-core.mjs";

const root = process.cwd();
const reportDir = path.join(root, ".agent-flow", "reports");

try {
  const { command, flags } = parseArguments(process.argv.slice(2));
  const exitCode = command === "prepare" ? prepare(flags) : assess(flags);
  process.exitCode = exitCode;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

function prepare(flags) {
  const liveReportPath = resolveLiveReport(flags["live-report"]);
  const briefPath = resolveExistingPath(flags.brief ?? "docs/examples/feature-brief.example.md", "Feature brief");
  const liveReport = readJson(liveReportPath, "Live E2E report");
  const liveContract = validateLiveReportContract(liveReport);
  if (!liveContract.ok) {
    const details = liveContract.issues.map((item) => `- ${item.field}: ${item.message}`).join("\n");
    throw new Error(`Quality assessment is blocked: the live E2E report contract is invalid. Rerun npm run live:e2e.\n${details}`);
  }
  const scenarioStatus = liveReport.scenario_status;

  if (liveReport.run_health?.status !== "pass") {
    throw new Error("Quality assessment is blocked: the latest live E2E run health is not pass.");
  }
  if (scenarioStatus !== "pass") {
    throw new Error("Quality assessment is blocked: the public live E2E scenario did not pass.");
  }

  const check = runDeterministicCheck();
  if (check.status !== "pass") {
    throw new Error(
      `Quality assessment is blocked: npm run check failed.\n${check.stderrExcerpt || check.stdoutExcerpt}`
    );
  }

  const changes = collectChangedPaths();
  const stamp = timestamp();
  const request = buildAssessmentRequest({
    timestamp: stamp,
    generatedAt: new Date().toISOString(),
    briefRef: relativeRef(briefPath),
    liveReportRef: relativeRef(liveReportPath),
    liveEvidenceRefs: normalizeEvidenceRefs(liveReport.evidence_refs),
    checkResult: check,
    changeDetectionStatus: changes.status,
    changedPaths: changes.paths
  });

  mkdirSync(reportDir, { recursive: true });
  const requestPath = path.join(reportDir, `${request.request_id}.json`);
  writeFileSync(requestPath, `${JSON.stringify(request, null, 2)}\n`);

  console.log(
    JSON.stringify(
      {
        status: "assessment_requested",
        assessment_request_file: relativeRef(requestPath),
        expected_assessment_report_file: request.expected_report_ref,
        next_action: "Use the quality-assessment skill to inspect evidence and write the expected JSON report."
      },
      null,
      2
    )
  );
  return 0;
}

function assess(flags) {
  if (!flags.report) {
    throw new Error("Missing --report <path>. Run npm run quality:prepare, then use the quality-assessment skill.");
  }

  const reportPath = resolveExistingPath(flags.report, "Quality assessment report");
  const report = readJson(reportPath, "Quality assessment report");
  report.__filePath = reportPath;
  const requestPath = resolveExistingPath(report.assessment_request_ref, "Assessment request");
  const request = readJson(requestPath, "Assessment request");
  request.__filePath = requestPath;
  const liveReportPath = resolveExistingPath(request.live_report_ref, "Assessed live report");
  const liveReport = readJson(liveReportPath, "Assessed live report");
  const validation = validateAssessmentReport({ root, report, request, liveReport });

  if (!validation.ok) {
    console.error("Quality assessment report is invalid:");
    for (const item of validation.issues) {
      console.error(`- ${item.field}: ${item.message}`);
    }
    return 1;
  }

  const markdownPath = reportPath.replace(/\.json$/u, ".md");
  writeFileSync(markdownPath, renderMarkdownSummary({ report, gate: validation.gate }));

  console.log(`quality assessment ${report.decision}`);
  console.log(relativeRef(reportPath));
  console.log(relativeRef(markdownPath));
  return validation.gate.accepted ? 0 : 1;
}

function runDeterministicCheck() {
  const result = spawnSync("npm", ["run", "check"], {
    cwd: root,
    encoding: "utf8",
    env: process.env
  });
  return {
    status: result.status === 0 ? "pass" : "fail",
    exitCode: result.status,
    stdoutExcerpt: String(result.stdout ?? "").slice(-3000),
    stderrExcerpt: String(result.stderr ?? result.error?.message ?? "").slice(-3000)
  };
}

function collectChangedPaths() {
  const commands = [
    ["diff", "--name-only", "-z"],
    ["diff", "--cached", "--name-only", "-z"],
    ["ls-files", "--others", "--exclude-standard", "-z"]
  ];
  const results = commands.map((args) =>
    spawnSync("git", args, {
      cwd: root,
      encoding: "utf8"
    })
  );
  if (results.some((result) => result.status !== 0)) {
    return { status: "unavailable", paths: [] };
  }

  const paths = results
    .flatMap((result) => String(result.stdout ?? "").split("\0"))
    .map((entry) => entry.trim())
    .filter(Boolean)
    .filter((entry) => !entry.startsWith(".agent-flow/") && !entry.startsWith("article/"));
  return { status: "available", paths: [...new Set(paths)].sort() };
}

function resolveLiveReport(input) {
  if (input) return resolveExistingPath(input, "Live E2E report");
  if (!existsSync(reportDir)) {
    throw new Error("No live E2E reports found. Run: npm run live:e2e");
  }
  const latest = readdirSync(reportDir)
    .filter((file) => file.startsWith("live-e2e-") && file.endsWith(".json"))
    .sort()
    .at(-1);
  if (!latest) {
    throw new Error("No live E2E reports found. Run: npm run live:e2e");
  }
  return path.join(reportDir, latest);
}

function parseArguments(args) {
  const command = args[0] && !args[0].startsWith("--") ? args[0] : "assess";
  if (!new Set(["prepare", "assess"]).has(command)) {
    throw new Error(`Unknown quality command: ${command}`);
  }
  const flagArgs = command === args[0] ? args.slice(1) : args;
  const flags = {};
  for (let index = 0; index < flagArgs.length; index += 2) {
    const flag = flagArgs[index];
    const value = flagArgs[index + 1];
    if (!flag?.startsWith("--") || !value || value.startsWith("--")) {
      throw new Error(`Expected --flag <value>, got: ${flagArgs.slice(index).join(" ")}`);
    }
    const name = flag.slice(2);
    if (!new Set(["brief", "live-report", "report"]).has(name)) {
      throw new Error(`Unknown flag: --${name}`);
    }
    flags[name] = value;
  }
  return { command, flags };
}

function resolveExistingPath(input, label) {
  if (typeof input !== "string" || input.trim() === "") {
    throw new Error(`${label} path is missing.`);
  }
  const resolved = path.isAbsolute(input) ? input : path.join(root, input);
  if (!existsSync(resolved)) {
    throw new Error(`${label} not found: ${input}`);
  }
  return resolved;
}

function readJson(filePath, label) {
  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch (error) {
    throw new Error(`${label} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function normalizeEvidenceRefs(refs) {
  if (!Array.isArray(refs)) return [];
  return refs
    .filter((item) => typeof item === "string" && item.trim() !== "")
    .map((item) => relativeRef(path.isAbsolute(item) ? item : path.join(root, item)));
}

function relativeRef(filePath) {
  return path.relative(root, filePath).split(path.sep).join("/");
}

function timestamp() {
  return new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
}
