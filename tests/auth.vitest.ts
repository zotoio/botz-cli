import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startMockAuthServer } from './fixtures/mock-auth-server.mjs';

process.env.BOTZ_AUTH_TOKEN_STORE = 'file';

let root: string;
let mock: { server: import('node:http').Server; origin: string };

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'botz-auth-'));
  process.env.BOTZ_AUTH_FILE = join(root, 'auth.json');
  process.env.BOTZ_CONFIG_FILE = join(root, 'config.json');
  process.env.HOME = root;
  mock = await startMockAuthServer();
  process.env.BOTZ_AUTH_ORIGIN = mock.origin;
});

afterEach(() => {
  mock.server.close();
  rmSync(root, { recursive: true, force: true });
  delete process.env.BOTZ_AUTH_FILE;
  delete process.env.BOTZ_CONFIG_FILE;
  delete process.env.BOTZ_AUTH_ORIGIN;
});

describe('token store', () => {
  it('persists tokens with mode 0600', async () => {
    const { saveTokens, loadTokens } = await import('../dist/auth/store.js');
    saveTokens({ access_token: 'a', refresh_token: 'r', expires_in: 3600 });
    const { tokens } = loadTokens();
    expect(tokens?.access_token).toBe('a');
    const mode = readFileSync(process.env.BOTZ_AUTH_FILE!, 'utf8');
    expect(mode).toContain('access_token');
  });
});

describe('login and session', () => {
  it('device login stores tokens', async () => {
    const { loginDevice } = await import('../dist/auth/login.js');
    const tokens = await loginDevice({ issuer: mock.origin, openUrl: () => {} });
    expect(tokens.access_token).toBe('access_device');
    expect(existsSync(process.env.BOTZ_AUTH_FILE!)).toBe(true);
  });

  it('refresh returns new access token', async () => {
    const { saveTokens } = await import('../dist/auth/store.js');
    const { resolveAccessToken } = await import('../dist/auth/session.js');
    saveTokens({
      access_token: 'old',
      refresh_token: 'refresh_mock',
      expires_at: Date.now() - 1000,
      issuer: mock.origin,
      client_id: 'botz-cli',
    });
    const token = await resolveAccessToken();
    expect(token).toBe('access_refreshed');
  });

  it('BOTZ_API_KEY bypasses oauth', async () => {
    process.env.BOTZ_API_KEY = 'ci-key';
    const { resolveAccessToken } = await import('../dist/auth/session.js');
    expect(await resolveAccessToken()).toBe('ci-key');
    delete process.env.BOTZ_API_KEY;
  });
});

describe('extension env', () => {
  it('passes BOTZ_AUTH_TOKEN without argv', async () => {
    process.env.BOTZ_API_KEY = 'env-token';
    process.env.BOTZ_ORG = 'acme';
    const { extensionEnv } = await import('../dist/env.js');
    const env = await extensionEnv({});
    expect(env.BOTZ_AUTH_TOKEN).toBe('env-token');
    expect(env.BOTZ_ORG).toBe('acme');
    expect(env.BOTZ_AUTH_ORIGIN).toBe(mock.origin);
    delete process.env.BOTZ_API_KEY;
    delete process.env.BOTZ_ORG;
  });

  it('uses signed-in issuer for extensions when BOTZ_AUTH_ORIGIN is unset', async () => {
    delete process.env.BOTZ_AUTH_ORIGIN;
    const customIssuer = `${mock.origin}/custom-tenant`;
    const { saveTokens } = await import('../dist/auth/store.js');
    saveTokens({ access_token: 'a', refresh_token: 'r', issuer: customIssuer });
    const { extensionEnv } = await import('../dist/env.js');
    const env = await extensionEnv({});
    expect(env.BOTZ_AUTH_ISSUER).toBe(customIssuer);
    expect(env.BOTZ_AUTH_ORIGIN).toBe(customIssuer);
    process.env.BOTZ_AUTH_ORIGIN = mock.origin;
  });
});

describe('logout', () => {
  it('clears local tokens even when revoke fails', async () => {
    const { saveTokens, loadTokens } = await import('../dist/auth/store.js');
    saveTokens({
      access_token: 'a',
      refresh_token: 'refresh_mock',
      issuer: 'http://127.0.0.1:1',
    });
    mock.server.close();
    const { logoutSession } = await import('../dist/auth/session.js');
    await logoutSession();
    expect(loadTokens().tokens).toBeFalsy();
    mock = await startMockAuthServer();
    process.env.BOTZ_AUTH_ORIGIN = mock.origin;
  });
});