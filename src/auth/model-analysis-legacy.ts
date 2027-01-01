import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { StoredTokens } from './types.js';

const KEYRING_SERVICE = 'model-analysis-oauth';

export interface ModelAnalysisCredentialRecord {
  site?: string;
  client_id?: string;
  token_endpoint?: string;
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
}

export function modelAnalysisConfigDir(): string {
  return process.env.MODEL_ANALYSIS_CONFIG_DIR || join(homedir(), '.config', 'model-analysis');
}

export function modelAnalysisDefaultSite(): string {
  return String(process.env.MODEL_ANALYSIS_SITE || process.env.ANALYSIS_SITE || 'https://analysis.botz.ai').replace(/\/$/, '');
}

function keyPath(dir = modelAnalysisConfigDir()): string {
  return join(dir, 'storage.key');
}

function encPath(dir = modelAnalysisConfigDir()): string {
  return join(dir, 'credentials.enc');
}

/** Same AES-256-GCM layout as model-analysis-tools `src/secure-store.mjs`. */
export function decryptCredentialsEncFile(
  encFile: string,
  keyFile: string,
): Record<string, ModelAnalysisCredentialRecord> {
  if (!existsSync(encFile) || !existsSync(keyFile)) {
    throw new Error('missing_storage_key');
  }
  const key = readFileSync(keyFile);
  if (key.length !== 32) throw new Error('invalid_storage_key');
  const buf = Buffer.from(readFileSync(encFile, 'utf8'), 'base64url');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
  return JSON.parse(plain) as Record<string, ModelAnalysisCredentialRecord>;
}

/** Encrypt for tests (round-trip parity with model-analysis-tools). */
export function encryptCredentialsForTest(
  data: Record<string, ModelAnalysisCredentialRecord>,
  keyFile: string,
  encFile: string,
): void {
  mkdirSync(join(keyFile, '..'), { recursive: true, mode: 0o700 });
  if (!existsSync(keyFile)) {
    writeFileSync(keyFile, randomBytes(32), { mode: 0o600 });
    chmodSync(keyFile, 0o600);
  }
  const key = readFileSync(keyFile);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, tag, enc]).toString('base64url');
  writeFileSync(encFile, payload, { mode: 0o600 });
  chmodSync(encFile, 0o600);
}

function secretToolLookup(account: string): string | null {
  const ran = spawnSync('secret-tool', ['lookup', 'service', KEYRING_SERVICE, 'account', account], { encoding: 'utf8' });
  if (ran.status !== 0) return null;
  return String(ran.stdout || '').trim() || null;
}

export function recordToStoredTokens(record: ModelAnalysisCredentialRecord): StoredTokens | null {
  if (!record.access_token) return null;
  return {
    access_token: record.access_token,
    refresh_token: record.refresh_token,
    expires_at: record.expires_at,
    issuer: record.site,
    client_id: record.client_id,
  };
}

export type LegacyDiscovery =
  | { kind: 'tokens'; tokens: StoredTokens; source: 'json' | 'keyring' | 'credentials.enc' }
  | { kind: 'hint'; message: string };

export function discoverLegacyModelAnalysis(): LegacyDiscovery | null {
  const dir = modelAnalysisConfigDir();
  const site = modelAnalysisDefaultSite();

  for (const name of ['auth.json', 'tokens.json', 'session.json']) {
    const path = join(dir, name);
    if (!existsSync(path)) continue;
    try {
      const data = JSON.parse(readFileSync(path, 'utf8')) as StoredTokens;
      if (data.access_token) return { kind: 'tokens', tokens: data, source: 'json' };
    } catch { /* continue */ }
  }

  if (process.platform === 'linux') {
    const raw = secretToolLookup(site);
    if (raw) {
      try {
        const record = JSON.parse(raw) as ModelAnalysisCredentialRecord;
        const tokens = recordToStoredTokens(record);
        if (tokens) return { kind: 'tokens', tokens, source: 'keyring' };
      } catch { /* ignore */ }
    }
  }

  const enc = encPath(dir);
  const key = keyPath(dir);
  if (existsSync(enc)) {
    if (!existsSync(key)) {
      return {
        kind: 'hint',
        message:
          'Found model-analysis credentials.enc but storage.key is missing. Run botz login once to sign in through auth.botz.ai.',
      };
    }
    try {
      const file = decryptCredentialsEncFile(enc, key);
      const record = file[site] ?? Object.values(file).find(r => r?.access_token);
      const tokens = record ? recordToStoredTokens(record) : null;
      if (tokens) return { kind: 'tokens', tokens, source: 'credentials.enc' };
    } catch {
      return {
        kind: 'hint',
        message:
          'Could not read model-analysis credentials.enc. Run botz login once to sign in through auth.botz.ai.',
      };
    }
  }

  return null;
}