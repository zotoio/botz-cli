# Commands

`botz` is the host CLI. Account commands are implemented in the core; tools are separate packages invoked as `botz <tool> …`.

## Account

| Command | Description |
|---------|-------------|
| `botz login [--no-browser] [--org <org>]` | Sign in through auth.botz.ai |
| `botz logout` | Revoke refresh token and clear storage |
| `botz whoami [--json]` | Current user and context |
| `botz auth token` | Print access token (scripts only) |
| `botz context show` \| `context use` | Org/project context |
| `botz org use <org>` \| `project use <project>` | Set context |
| `botz config get\|set\|list <key>` | Settings in `~/.config/botz/config.json` |
| `botz update [--check]` | Update managed extensions |

## Extensions

| Command | Description |
|---------|-------------|
| `botz plugins search [query]` | Search the catalog |
| `botz plugins install <name>` | Install `analysis`, `mcp-swarm`, or alias `swarm` |
| `botz plugins list` \| `info` \| `update` \| `remove` | Manage installs |

## Tools

| Command | Binary | Package |
|---------|--------|---------|
| `botz analysis …` | `botz-analysis` | `@zotoio/botz-model-analysis-cli` |
| `botz swarm …` | `botz-mcp-swarm` | `@zotoio/botz-mcp-swarm-cli` |
| `botz mcp-swarm …` | same as swarm | same |
| `botz mcp` / `botz serve` | `botz-mcp` (Python) | pip/uvx/Docker |

Old binary names (`model-analysis`, `swarm`, `botz-mcp-swarm`, `botz serve`) keep working; there is no deprecation notice.

See [docs/reference/](reference/) for generated help text.