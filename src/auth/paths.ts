import { homedir } from 'node:os';
import { join } from 'node:path';

export function authTokenPath(): string {
  return process.env.BOTZ_AUTH_FILE || join(homedir(), '.config', 'botz', 'auth.json');
}

export function botzConfigPath(): string {
  return process.env.BOTZ_CONFIG_FILE || join(homedir(), '.config', 'botz', 'config.json');
}