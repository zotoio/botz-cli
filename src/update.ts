import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { catalog, resolveCatalogName } from './catalog.js';
import { install } from './install.js';
import { discover, pluginHome } from './plugins.js';
import { run, tool } from './process.js';

export async function runUpdate(args: string[]): Promise<number> {
  const checkOnly = args.includes('--check');
  if (args.some(a => a !== '--check' && a.startsWith('-'))) {
    throw new Error('Usage: botz update [--check]');
  }
  const npm = tool('npm');
  const selfVersion = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version as string;
  const latestCore = run(npm, ['view', '@zotoio/botz-cli@latest', 'version', '--json'], process.cwd(), true);
  const coreLatest = JSON.parse(latestCore) as string;
  const lines: string[] = [];
  if (coreLatest !== selfVersion) {
    lines.push(`botz ${selfVersion} → ${coreLatest} (run: npm install -g @zotoio/botz-cli@${coreLatest})`);
  } else lines.push(`botz ${selfVersion} (up to date)`);

  const home = pluginHome();
  for (const plugin of discover(home)) {
    if (plugin.source !== 'managed') continue;
    const metaPath = join(home, plugin.name, 'plugin.json');
    if (!existsSync(metaPath)) continue;
    const extension = catalog[plugin.name];
    if (!extension) continue;
    const latest = JSON.parse(
      run(npm, ['view', `${extension.package}@latest`, 'version', '--json'], process.cwd(), true),
    ) as string;
    if (latest !== plugin.version) {
      lines.push(`${plugin.name} ${plugin.version} → ${latest}`);
      if (!checkOnly) {
        install(plugin.name, { source: false, version: 'latest' });
      }
    } else lines.push(`${plugin.name} ${plugin.version} (up to date)`);
  }
  for (const line of lines) console.log(line);
  return 0;
}

export function runPluginsUpdate(args: string[]): number {
  const name = args[0];
  const rest = name ? args.slice(1) : [];
  if (name?.startsWith('-') || rest.some(a => a.startsWith('-'))) {
    throw new Error('Usage: botz plugins update [name]');
  }
  if (name) {
    const resolved = resolveCatalogName(name);
    if (!resolved) throw new Error(`Unknown extension '${name}'`);
    install(resolved, { source: false, version: 'latest' });
    return 0;
  }
  for (const plugin of discover()) {
    if (plugin.source === 'managed') install(plugin.name, { source: false, version: 'latest' });
  }
  return 0;
}