import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const SERVICE = 'botz-auth';
const ACCOUNT = 'default';

export interface KeychainAdapter {
  get(): string | null;
  set(payload: string): boolean;
  clear(): void;
}

let testAdapter: KeychainAdapter | undefined;

/** Test hook: replace OS keychain with a mock. */
export function setKeychainAdapterForTests(adapter: KeychainAdapter | undefined): void {
  testAdapter = adapter;
}

function darwinGet(): string | null {
  const result = spawnSync('security', [
    'find-generic-password', '-s', SERVICE, '-a', ACCOUNT, '-w',
  ], { encoding: 'utf8' });
  if (result.status !== 0 || !result.stdout.trim()) return null;
  return result.stdout.trim();
}

function darwinSet(payload: string): boolean {
  spawnSync('security', ['delete-generic-password', '-s', SERVICE, '-a', ACCOUNT], { stdio: 'ignore' });
  const result = spawnSync('security', [
    'add-generic-password', '-s', SERVICE, '-a', ACCOUNT, '-w', payload, '-U',
  ], { encoding: 'utf8' });
  return result.status === 0;
}

function darwinClear(): void {
  spawnSync('security', ['delete-generic-password', '-s', SERVICE, '-a', ACCOUNT], { stdio: 'ignore' });
}

function linuxGet(): string | null {
  const result = spawnSync('secret-tool', ['lookup', 'service', SERVICE, 'account', ACCOUNT], { encoding: 'utf8' });
  if (result.status !== 0 || !result.stdout.trim()) return null;
  return result.stdout.trim();
}

function linuxSet(payload: string): boolean {
  const result = spawnSync('secret-tool', [
    'store', '--label=Botz CLI auth', 'service', SERVICE, 'account', ACCOUNT,
  ], { input: payload, encoding: 'utf8' });
  return result.status === 0;
}

function linuxClear(): void {
  spawnSync('secret-tool', ['clear', 'service', SERVICE, 'account', ACCOUNT], { stdio: 'ignore' });
}

function windowsEntry(): { getPassword(): string | null; setPassword(s: string): void; deletePassword(): void } | null {
  try {
    const require = createRequire(import.meta.url);
    const { Entry } = require('@napi-rs/keyring') as typeof import('@napi-rs/keyring');
    return new Entry(SERVICE, ACCOUNT);
  } catch {
    return null;
  }
}

function win32Get(): string | null {
  const entry = windowsEntry();
  if (!entry) return null;
  try {
    const value = entry.getPassword();
    return value?.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function win32Set(payload: string): boolean {
  const entry = windowsEntry();
  if (!entry) return false;
  try {
    entry.setPassword(payload);
    return true;
  } catch {
    return false;
  }
}

function win32Clear(): void {
  const entry = windowsEntry();
  if (!entry) return;
  try { entry.deletePassword(); } catch { /* ignore */ }
}

export function platformKeychainAdapter(): KeychainAdapter {
  if (testAdapter) return testAdapter;
  if (process.platform === 'darwin') {
    return { get: darwinGet, set: darwinSet, clear: darwinClear };
  }
  if (process.platform === 'linux') {
    return { get: linuxGet, set: linuxSet, clear: linuxClear };
  }
  if (process.platform === 'win32') {
    return { get: win32Get, set: win32Set, clear: win32Clear };
  }
  return { get: () => null, set: () => false, clear: () => {} };
}