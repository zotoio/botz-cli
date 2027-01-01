# botz-cli

The unified **botz** CLI (`@zotoio/botz-cli`): one sign-in through auth.botz.ai, org/project context, extension management, and git-style dispatch to `botz-<name>` tools.

Runs on Node.js 22.13+ with no runtime dependencies in the core.

## Install

```bash
npm install -g @zotoio/botz-cli
botz --version
```

## Sign in

```bash
botz login                  # browser + loopback (PKCE)
botz login --no-browser     # device code for SSH / CI hosts
botz whoami
botz logout
```

Configure the auth issuer with `BOTZ_AUTH_ORIGIN` (default `https://auth.botz.ai`). Tokens live in the OS keychain (`service: botz-auth`) or `~/.config/botz/auth.json` (mode `0600`). See [docs/authentication.md](docs/authentication.md).

CI pipelines use `BOTZ_API_KEY` (see [docs/ci.md](docs/ci.md)).

## Tools

```bash
botz plugins install analysis    # @zotoio/botz-model-analysis-cli
botz plugins install swarm       # alias of mcp-swarm
botz plugins install mcp-swarm

botz analysis suites
botz swarm suite list
botz mcp                         # botz-mcp server (alias: botz serve)
```

Old binary names (`model-analysis`, `swarm`, `botz-mcp-swarm`, `botz serve`) keep working with no deprecation notice. Auth is passed to extensions via `BOTZ_AUTH_TOKEN`, `BOTZ_AUTH_ORIGIN`, `BOTZ_ORG`, and `BOTZ_PROJECT`—never via argv.

## Extensions

`botz plugins search | install | list | info | update | remove` manage host-installed packages under `~/.local/share/botz/plugins` (or `BOTZ_PLUGIN_HOME`). Managed installs take precedence over `botz-<name>` on PATH.

```bash
botz plugins install mcp-swarm --version 0.22.0
botz plugins install mcp-swarm --source --ref main
botz update --check
```

Details: [docs/extensions.md](docs/extensions.md), [docs/commands.md](docs/commands.md), [docs/migration.md](docs/migration.md).

## Context and config

```bash
botz context show
botz context use --org acme --project core-evals
botz config list
```

## Development

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm test              # node:test + vitest (auth, mock auth server)
pnpm docs:reference    # regenerate docs/reference/*.md
pnpm check:reference   # CI: help text drift check
pnpm build
```

Generated command reference: [docs/reference/](docs/reference/).

Releases use [semantic-release](RELEASING.md) with Conventional Commits (`feat:` for minor).