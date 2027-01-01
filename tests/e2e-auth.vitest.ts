import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startMockAuthServer } from './fixtures/mock-auth-server.mjs';

let root: string;
let mock: { server: import('node:http').Server; origin: string };

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'botz-e2e-'));
  process.env.BOTZ_AUTH_TOKEN_STORE = 'file';
  process.env.BOTZ_AUTH_FILE = join(root, 'auth.json');
  process.env.BOTZ_CONFIG_FILE = join(root, 'config.json');
  process.env.BOTZ_PLUGIN_HOME = root;
  process.env.HOME = root;
  mock = await startMockAuthServer();
  process.env.BOTZ_AUTH_ORIGIN = mock.origin;
});

afterEach(() => {
  mock.server.close();
  rmSync(root, { recursive: true, force: true });
  delete process.env.BOTZ_API_KEY;
});

function plugin(body: string) {
  const pkg = join(root, 'mcp-swarm', 'runtime/node_modules/@zotoio/botz-mcp-swarm-cli');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({
    name: '@zotoio/botz-mcp-swarm-cli', version: '0.5.3', type: 'module', bin: { 'botz-mcp-swarm': './cli.js' },
  }));
  writeFileSync(join(pkg, 'cli.js'), body);
}

describe('in-process CLI flows', () => {
  it('runLogin --no-browser then auth token', async () => {
    const { runLogin, handleAuth } = await import('../dist/commands/account.js');
    expect(await runLogin(['--no-browser'])).toBe(0);
    const chunks: string[] = [];
    const orig = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((s: string) => { chunks.push(s); return true; }) as typeof orig;
    try {
      expect(await handleAuth(['token'])).toBe(0);
    } finally {
      process.stdout.write = orig;
    }
    expect(chunks.join('').trim()).toBe('access_device');
  });

  it('swarm dispatch injects BOTZ_AUTH_TOKEN', async () => {
    process.env.BOTZ_API_KEY = 'dispatch-key';
    const marker = join(root, 'dispatch-env.json');
    plugin(`import { writeFileSync } from 'node:fs';
writeFileSync(${JSON.stringify(marker)}, JSON.stringify({ token: process.env.BOTZ_AUTH_TOKEN, plugin: process.env.BOTZ_PLUGIN }));`);
    const { dispatchPlugin } = await import('../dist/dispatch.js');
    const code = await dispatchPlugin('swarm', []);
    expect(code).toBe(0);
    const payload = JSON.parse(readFileSync(marker, 'utf8'));
    expect(payload.token).toBe('dispatch-key');
    expect(payload.plugin).toBe('mcp-swarm');
  });
});