# Security Policy

This is a privacy-focused, local-only fork of OpenWork. See [`README.md`](./README.md) for what was removed and how the app behaves on the network.

## Threat model

The goal of this fork is that **no data leaves your machine to the upstream developers**. Concretely:

- All telemetry, analytics and error-reporting (PostHog, Sentry, and every phone-home path) are removed or stubbed inert.
- The vendor cloud (Den / OpenWork Cloud), the `ee/` enterprise stack, free/anonymous inference, managed cloud uploads and provider sync are deleted or reduced to inert local stubs.
- The automatic updater is disabled.
- Outbound network access is limited to: the agent-runtime download (`registry.npmjs.org`, version-pinned with SHA-512 integrity), your own agent tasks (web fetch/search, the built-in browser, MCP servers you configure), any BYOK cloud provider key **you** add, and links **you** open.
- Every outbound host in the shipped code is declared in [`docs/enterprise/outbound-access.json`](./docs/enterprise/outbound-access.json) and enforced by the `outbound-access` check in `pnpm check`. A pull request that reaches an undeclared host fails the check.

Model traffic stays local (Ollama / LM Studio / any OpenAI-compatible endpoint you point at) unless you explicitly add a cloud provider key.

## Reporting a vulnerability

Please do not open public GitHub issues for security vulnerabilities. Report them privately to the fork maintainer via GitHub:

- Open a private security advisory for this repository (**Security → Report a vulnerability**), or
- Reach the maintainer (`@mchemyakin`) through their GitHub profile.

Please include:

- A clear description of the issue
- Reproduction steps or proof of concept
- Impact assessment
- Suggested remediation (if known)

Vulnerability reports are handled by the fork maintainer; they are not forwarded to the upstream project.

## Disclosure guidance

Please keep details private until a fix or mitigation is available and the maintainer confirms public disclosure timing.

## Known advisories

`pnpm audit --prod` may report `domutils` advisories (denial-of-service via deeply-nested HTML). The patched release requires a major-version jump that conflicts with `htmlparser2@8`, a direct dependency used for user-facing markdown rendering, so the advisory is documented rather than forced. These are DoS advisories only — not data exfiltration — and the fork's network-isolation guarantees are unaffected.