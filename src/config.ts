import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname } from 'node:path';
import type { BotzConfig } from './auth/types.js';
import { botzConfigPath } from './auth/paths.js';

export function readConfig(): BotzConfig {
  const path = botzConfigPath();
  if (!existsSync(path)) return {};
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as BotzConfig;
  } catch {
    return {};
  }
}

export function writeConfig(patch: BotzConfig): BotzConfig {
  const path = botzConfigPath();
  const next = { ...readConfig(), ...patch };
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
  chmodSync(path, 0o600);
  return next;
}

export function configGet(key: string): unknown {
  const config = readConfig();
  if (key in config) return config[key as keyof BotzConfig];
  throw new Error(`Unknown config key '${key}'`);
}

export function configSet(key: string, value: string): void {
  const allowed = new Set(['issuer', 'org', 'project', 'output']);
  if (!allowed.has(key)) throw new Error(`Unknown config key '${key}'`);
  if (key === 'output' && value !== 'text' && value !== 'json') {
    throw new Error("output must be 'text' or 'json'");
  }
  writeConfig({ [key]: value } as BotzConfig);
}