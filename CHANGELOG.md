# Changelog

## Unreleased

- **Unified platform CLI:** `botz login`, `logout`, `whoami`, `auth token`, loopback and device-code flows against auth.botz.ai (`BOTZ_AUTH_ORIGIN`), OS keychain with file fallback, automatic refresh.
- **Context:** `botz context use/show`, `org use`, `project use`, `config get|set|list`, `update --check` for managed extensions.
- **Tools:** `botz analysis`, `botz swarm` (alias of mcp-swarm), `botz mcp` (+ `serve`); catalog entries for `analysis` and install alias `swarm`.
- **Auth propagation:** `BOTZ_AUTH_TOKEN`, `BOTZ_AUTH_ORIGIN`, `BOTZ_ORG`, `BOTZ_PROJECT` for extension subprocesses; `BOTZ_API_KEY` and feature-flagged client credentials for CI.
- **Docs:** `docs/authentication.md`, `commands.md`, `extensions.md`, `migration.md`, `ci.md`, generated `docs/reference/`.
- **Tests:** vitest unit/e2e tests with a mock auth server.
- **Windows:** Credential Manager token storage via `@napi-rs/keyring` (optional dependency).
- **Migration:** import model-analysis `credentials.enc` when `storage.key` is present (AES-256-GCM parity with model-analysis-tools).
- **MCP:** `botz plugins install mcp` documents pip/uvx/pipx/Docker install paths (no wrapper package).

## 0.2.2

- Compare plugin working directories by real path so tests pass on macOS temporary directories, and cover running from a symlinked directory.

## 0.2.1

- Release through the GitHub npm trusted-publishing workflow after the initial registry bootstrap.
- Bound CI and publishing jobs so stalled installations cannot run indefinitely.

## 0.2.0

- Replace the Python host with a native TypeScript/Node CLI, published as `@zotoio/botz-cli`.
- Add extension search, info, managed install/update, and installed-version reporting.
- Preserve `botz mcp-swarm [args]` and optional `botz serve` dispatch with literal arguments and signal forwarding.
- Build and test packed npm artifacts on Linux, macOS, and Windows; publish SemVer tags through GitHub OIDC.
- Breaking: Python entry-point plugins now need to expose a `botz-<name>` executable on PATH.

## 0.1.0

- Extract the Python `botz` host from botz-mcp into its own public repository.
