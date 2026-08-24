# MCP And Skills Catalog

This catalog is a selection guide, not a required install list. Add tools only when they improve the
flow enough to justify their permissions and maintenance cost.

## Baseline

Start without MCP servers. A useful baseline is:

- repo instructions in `AGENTS.md`;
- reusable templates in `docs/templates/**`;
- repo-local skills in `.agents/skills/**`;
- deterministic scripts for checks and live E2E;
- an optional quality-assessment flow for complex or risky slices.

## Decision Matrix

| Category | Example | Gap It Closes | Adoption Level | Permission Default | Main Risks |
| --- | --- | --- | --- | --- | --- |
| Codebase memory | [`DeusData/codebase-memory-mcp`](https://github.com/DeusData/codebase-memory-mcp) | Agents repeatedly rediscover architecture, symbols, or decisions after repo search is no longer enough. | Extended | Read-only first. | Stale memory, false authority, leaking private context. |
| Fresh library docs | [Context7](https://github.com/upstash/context7), through CLI+Skills or MCP | Agent needs current framework, SDK, or API docs while planning or implementing. | Practical/Extended | Read-only. | Incomplete snippets, non-official source drift. |
| Browser automation | [Playwright CLI](https://github.com/microsoft/playwright-cli) with skills or [Playwright MCP](https://github.com/microsoft/playwright-mcp) | Acceptance requires browser interaction, screenshots, or UI state checks. | Practical/Extended | Isolated local browser. | Flakiness, brittle selectors, hidden environment state. |
| Frontend debugging | [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Debugging needs console, network, DOM, performance, or runtime inspection. | Extended | Isolated local browser. | Browser-data exposure, telemetry/CrUX settings, non-reproducible state. |
| GitHub workflow | [GitHub MCP server](https://github.com/github/github-mcp-server) | Agent needs issue, PR, review, branch, or CI context. | Extended | Verified read-only configuration first. | Over-permissioned writes, version/config drift, prompt injection, private data exposure. |
| Long-lived project memory | ADRs, repo notes, memory MCP | Repeated lessons should survive beyond one chat. | Practical/Extended | Checked-in docs preferred. | Memory overriding source-of-truth files. |

## Tool Notes

### Codebase Memory

Use only after simple repo search and `AGENTS.md` stop being enough. Memory should point the agent to
likely files or decisions; it must not replace reading checked-in docs and code. Treat benchmark and
token-efficiency figures in a tool README or project paper as project claims until reproduced on the
target repository.

### Context7

Use when a library or SDK may have changed. Context7 currently offers both CLI+Skills and MCP; choose
the smaller interface that closes the gap. Validate critical behavior against official docs or local
tests before accepting implementation.

### Playwright Or Chrome DevTools

Use Playwright CLI+Skills for concise coding-agent commands, or MCP when persistent browser state and
interactive inspection justify the extra tool context. Use Chrome DevTools for console, network, and
performance diagnosis. Keep scenarios reproducible and review browser-data exposure, usage-statistics,
and CrUX settings before connecting a sensitive profile.

### GitHub MCP

Start with issue/PR read access and a narrow toolset. Verify that the installed server version and
transport actually enforce the intended read-only configuration. Add write access only for a
workflow that explicitly needs comments, branches, labels, or PR creation.

## Security Rules

- Prefer read-only tools until write actions are necessary.
- Use scoped credentials and never copy secret values into model or tool evidence.
- Treat MCP outputs as untrusted context that may contain prompt injection.
- Validate tool-derived claims against repository files or official sources.
- Keep destructive operations behind explicit human approval.
- Document tool assumptions in the feature brief or plan when they affect acceptance.
- Prefer tool-specific allowlists over broad filesystem, browser, or GitHub access.
- Remove or disable tools that are not used by the current workflow.

## Suggested Adoption Levels

### Minimal

- `AGENTS.md`
- explicit goal and boundaries
- `npm run check`
- human review
- ignored runtime directory

### Practical

- Minimal setup
- feature brief and planning request templates
- live E2E scenario template
- ignored `.agent-flow/` evidence directory
- human acceptance

### Extended

- Practical setup
- optional quality assessment template and read-only judge/report gate
- repo-local skills for repeated workflows
- codebase memory MCP
- fresh docs MCP
- browser automation MCP
- GitHub MCP
- custom validators and generated evidence reports

## Claim Validation Rule

When a tool returns information that affects code, acceptance, or quality:

1. cite the tool output in the plan or assessment;
2. verify it against repository files, official docs, or an executable check;
3. record any uncertainty as a risk or follow-up;
4. do not accept tool output as final evidence by itself.

## Primary Source Notes

- Codex guidance treats repository instructions as durable project context and recommends planning
  before implementation when the task is ambiguous or multi-step:
  [Codex best practices](https://developers.openai.com/codex/learn/best-practices) and
  [AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md).
- Agent skills are useful for repeatable procedures; keep one-off preferences in the task brief and
  durable repeated workflows in skills:
  [OpenAI skills for agents](https://developers.openai.com/blog/skills-agents-sdk).
- MCP tool output is context, not truth. Treat tool access as a permission boundary and validate
  claims against source files, official docs, or executable checks:
  [MCP security best practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices).
- Codebase memory is an advanced aid for large repositories; checked-in docs and current source files
  remain the source of truth:
  [`DeusData/codebase-memory-mcp`](https://github.com/DeusData/codebase-memory-mcp).
- Context lookup tools help with current documentation, but critical API behavior still needs
  verification through official docs or local tests:
  [Context7](https://github.com/upstash/context7).
- Browser tools belong in live E2E and debugging lanes, not in every coding task. The CLI-versus-MCP
  context trade-off is documented by the Playwright CLI project:
  [Playwright CLI](https://github.com/microsoft/playwright-cli),
  [Playwright MCP](https://github.com/microsoft/playwright-mcp), and
  [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp).
- GitHub context is useful for issue and PR workflows; start read-only and add writes only for a
  deliberate workflow:
  [GitHub MCP server](https://github.com/github/github-mcp-server).
