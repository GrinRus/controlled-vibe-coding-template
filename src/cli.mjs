#!/usr/bin/env node
import { buildFeatureBrief, renderMarkdownBrief } from "./feature-flow.mjs";

const args = process.argv.slice(2);
const command = args.shift();

if (command !== "brief") {
  printUsage();
  process.exit(command ? 1 : 0);
}

try {
  const flags = parseFlags(args);
  const brief = buildFeatureBrief({
    idea: flags.idea,
    persona: flags.persona,
    outcome: flags.outcome,
    constraints: flags.constraints,
    nonGoals: flags.nonGoals
  });

  console.log(renderMarkdownBrief(brief));
} catch (error) {
  console.error(`error: ${error.message}`);
  printUsage();
  process.exit(1);
}

function parseFlags(tokens) {
  const flags = {
    constraints: [],
    nonGoals: []
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token.startsWith("--")) {
      throw new Error(`Unexpected argument: ${token}`);
    }

    const key = token.slice(2);
    const value = tokens[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }

    addFlag(flags, key, value);
    index += 1;
  }

  return flags;
}

function addFlag(flags, key, value) {
  if (key === "constraint") {
    flags.constraints.push(value);
    return;
  }

  if (key === "non-goal") {
    flags.nonGoals.push(value);
    return;
  }

  if (key === "idea" || key === "persona" || key === "outcome") {
    flags[key] = value;
    return;
  }

  throw new Error(`Unknown flag: --${key}`);
}

function printUsage() {
  console.error(
    "usage: node src/cli.mjs brief --idea <text> [--persona <text>] [--outcome <text>] [--constraint <text> ...] [--non-goal <text> ...]"
  );
}
