# botz mcp

```text
Usage: botz mcp [serve] [args]
       botz serve [args]

Start the botz-mcp HTTP MCP server.

If botz-mcp is on PATH, it is run directly. Otherwise tries, in order:
  uvx botz-mcp
  pipx run botz-mcp
  docker run (image botz-mcp or ghcr.io/zotoio/botz-mcp)

Install botz-mcp separately; the core does not bundle the server.
```
