const DEFAULT_CONSTRAINTS = [
  "Keep the first implementation slice small enough to review.",
  "Do not expand scope without an explicit follow-up.",
  "Provide deterministic checks and acceptance evidence."
];

const DEFAULT_NON_GOALS = [
  "Do not redesign unrelated flows.",
  "Do not add new infrastructure unless the plan justifies it."
];

export function buildFeatureBrief(input = {}) {
  const idea = normalizeText(input.idea);
  if (!idea) {
    throw new Error("Feature idea is required.");
  }

  const persona = normalizeText(input.persona) || "target user";
  const outcome = normalizeText(input.outcome) || `complete the scenario: ${idea}`;
  const constraints = normalizeList(input.constraints, DEFAULT_CONSTRAINTS);
  const nonGoals = normalizeList(input.nonGoals, DEFAULT_NON_GOALS);

  return {
    title: titleFromIdea(idea),
    problemStatement: idea,
    targetUser: persona,
    desiredOutcome: outcome,
    userScenario: `${persona} can ${outcome}.`,
    constraints,
    nonGoals,
    acceptanceCriteria: [
      `The ${persona} can complete the target scenario through the public interface.`,
      "The implementation keeps changes inside the approved slice.",
      "Deterministic checks pass.",
      "Live E2E evidence exists for user-facing behavior.",
      "If an independent quality assessment is required, it records no blocking gaps."
    ],
    evidencePlan: [
      "Implementation summary.",
      "Deterministic check output.",
      "Live E2E report for the target scenario.",
      "Optional quality assessment report with pass/fail dimensions when risk justifies it."
    ]
  };
}

export function renderMarkdownBrief(brief) {
  const sections = [
    ["# Feature Brief", brief.title],
    ["## Problem Statement", brief.problemStatement],
    ["## Target User", brief.targetUser],
    ["## Desired Outcome", brief.desiredOutcome],
    ["## User Scenario", brief.userScenario],
    ["## Constraints", renderList(brief.constraints)],
    ["## Non-Goals", renderList(brief.nonGoals)],
    ["## Acceptance Criteria", renderList(brief.acceptanceCriteria)],
    ["## Evidence Plan", renderList(brief.evidencePlan)]
  ];

  return sections.map(([heading, body]) => `${heading}\n\n${body}`).join("\n\n");
}

export function assessBriefCompleteness(brief) {
  const checks = [
    ["problem_statement", Boolean(normalizeText(brief.problemStatement))],
    ["target_user", Boolean(normalizeText(brief.targetUser))],
    ["desired_outcome", Boolean(normalizeText(brief.desiredOutcome))],
    ["acceptance_criteria", Array.isArray(brief.acceptanceCriteria) && brief.acceptanceCriteria.length >= 3],
    ["evidence_plan", Array.isArray(brief.evidencePlan) && brief.evidencePlan.length >= 2]
  ];

  const failed = checks.filter(([, passed]) => !passed).map(([name]) => name);

  return {
    status: failed.length === 0 ? "pass" : "fail",
    checks: Object.fromEntries(checks),
    failed
  };
}

function titleFromIdea(idea) {
  const words = idea
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);

  if (words.length === 0) {
    return "Untitled Feature";
  }

  return words.map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
}

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeList(value, fallback) {
  if (!Array.isArray(value)) {
    return [...fallback];
  }

  const normalized = value.map(normalizeText).filter(Boolean);
  return normalized.length > 0 ? normalized : [...fallback];
}

function renderList(items) {
  return items.map((item) => `- ${item}`).join("\n");
}
