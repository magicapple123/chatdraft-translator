# Contributing

ChatDraft Translator is in development. This preview supports Discord server channels and Instagram direct messages. Discord direct messages/threads and the other dedicated website integrations are deferred.

## Before you start

- Read [AGENTS.md](AGENTS.md), the [product requirements](docs/product/PRD.md), and the relevant architecture and test documents.
- Check the [task board](docs/development/TASK_BOARD.md) and current [handoff](docs/development/HANDOFF.md).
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
pnpm format:check
pnpm lint
pnpm typecheck
pnpm check:sizes
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build:chrome
pnpm build:edge
```

Use synthetic text and test credentials. Clearly distinguish fixture checks, branded-browser checks, live-site checks and live Provider checks.

## Security reports

Report vulnerabilities privately using the instructions in [SECURITY.md](SECURITY.md) and GitHub's Security tab. Do not disclose vulnerability details in a public issue, discussion, pull request, screenshot or log.

## Pull requests

- Write issues, pull requests, commits, code identifiers and technical documentation in English.
- Link behavior changes to a PRD requirement and a test case.
- Include exact commands and actual results. Report failures and checks that could not run.
- Do not add dependencies, permissions, data retention, telemetry, website support or user-facing behavior outside the approved scope.
- Keep files cohesive, preserve the one-way module boundaries and follow the file-size rules in `AGENTS.md`.
- Never include API keys, chat messages, translation results or unredacted browser logs in screenshots or reports.
