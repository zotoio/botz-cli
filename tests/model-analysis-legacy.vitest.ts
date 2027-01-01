import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  decryptCredentialsEncFile,
  encryptCredentialsForTest,
  discoverLegacyModelAnalysis,
  modelAnalysisDefaultSite,
} from '../dist/auth/model-analysis-legacy.js';

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'botz-ma-'));
  process.env.MODEL_ANALYSIS_CONFIG_DIR = root;
  process.env.MODEL_ANALYSIS_SITE = 'https://analysis.botz.ai';
});

afterEach(() => {
  delete process.env.MODEL_ANALYSIS_CONFIG_DIR;
  delete process.env.MODEL_ANALYSIS_SITE;
  rmSync(root, { recursive: true, force: true });
});

describe('model-analysis credentials.enc', () => {
  it('round-trips AES-256-GCM like model-analysis-tools secure-store', () => {
    const site = modelAnalysisDefaultSite();
    const keyFile = join(root, 'storage.key');
    const encFile = join(root, 'credentials.enc');
    const record = {
      [site]: {
        site,
        access_token: 'analysis-access',
        refresh_token: 'analysis-refresh',
        expires_at: Date.now() + 3600_000,
        client_id: 'dyn-client',
      },
    };
    encryptCredentialsForTest(record, keyFile, encFile);
    const parsed = decryptCredentialsEncFile(encFile, keyFile);
    expect(parsed[site]?.access_token).toBe('analysis-access');
  });

  it('discovers encrypted credentials for import', () => {
    const site = modelAnalysisDefaultSite();
    encryptCredentialsForTest({
      [site]: { site, access_token: 'from-enc' },
    }, join(root, 'storage.key'), join(root, 'credentials.enc'));
    const found = discoverLegacyModelAnalysis();
    expect(found?.kind).toBe('tokens');
    if (found?.kind === 'tokens') {
      expect(found.source).toBe('credentials.enc');
      expect(found.tokens.access_token).toBe('from-enc');
    }
  });

  it('returns a hint when credentials.enc exists without storage.key', () => {
    encryptCredentialsForTest({ x: { access_token: 'a' } }, join(root, 'storage.key'), join(root, 'credentials.enc'));
    rmSync(join(root, 'storage.key'));
    const found = discoverLegacyModelAnalysis();
    expect(found?.kind).toBe('hint');
  });
});