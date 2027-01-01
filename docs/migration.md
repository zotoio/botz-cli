# Migration to unified botz

## From model-analysis login

1. Install the core: `npm install -g @zotoio/botz-cli`
2. Install analysis: `botz plugins install analysis`
3. Run `botz login` (import is offered if legacy model-analysis tokens exist, including `credentials.enc` + `storage.key`).
4. Use `botz analysis …` instead of `model-analysis …` (same flags). `model-analysis` continues to work.

## From botz-mcp-swarm / swarm

1. `botz plugins install mcp-swarm` (or `swarm`)
2. `botz login` for central swarm runs (optional; `SWARM_TOKEN` / `BOTZ_API_KEY` still work)
3. Prefer `botz swarm …`; `botz mcp-swarm` and `swarm` are unchanged.

## From botz serve

`botz serve` remains an alias of `botz mcp`. Install `botz-mcp` on PATH or via uvx/pipx.

## Python host 0.1.x

Replace pipx `botz-cli` with `@zotoio/botz-cli` npm package. Managed plugin directories are compatible.