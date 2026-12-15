# Contributing

ChatDraft Translator is in development. This preview supports Discord server channels and Instagram direct messages. Discord direct messages/threads and the other dedicated website integrations are deferred.

## Before you start

- Read [AGENTS.md](AGENTS.md), then run `pnpm agent:context` and read the task-routed documents it lists. Historical state and verification records are searchable on demand, not required preload.
- For work that meets the planning threshold in `AGENTS.md`, provide a file-level plan and get approval before coding.
- Keep credentials, private chat content and browser profile data out of the repository and public reports.

## Development setup

Use Node.js 24.24.0 and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm prepare:extension
```

Run the relevant checks before opening a pull request.

```sh
pnpm exec playwright install chromium
pnpm verify:agent
```

`pnpm verify:agent` runs the executable gates: formatting, lint, strict types, source size, import boundaries, docs, agent contract, unit/integration tests, both builds and the full Chromium-harness E2E. The hosted `branded-installed` job additionally runs the suite in installed Chrome and Edge from extracted archives. Use `pnpm test:e2e:branded` locally if both brands are installed.

Use synthetic text and test credentials. Clearly distinguish fixture checks, branded-browser checks, live-site checks and live Provider checks.

## Security reports

Report vulnerabilities privately using the instructions in [SECURITY.md](SECURITY.md) and GitHub's Security tab. Do not disclose vulnerability details in a public issue, discussion, pull request, screenshot or log.

## Pull requests

- Write issues, pull requests, commits, code identifiers and technical documentation in English.
- Link behavior changes to a PRD requirement and a test case.
- Keep automation current in the same pull request: update affected tests, `tests/scenario-manifest.json`, gate/CI wiring and context/evidence records. The [automation change map](docs/agent/CONTEXT.md#automation-stays-current) and [AGENTS.md](AGENTS.md) define the owner's rule; never present stale or skipped automation as verified.
- Include exact commands and actual results. Report failures and checks that could not run.
- Do not add dependencies, permissions, data retention, telemetry, website support or user-facing behavior outside the approved scope.
- Keep files cohesive and preserve the one-way module boundaries, source sizes and evidence rules enforced by the gates listed in `agent:context`.
- Never include API keys, chat messages, translation results or unredacted browser logs in screenshots or reports.
