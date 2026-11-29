#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const requiredFiles = [
  "AGENTS.md",
  "WORKFLOW.md",
  "README.md",
  "CHANGELOG.md",
  "package.json",
  ".node-version",
  ".github/workflows/check.yml",
  "scripts/live-e2e.mjs",
  "scripts/quality-assess.mjs",
  "scripts/quality-core.mjs",
  "test/quality-assessment.test.mjs",
  "docs/guides/adoption-guide.md",
  "docs/guides/ci.md",
  "docs/guides/flow-rationale.md",
  "docs/checklists/first-feature.md",
  "docs/examples/bad-acceptance.example.md",
  "docs/examples/bad-handoff.example.md",
  "docs/examples/evidence-package.example.md",
  "docs/examples/feature-brief.example.md",
  "docs/examples/llm-discussion.example.md",
  "docs/examples/planning-response.example.md",
  "docs/examples/implementation-request.example.md",
  "docs/examples/acceptance-summary.example.md",
  "docs/examples/quality-assessment-request.example.json",
  "docs/examples/quality-assessment-report.example.json",
  "docs/examples/quality-assessment-summary.example.md",
  "docs/templates/agent-final-report.md",
  "docs/templates/backlog-dependency-graph.md",
  "docs/templates/feature-brief.md",
  "docs/templates/follow-up-slice.md",
  "docs/templates/project-discovery-pack.md",
  "docs/templates/repository-readiness.md",
  "docs/templates/planning-request.md",
  "docs/templates/implementation-request.md",
  "docs/templates/live-e2e-scenario.md",
  "docs/templates/acceptance-report.md",
  "docs/templates/quality-assessment.md",
  "docs/tools/mcp-and-skills-catalog.md",
  ".agents/skills/repo-navigation/SKILL.md",
  ".agents/skills/feature-planning/SKILL.md",
  ".agents/skills/live-e2e-acceptance/SKILL.md",
  ".agents/skills/quality-assessment/SKILL.md"
];

const missing = requiredFiles.filter((file) => !existsSync(path.join(root, file)));
if (missing.length > 0) {
  console.error("Missing required files:");
  for (const file of missing) {
    console.error(`- ${file}`);
  }
  process.exit(1);
}

for (const file of requiredFiles.filter((item) => item.endsWith("SKILL.md"))) {
  validateSkill(path.join(root, file));
}

for (const file of requiredFiles.filter((item) => item.endsWith(".json"))) {
  JSON.parse(readFileSync(path.join(root, file), "utf8"));
}

validateQualityWorkflow();
validateControlLevelsAndDemo();

const testResult = spawnSync(process.execPath, ["--test"], {
  cwd: root,
  stdio: "inherit"
});

if (testResult.status !== 0) {
  process.exit(testResult.status ?? 1);
}

console.log("check passed");

function validateSkill(filePath) {
  const text = readFileSync(filePath, "utf8");
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/);

  if (!frontmatter) {
    throw new Error(`${filePath} is missing YAML frontmatter`);
  }

  if (!/^name:\s+[a-z0-9-]+\s*$/m.test(frontmatter[1])) {
    throw new Error(`${filePath} is missing a valid name field`);
  }

  if (!/^description:\s+.{40,}$/m.test(frontmatter[1])) {
    throw new Error(`${filePath} needs a descriptive description field`);
  }
}

function validateQualityWorkflow() {
  const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  if (packageJson.scripts?.["quality:prepare"] !== "node scripts/quality-assess.mjs prepare") {
    throw new Error("package.json must expose the quality:prepare request command");
  }
  if (packageJson.scripts?.["quality:assess"] !== "node scripts/quality-assess.mjs assess") {
    throw new Error("package.json must expose the quality:assess report gate");
  }

  const workflowFiles = [
    "README.md",
    "WORKFLOW.md",
    "docs/checklists/first-feature.md",
    "docs/guides/adoption-guide.md",
    "docs/guides/ci.md",
    "docs/examples/evidence-package.example.md",
    "docs/examples/bad-acceptance.example.md"
  ];
  for (const file of workflowFiles) {
    const text = readFileSync(path.join(root, file), "utf8");
    if (!text.includes("npm run quality:prepare")) {
      throw new Error(`${file} must include the quality:prepare step`);
    }
    if (!text.includes("npm run quality:assess -- --report")) {
      throw new Error(`${file} must include the report validation step`);
    }
    if (/^\s*npm run quality:assess\s*$/mu.test(text)) {
      throw new Error(`${file} still documents the removed one-command quality flow`);
    }
  }

  const qualityScript = readFileSync(path.join(root, "scripts/quality-assess.mjs"), "utf8");
  if (/dimension\([^,]+,\s*true/du.test(qualityScript)) {
    throw new Error("quality-assess.mjs must not hard-code passing dimensions");
  }
}

function validateControlLevelsAndDemo() {
  const levelFiles = ["README.md", "WORKFLOW.md", "docs/guides/flow-rationale.md"];
  for (const file of levelFiles) {
    const text = readFileSync(path.join(root, file), "utf8");
    for (const level of ["Minimal", "Practical", "Extended"]) {
      if (!text.includes(level)) {
        throw new Error(`${file} must document the ${level} control level`);
      }
    }
  }

  const levelContracts = [
    ["README.md", "Extended:\nPractical + optional dependency graph"],
    ["docs/guides/flow-rationale.md", "Extended:\nPractical + optional dependency graph"],
    ["docs/tools/mcp-and-skills-catalog.md", "### Minimal\n\n- `AGENTS.md`\n- explicit goal and boundaries"],
    ["docs/tools/mcp-and-skills-catalog.md", "### Practical\n\n- Minimal setup\n- feature brief and planning request templates"],
    ["docs/tools/mcp-and-skills-catalog.md", "### Extended\n\n- Practical setup\n- optional quality assessment template"],
    ["docs/examples/planning-response.example.md", "quality assessment is optional when risk justifies it"]
  ];
  for (const [file, requiredText] of levelContracts) {
    const text = readFileSync(path.join(root, file), "utf8");
    if (!text.includes(requiredText)) {
      throw new Error(`${file} contradicts the Minimal/Practical/Extended ownership contract`);
    }
  }

  const readme = readFileSync(path.join(root, "README.md"), "utf8");
  const workflow = readFileSync(path.join(root, "WORKFLOW.md"), "utf8");
  if (!readme.includes("Development Acceptance Versus Product Evaluation")) {
    throw new Error("README.md must separate development acceptance from product evaluation");
  }
  if (!workflow.includes("Development Acceptance Versus Product Evaluation")) {
    throw new Error("WORKFLOW.md must separate development acceptance from product evaluation");
  }

  const brief = readFileSync(path.join(root, "docs/examples/feature-brief.example.md"), "utf8");
  const badHandoff = readFileSync(path.join(root, "docs/examples/bad-handoff.example.md"), "utf8");
  const featureFlow = readFileSync(path.join(root, "src/feature-flow.mjs"), "utf8");
  if (!brief.includes("Saved searches are not the product")) {
    throw new Error("Feature brief must identify saved searches as demo content");
  }
  if (!badHandoff.includes("The product idea is not the implementation target")) {
    throw new Error("Bad handoff correction must resolve the demo category error before planning");
  }
  if (!featureFlow.includes("If an independent quality assessment is required")) {
    throw new Error("Generated briefs must present the quality judge as an optional gate");
  }
}
