import { chmodSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import type { StoredTokens } from './types.js';
import { authTokenPath } from './paths.js';

const SERVICE = 'botz-auth';
const ACCOUNT = 'default';

export type TokenBackend = 'keychain' | 'file';

function preferKeychain(): boolean {
  const forced = process.env.BOTZ_AUTH_TOKEN_STORE?.toLowerCase();
  if (forced === 'file') return false;
  if (forced === 'keychain') return true;
  return process.platform !== 'win32';
}

function keychainGet(): StoredTokens | null {
  if (process.platform === 'darwin') {
    const result = spawnSync('security', [
      'find-generic-password', '-s', SERVICE, '-a', ACCOUNT, '-w',
    ], { encoding: 'utf8' });
    if (result.status !== 0 || !result.stdout.trim()) return null;
    try { return JSON.parse(result.stdout.trim()) as StoredTokens; } catch { return null; }
  }
  if (process.platform === 'linux') {
    const result = spawnSync('secret-tool', ['lookup', 'service', SERVICE, 'account', ACCOUNT], { encoding: 'utf8' });
    if (result.status !== 0 || !result.stdout.trim()) return null;
    try { return JSON.parse(result.stdout.trim()) as StoredTokens; } catch { return null; }
  }
  return null;
}

function keychainSet(tokens: StoredTokens): boolean {
  const payload = JSON.stringify(tokens);
  if (process.platform === 'darwin') {
    spawnSync('security', ['delete-generic-password', '-s', SERVICE, '-a', ACCOUNT], { stdio: 'ignore' });
    const result = spawnSync('security', [
      'add-generic-password', '-s', SERVICE, '-a', ACCOUNT, '-w', payload, '-U',
    ], { encoding: 'utf8' });
    return result.status === 0;
  }
  if (process.platform === 'linux') {
    const result = spawnSync('secret-tool', [
      'store', '--label=Botz CLI auth', 'service', SERVICE, 'account', ACCOUNT,
    ], { input: payload, encoding: 'utf8' });
    return result.status === 0;
  }
  return false;
}

function keychainClear(): void {
  if (process.platform === 'darwin') {
    spawnSync('security', ['delete-generic-password', '-s', SERVICE, '-a', ACCOUNT], { stdio: 'ignore' });
  } else if (process.platform === 'linux') {
    spawnSync('secret-tool', ['clear', 'service', SERVICE, 'account', ACCOUNT], { stdio: 'ignore' });
  }
}

function fileLoad(path = authTokenPath()): StoredTokens | null {
  if (!existsSync(path)) return null;
  try { return JSON.parse(readFileSync(path, 'utf8')) as StoredTokens; } catch { return null; }
}

function fileSave(tokens: StoredTokens, path = authTokenPath()): void {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, `${JSON.stringify(tokens, null, 2)}\n`, { mode: 0o600 });
  chmodSync(path, 0o600);
}

function fileClear(path = authTokenPath()): void {
  if (existsSync(path)) unlinkSync(path);
}

export function lastTokenBackend(): TokenBackend | undefined {
  return (process.env.BOTZ_AUTH_LAST_STORE as TokenBackend | undefined);
}

export function loadTokens(): { tokens: StoredTokens | null; backend: TokenBackend } {
  if (preferKeychain()) {
    const fromKeychain = keychainGet();
    if (fromKeychain) return { tokens: fromKeychain, backend: 'keychain' };
  }
  const fromFile = fileLoad();
  return { tokens: fromFile, backend: 'file' };
}

export function saveTokens(tokens: StoredTokens): TokenBackend {
  const withExpiry = { ...tokens };
  if (withExpiry.expires_in && !withExpiry.expires_at) {
    withExpiry.expires_at = Date.now() + withExpiry.expires_in * 1000 - 30_000;
  }
  if (preferKeychain() && keychainSet(withExpiry)) {
    fileClear();
    process.env.BOTZ_AUTH_LAST_STORE = 'keychain';
    return 'keychain';
  }
  fileSave(withExpiry);
  process.env.BOTZ_AUTH_LAST_STORE = 'file';
  return 'file';
}

export function clearTokens(): void {
  keychainClear();
  fileClear();
}

export function tokenStorageLabel(backend: TokenBackend): string {
  if (backend === 'keychain') {
    return process.platform === 'darwin'
      ? 'OS keychain (service: botz-auth)'
      : 'secret-service keyring (service: botz-auth)';
  }
  return `${authTokenPath()} (mode 0600)`;
}