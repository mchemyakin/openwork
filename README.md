# OpenWork — local-only fork

A privacy-focused fork of [OpenWork](https://github.com/different-ai/openwork) (MIT): a desktop app for macOS, Windows and Linux where AI agents do real work on your own files, built on [OpenCode](https://opencode.ai).

**This fork runs entirely against local models and sends nothing to the upstream developers.** All telemetry, analytics, vendor cloud (Den / OpenWork Cloud), the `ee/` enterprise stack, free/anonymous inference, managed cloud uploads and provider sync, and the automatic updater have been removed or stubbed inert. The agent keeps full internet access for its own tasks (web fetch/search, the built-in browser, and any MCP servers **you** configure).

> This is an independent fork. It is not affiliated with, endorsed by, or supported by different-ai / openworklabs.com. Upstream links are kept only where a feature opens them at your explicit request (for example documentation or feedback links).

## What changes from upstream

- **Local models only, by default.** Models come from Ollama, LM Studio, or any OpenAI-compatible endpoint you point at. No first-party model catalog, no hosted inference gateway.
- **Zero telemetry / analytics.** PostHog, Sentry and every phone-home path are removed or stubbed. Nothing is reported to the developers.
- **No vendor cloud.** The `ee/` enterprise stack (Den control plane, gateway, cloud MCP, cloud uploads, provider sync, free auto-inference) is deleted; the remaining cloud-touching code paths are inert local stubs.
- **No automatic updates.** The auto-updater is disabled; install updates manually from this repository's releases.
- **Network isolation is enforced.** Every outbound host in the shipped code is declared in [`docs/enterprise/outbound-access.json`](./docs/enterprise/outbound-access.json) and checked by `pnpm check` (`outbound-access`). See [Network behaviour](#network-behaviour).

## Requirements

- **Node.js** `>=24.24.0 <25`
- **pnpm** `11.4.0` (pinned via `packageManager`; use `corepack enable`)

## Build and run

```bash
pnpm install        # install workspace dependencies (native modules compile)
pnpm dev            # run the desktop app in development mode
# or
pnpm build          # production build
```

Targeted verification you can run locally:

```bash
node scripts/check-outbound-access.mjs   # network-isolation manifest check
pnpm --filter @openwork/app typecheck    # app typecheck
pnpm --filter @openwork/desktop typecheck:electron
```

## Using local models

1. Install [Ollama](https://ollama.com) (or LM Studio) and pull a model, e.g. `ollama pull qwen2.5-coder:7b`.
2. Ollama serves an OpenAI-compatible API on `http://127.0.0.1:11434` — that is loopback traffic and never leaves your machine.
3. In the app, add the local provider through the model picker / settings, or declare it in your workspace `opencode.jsonc`.

You may also bring your own key for a cloud provider (Anthropic, OpenAI, etc.) if you want one — that is an explicit, opt-in choice and the only way model traffic leaves your machine.

## Network behaviour

The app is local-first. Outbound network access is limited to:

| Purpose | Host(s) | When |
|---|---|---|
| Agent runtime download | `registry.npmjs.org` | On first run / cache miss; version-pinned with SHA-512 integrity verification |
| Agent tasks | whatever you allow | `webfetch` / `websearch`, the built-in browser, and MCP servers **you** configure |
| BYOK providers (opt-in) | e.g. `api.openai.com`, `api.anthropic.com`, `api.groq.com`, … | Only if you add a cloud provider key yourself |
| MCP quick-connect presets (opt-in) | `mcp.notion.com`, `mcp.linear.app`, `mcp.slack.com`, `mcp.stripe.com`, `mcp.context7.com` | Only if you enable one yourself |
| Links you open | documentation / feedback / Ollama download links | Only when you click them |

**There is no telemetry, no analytics, and no traffic to the upstream developers.** The full, machine-checked list of declared hosts lives in [`docs/enterprise/outbound-access.json`](./docs/enterprise/outbound-access.json); the `outbound-access` check fails the build if code reaches a host that is not declared there.

## Known limitations

- **Dependency advisories.** `pnpm audit --prod` may report `domutils` advisories (DoS via deeply-nested HTML). The fix requires a major-version jump that conflicts with `htmlparser2@8`, a direct dependency used for user-facing markdown rendering, so it is documented rather than forced. These are denial-of-service advisories only — not data exfiltration.
- **Upstream CI.** The upstream `quick-check.yml` orchestration still references the removed `ee/` tree. It only triggers on the upstream `dev` branch and is dormant in this fork; the fork's gate is the local `pnpm check`.

## License and attribution

MIT-licensed, like upstream. Everything outside the deleted `ee/` directory is MIT. This fork preserves the upstream copyright and license notices. Original project: © different-ai — https://github.com/different-ai/openwork