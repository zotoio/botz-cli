import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { loadTokens, saveTokens } from './store.js';
import { discoverLegacyModelAnalysis } from './model-analysis-legacy.js';

export function legacyImportHint(): string | null {
  const discovery = discoverLegacyModelAnalysis();
  if (discovery?.kind === 'hint') return discovery.message;
  return null;
}

export async function offerModelAnalysisImport(): Promise<void> {
  const hint = legacyImportHint();
  if (hint) {
    console.log(`Note: ${hint}`);
  }

  const { tokens: existing } = loadTokens();
  if (existing?.access_token) return;

  const discovery = discoverLegacyModelAnalysis();
  if (!discovery || discovery.kind !== 'tokens') return;
  const legacy = discovery.tokens;
  if (!legacy.access_token) return;

  if (!process.stdin.isTTY) return;
  const rl = createInterface({ input, output });
  try {
    const note = discovery.source === 'credentials.enc'
      ? ' (from encrypted credentials.enc; analysis.botz.ai tokens — run botz login again when auth.botz.ai is your org SSO)'
      : '';
    const answer = await rl.question(
      `Import tokens from an existing model-analysis login${note}? [Y/n] `,
    );
    if (answer.trim() && !/^y(es)?$/i.test(answer.trim())) return;
    saveTokens({
      ...legacy,
      issuer: legacy.issuer ?? process.env.BOTZ_AUTH_ORIGIN ?? 'https://auth.botz.ai',
    });
    console.log('✓ Imported model-analysis credentials into the botz token store');
  } finally {
    rl.close();
  }
}