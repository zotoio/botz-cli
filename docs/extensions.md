# Extensions

Extensions ship as npm packages with a `botz-<name>` executable. The host installs them under `~/.local/share/botz/plugins` (or `BOTZ_PLUGIN_HOME`).

## Catalog

| Name | Install | CLI commands |
|------|---------|--------------|
| `analysis` | `botz plugins install analysis` | `botz analysis …` |
| `mcp-swarm` | `botz plugins install mcp-swarm` or `swarm` | `botz swarm …`, `botz mcp-swarm …` |

The **mcp** server (`botz-mcp`) is Python-only today: install it with pip/uvx/Docker, then run `botz mcp` or `botz serve`.

## Dispatch contract

- Managed installs win over `botz-<name>` on `PATH`.
- The host forwards **literal argv**, cwd, signals, and exit status unchanged.
- `BOTZ_PLUGIN` is set to the tool name (`mcp-swarm` for `botz swarm`).
- Auth and context are passed only via environment variables (see [authentication.md](authentication.md)).

## Writing an extension

1. Publish an npm package with `bin: { "botz-yourtool": "./cli.js" }`.
2. Open a PR to add your tool to `src/catalog.ts` in botz-cli.
3. Read `BOTZ_AUTH_TOKEN` before legacy tool-specific credentials.
4. Document equivalence with `botz yourtool` in your README.