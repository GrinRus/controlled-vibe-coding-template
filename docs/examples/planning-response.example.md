# Planning Response Example

This is a constructed template answer, not a transcript from a production project or saved-search
implementation. It shows the expected shape before editing.

## Context Found

- Repo workflow requires a structured brief, bounded slice, checks, and live E2E. An independent
  quality assessment is optional when risk justifies it.
- The feature affects the public demo CLI, so live E2E is required.
- Saved searches are demo content only; the repository should stay a portable template.

## Proposed Slices

| Slice | Outcome | Acceptance |
| --- | --- | --- |
| S1 repeatable brief flags | Accept repeated `--constraint` and `--non-goal` flags and render them. | Unit tests and public CLI live E2E prove custom fields appear. |
| S2 richer prompt templates | Add optional prompt snippets that show how to turn discussion into a brief. | Docs examples stay consistent with the CLI output. |
| S3 config-file input | Allow reading brief fields from a file. | CLI tests cover file input and precedence. |

## First Slice Plan

Implement S1 only.

In scope:

- parse repeatable `--constraint` and `--non-goal` flags;
- pass those lists into the existing brief builder;
- reject unknown flags deterministically;
- tests for explicit values and omitted defaults;
- live E2E assertion for the public CLI output;
- example updates that show the full feature flow.

Out of scope:

- dashboard UI or saved-search product logic;
- persistence, sharing, permissions, or storage;
- external dependencies;
- config-file input.

## Checks And Acceptance Evidence

- Deterministic: `npm run check`.
- Live E2E: run `npm run live:e2e` and verify generated CLI markdown includes supplied constraints
  and non-goals.
- Optional quality assessment for a risky review: traceability, implementation completeness,
  scenario correctness, test adequacy, maintainability, and evidence strength.

## Risks And Open Questions

- If flag parsing grows further, use a small parser library only after the dependency is justified.
- If users need larger briefs, add file-based input as a separate slice.
