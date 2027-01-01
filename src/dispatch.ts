import { catalog, pluginNameForCommand } from './catalog.js';
import { discover } from './plugins.js';
import { forward } from './process.js';
import { extensionEnv } from './env.js';

export function resolvePlugin(command: string, home?: string): ReturnType<typeof discover>[number] | undefined {
  const pluginName = pluginNameForCommand(command);
  if (pluginName) {
    return discover(home).find(p => p.name === pluginName);
  }
  return discover(home).find(p => p.name === command);
}

function botzPluginEnvName(command: string): string {
  if (command === 'swarm') return 'mcp-swarm';
  const mapped = pluginNameForCommand(command);
  return mapped ?? command;
}

export async function dispatchCommand(
  command: string,
  args: string[],
  home?: string,
): Promise<number> {
  const plugin = resolvePlugin(command, home);
  if (!plugin) {
    console.error(`botz: unknown command '${command}'`);
    const pluginName = pluginNameForCommand(command);
    if (pluginName && catalog[pluginName]) {
      console.error(`Install it with: botz plugins install ${pluginName}`);
    } else console.error('Run: botz plugins search');
    return 2;
  }
  const env = await extensionEnv({ ...process.env, BOTZ_PLUGIN: botzPluginEnvName(command) });
  return forward(plugin.command, args, env);
}

/** @deprecated use dispatchCommand */
export async function dispatchPlugin(
  command: string,
  args: string[],
  home?: string,
): Promise<number> {
  return dispatchCommand(command, args, home);
}