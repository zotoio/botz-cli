import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { loadTokens, saveTokens } from './store.js';
import type { StoredTokens } from './types.js';

function readModelAnalysisJson(): StoredTokens | null {
  const dir = process.env.MODEL_ANALYSIS_CONFIG_DIR || join(homedir(), '.config', 'model-analysis');
  for (const name of ['auth.json', 'tokens.json', 'session.json']) {
    const path = join(dir, name);
    if (!existsSync(path)) continue;
    try {
      const data = JSON.parse(readFileSync(path, 'utf8')) as StoredTokens;
      if (data.access_token) return data;
    } catch { /* try next */ }
  }
  if (process.platform === 'linux') {
    const result = spawnSync('secret-tool', [
      'lookup', 'service', 'model-analysis-oauth', 'account', 'default',
    ], { encoding: 'utf8' });
    if (result.status === 0 && result.stdout.trim()) {
      try {
        const data = JSON.parse(result.stdout.trim()) as StoredTokens;
        if (data.access_token) return data;
      } catch { /* ignore */ }
    }
  }
  return null;
}

export async function offerModelAnalysisImport(): Promise<void> {
  const { tokens: existing } = loadTokens();
  if (existing?.access_token) return;
  const legacy = readModelAnalysisJson();
  if (!legacy?.access_token) return;
  if (!process.stdin.isTTY) return;
  const rl = createInterface({ input, output });
  try {
    const answer = await rl.question(
      'Import tokens from an existing model-analysis login? [Y/n] ',
    );
    if (answer.trim() && !/^y(es)?$/i.test(answer.trim())) return;
    saveTokens({ ...legacy, issuer: legacy.issuer ?? process.env.BOTZ_AUTH_ORIGIN ?? 'https://auth.botz.ai' });
    console.log('✓ Imported model-analysis credentials into the botz token store');
  } finally {
    rl.close();
  }
}