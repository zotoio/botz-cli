import { forward, which } from './process.js';

const MCP_HELP = `Usage: botz mcp [serve] [args]
       botz serve [args]

Start the botz-mcp HTTP MCP server.

If botz-mcp is on PATH, it is run directly. Otherwise tries, in order:
  uvx botz-mcp
  pipx run botz-mcp
  docker run (image botz-mcp or ghcr.io/zotoio/botz-mcp)

Install botz-mcp separately; the core does not bundle the server.`;

export function printMcpHelp(): void {
  console.log(MCP_HELP);
}

export async function runMcpServer(args: string[]): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    printMcpHelp();
    return 0;
  }
  const serverArgs = args[0] === 'serve' ? args.slice(1) : args;
  const binary = which('botz-mcp');
  if (binary) return forward({ executable: binary, args: [] }, serverArgs);

  const uvx = which('uvx');
  if (uvx) return forward({ executable: uvx, args: ['botz-mcp'] }, serverArgs);

  const pipx = which('pipx');
  if (pipx) return forward({ executable: pipx, args: ['run', 'botz-mcp'] }, serverArgs);

  const docker = which('docker');
  if (docker) {
    return forward({
      executable: docker,
      args: ['run', '--rm', '-p', '8000:8000', 'ghcr.io/zotoio/botz-mcp:latest'],
    }, serverArgs);
  }

  console.error('botz: botz-mcp is not installed. Put botz-mcp on PATH, or install uvx/pipx/docker.');
  printMcpHelp();
  return 127;
}