import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setKeychainAdapterForTests } from '../dist/auth/keychain.js';
import { saveTokens, loadTokens, clearTokens } from '../dist/auth/store.js';

let root: string;
const store = new Map<string, string>();

const mockAdapter = {
  get: () => store.get('payload') ?? null,
  set: (payload: string) => { store.set('payload', payload); return true; },
  clear: () => { store.delete('payload'); },
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'botz-kc-'));
  process.env.BOTZ_AUTH_TOKEN_STORE = 'keychain';
  process.env.BOTZ_AUTH_FILE = join(root, 'auth.json');
  store.clear();
  setKeychainAdapterForTests(mockAdapter);
});

afterEach(() => {
  setKeychainAdapterForTests(undefined);
  clearTokens();
  rmSync(root, { recursive: true, force: true });
});

describe('keychain adapter (mocked Windows / Credential Manager path)', () => {
  it('persists tokens in the adapter instead of the file fallback', () => {
    saveTokens({ access_token: 'win-test', refresh_token: 'r' });
    expect(store.has('payload')).toBe(true);
    const { tokens, backend } = loadTokens();
    expect(backend).toBe('keychain');
    expect(tokens?.access_token).toBe('win-test');
  });
});