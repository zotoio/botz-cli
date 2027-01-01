# botz mcp

```text
Usage: botz mcp [serve] [args]
       botz serve [args]

Start the botz-mcp HTTP MCP server.

botz-mcp is a Python MCP server, not an npm extension. There is no wrapper package.

Install the server yourself, then run: botz mcp  (alias: botz serve)

  pip install -e .              # from https://github.com/zotoio/botz-mcp
  uvx botz-mcp                  # when available on your Python index
  pipx run botz-mcp
  docker run --rm -p 8000:8000 ghcr.io/zotoio/botz-mcp:latest

botz tries, in order: botz-mcp on PATH, uvx, pipx, then Docker.
```
