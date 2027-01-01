export interface Extension {
  name: string;
  description: string;
  package: string;
  executable: string;
  repository: string;
  /** CLI subcommands that dispatch to this extension */
  commands?: string[];
}
export const catalog: Readonly<Record<string, Extension>> = Object.freeze(Object.assign(Object.create(null) as Record<string, Extension>, {
  'mcp-swarm': {
    name: 'mcp-swarm', description: 'MCP load testing, saved suites, and workers',
    package: '@zotoio/botz-mcp-swarm-cli', executable: 'botz-mcp-swarm',
    repository: 'https://github.com/zotoio/botz-mcp-swarm-cli.git',
    commands: ['mcp-swarm', 'swarm'],
  },
  analysis: {
    name: 'analysis', description: 'Model analysis: generate, run, score and compare suites',
    package: '@zotoio/botz-model-analysis-cli', executable: 'botz-analysis',
    repository: 'https://github.com/zotoio/botz-model-analysis-cli.git',
    commands: ['analysis'],
  },
}));

/** Install/search aliases → catalog name */
export const installAliases: Readonly<Record<string, string>> = Object.freeze({
  swarm: 'mcp-swarm',
});

/** Core CLI subcommands — no `botz-<name>` on PATH may use these stems (catalog extensions like analysis / mcp-swarm are allowed). */
export const blockedPathPluginNames = new Set([
  'serve', 'plugins', 'help',
  'login', 'logout', 'whoami', 'auth', 'org', 'project', 'context', 'config', 'update', 'version',
  'mcp', 'swarm',
]);

const commandToPlugin = new Map<string, string>();
for (const [catalogName, ext] of Object.entries(catalog)) {
  for (const cmd of ext.commands ?? [catalogName]) commandToPlugin.set(cmd, catalogName);
}
commandToPlugin.set('swarm', 'mcp-swarm');

export function pluginNameForCommand(command: string): string | undefined {
  return commandToPlugin.get(command);
}

export function resolveCatalogName(name: string): string | undefined {
  if (catalog[name]) return name;
  return installAliases[name];
}

export function discoverablePathPluginName(name: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(name) && !blockedPathPluginNames.has(name);
}

/** @deprecated use discoverablePathPluginName */
export function validName(name: string): boolean {
  return discoverablePathPluginName(name);
}
