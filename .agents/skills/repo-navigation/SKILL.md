---
name: repo-navigation
description: Orient in a repository before planning or editing. Use when a SWE agent needs to understand project structure, commands, source-of-truth documents, affected areas, or local rules before implementing a feature or fixing a bug.
---

# Repo Navigation

Use this skill to gather enough context before planning or editing.

## Process

1. Read `AGENTS.md`, then the nearest local `AGENTS.md` if one exists.
2. Read `README.md` and `WORKFLOW.md` if the task concerns feature flow or acceptance.
3. Identify the change class: docs, template, skill, script, demo code, workflow, test, or tooling.
4. Use fast search to find the owning source of truth:
   - `rg --files`
   - `rg "<domain term>"`
   - package scripts and tests
5. List affected surfaces:
   - docs/templates;
   - code;
   - tests;
   - public interfaces;
   - live E2E or quality assessment scripts.
6. Classify repository readiness:
   - `ready` when owner files, checks, and public evidence are known;
   - `ready_with_gaps` when named gaps do not block the first slice;
   - `blocked` when a source-of-truth conflict or missing decision makes implementation unsafe.
7. Do not edit for feature work until the plan identifies scope, checks, and acceptance evidence.

## Output

Return:

- files and docs read;
- likely owner files;
- change class;
- affected surfaces;
- readiness status with evidence, conflicts, and missing information;
- recommended next workflow or skill.

For a durable handoff, use `docs/templates/repository-readiness.md`.
