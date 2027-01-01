# botz

```text
botz 0.2.2 — the botz CLI: one sign-in, every botz tool

Usage: botz <command> [args]

Account:
  login [--no-browser] [--org <org>]   Sign in through auth.botz.ai
  logout                              Revoke refresh token and clear local store
  whoami [--json]                     Signed-in user, org, project
  auth token                          Print a fresh access token (for scripts)
  context show | context use          Org/project context
  org use <org> | project use <proj>  Set org or project
  config get|set|list                 botz settings (~/.config/botz/config.json)

Extensions:
  plugins search [query]              Discover extensions
  plugins install <name>              Install or update a managed extension
  plugins list [--json]               Installed versions
  plugins info <name>                 Catalog details
  plugins update [name]               Update managed extension(s)
  plugins remove <name>               Remove a managed extension

Tools:
  analysis <cmd>                      Model analysis (@zotoio/botz-model-analysis-cli)
  swarm <cmd>                         MCP Swarm (alias of mcp-swarm)
  mcp-swarm <cmd>                     MCP Swarm load testing
  mcp [serve] [args]                  botz-mcp server (alias: serve)

  update [--check]                    Update managed extensions
  version | --version                 Show versions
  help [command]                      This help

CI: set BOTZ_API_KEY (or SWARM_TOKEN for swarm workers) instead of signing in.
Docs: see docs/ in the botz-cli repository.
```
