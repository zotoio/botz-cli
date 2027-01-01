#!/usr/bin/env node
import { catalog, resolveCatalogName } from './catalog.js';
import { discover } from './plugins.js';
import { install, parseInstall } from './install.js';
import { CommandError } from './process.js';
import { printMainHelp, printVersion, coreVersion } from './help.js';
import {
  runLogin, handleLogout, handleWhoami, handleAuth, handleOrg, handleProject, handleContext, handleConfig,
} from './commands/account.js';
import { dispatchPlugin } from './dispatch.js';
import { runMcpServer, printMcpHelp } from './mcp-server.js';
import { runUpdate, runPluginsUpdate } from './update.js';
import { removePlugin } from './plugins-remove.js';

const CORE_COMMANDS = new Set([
  'login', 'logout', 'whoami', 'auth', 'org', 'project', 'context', 'config',
  'plugins', 'serve', 'mcp', 'update', 'version', 'help',
]);

async function handlePlugins(args: string[]): Promise<number> {
  const action = args.shift() ?? 'list';
  if (action === '--help' || action === '-h') {
    printMainHelp();
    return 0;
  }
  if (action === 'install') {
    const raw = args.shift();
    if (!raw) throw new Error('Usage: botz plugins install <name> [--version <version>] [--source [--ref <ref>]]');
    if (raw === 'mcp') {
      throw new Error(
        'botz-mcp is a Python server, not an npm extension. Install botz-mcp via pip/uvx/Docker, then run: botz mcp',
      );
    }
    const name = resolveCatalogName(raw);
    if (!name) throw new Error(`Unknown extension '${raw}'. Run botz plugins search.`);
    install(name, parseInstall(args));
    return 0;
  }
  if (action === 'update') return runPluginsUpdate(args);
  if (action === 'remove') {
    const name = args.shift();
    if (!name || args.length) throw new Error('Usage: botz plugins remove <name>');
    removePlugin(name);
    return 0;
  }
  const json = args.includes('--json');
  const filtered = args.filter(arg => arg !== '--json');
  const plugins = discover();
  if (action === 'list') {
    if (filtered.length) throw new Error('Usage: botz plugins list [--json]');
    const records = plugins.map(({ command: _command, ...plugin }) => plugin);
    if (json) {
      console.log(JSON.stringify({ core: { name: '@zotoio/botz-cli', version: coreVersion() }, plugins: records }, null, 2));
    } else {
      console.log(`botz ${coreVersion()}`);
      console.log('NAME\tVERSION\tSOURCE\tPATH');
      for (const p of records) console.log(`${p.name}\t${p.version}\t${p.source}\t${p.path}`);
      if (!records.length) console.log('No installed extensions. Run: botz plugins search');
    }
    return 0;
  }
  if (action === 'search' || action === 'info') {
    if (filtered.length > 1 || filtered[0]?.startsWith('-')) {
      throw new Error(`Usage: botz plugins ${action} ${action === 'info' ? '<name>' : '[query]'} [--json]`);
    }
    const query = filtered[0] ?? '';
    const matches = Object.values(catalog).filter(e => {
      if (action === 'info') {
        const resolved = resolveCatalogName(query) ?? query;
        return e.name === resolved;
      }
      const hay = `${e.name} ${e.description} ${(e.commands ?? []).join(' ')}`.toLowerCase();
      return hay.includes(query.toLowerCase());
    });
    if (action === 'info' && !matches.length) throw new Error(`Unknown extension '${query}'`);
    const records = matches.map(e => ({
      ...e,
      installedVersion: plugins.find(p => p.name === e.name)?.version ?? null,
    }));
    if (json) console.log(JSON.stringify(records, null, 2));
    else {
      for (const e of records) {
        console.log(`${e.name}\t${e.description}`);
        console.log(`  Package: ${e.package}`);
        console.log(`  Commands: ${(e.commands ?? [e.name]).join(', ')}`);
        console.log(`  Installed: ${e.installedVersion ?? 'not installed'}`);
        console.log(`  Install: botz plugins install ${e.name}`);
        console.log(`  Source: ${e.repository}`);
      }
    }
    return 0;
  }
  throw new Error(`Unknown plugins command '${action}'`);
}

async function main(args: string[]): Promise<number> {
  const command = args.shift();
  if (!command || ['--help', '-h', 'help'].includes(command)) {
    const topic = args[0];
    if (topic === 'mcp') { printMcpHelp(); return 0; }
    if (topic && !topic.startsWith('-')) {
      return dispatchPlugin(topic, args.slice(1));
    }
    printMainHelp();
    return 0;
  }
  if (command === '--version' || command === '-V') {
    if (args.length) throw new Error('Usage: botz --version');
    console.log(coreVersion());
    return 0;
  }
  if (command === 'version') {
    if (args.length) throw new Error('Usage: botz version');
    printVersion();
    return 0;
  }
  if (command === 'login') return runLogin(args);
  if (command === 'logout') return handleLogout(args);
  if (command === 'whoami') return handleWhoami(args);
  if (command === 'auth') return handleAuth(args);
  if (command === 'org') return handleOrg(args);
  if (command === 'project') return handleProject(args);
  if (command === 'context') return handleContext(args);
  if (command === 'config') return handleConfig(args);
  if (command === 'update') return runUpdate(args);
  if (command === 'plugins') return handlePlugins(args);
  if (command === 'serve' || command === 'mcp') return runMcpServer(args);

  if (CORE_COMMANDS.has(command)) {
    throw new Error(`Unhandled core command '${command}'`);
  }

  return dispatchPlugin(command, args);
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.error(`botz: ${error instanceof Error ? error.message : String(error)}`);
  if (error instanceof CommandError && error.output.trim()) console.error(error.output.trim());
  process.exitCode = 1;
}