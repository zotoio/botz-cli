import { chmodSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { StoredTokens } from './types.js';
import { authTokenPath } from './paths.js';
import { platformKeychainAdapter } from './keychain.js';

export type TokenBackend = 'keychain' | 'file';

function preferKeychain(): boolean {
  const forced = process.env.BOTZ_AUTH_TOKEN_STORE?.toLowerCase();
  if (forced === 'file') return false;
  if (forced === 'keychain') return true;
  return true;
}

function keychainGet(): StoredTokens | null {
  const raw = platformKeychainAdapter().get();
  if (!raw) return null;
  try { return JSON.parse(raw) as StoredTokens; } catch { return null; }
}

function keychainSet(tokens: StoredTokens): boolean {
  return platformKeychainAdapter().set(JSON.stringify(tokens));
}

function keychainClear(): void {
  platformKeychainAdapter().clear();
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
    if (process.platform === 'darwin') return 'OS keychain (service: botz-auth)';
    if (process.platform === 'win32') return 'Windows Credential Manager (service: botz-auth)';
    return 'secret-service keyring (service: botz-auth)';
  }
  return `${authTokenPath()} (mode 0600)`;
}