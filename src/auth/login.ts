import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { pkce } from './pkce.js';
import { postForm } from './http.js';
import { saveTokens, tokenStorageLabel } from './store.js';
import { authOrigin } from './origin.js';
import type { StoredTokens } from './types.js';
import { offerModelAnalysisImport } from './migrate.js';
import { writeConfig } from '../config.js';

export interface LoginOptions {
  issuer?: string;
  clientId?: string;
  noBrowser?: boolean;
  org?: string;
  openUrl?: (url: string) => void;
}

function defaultOpenBrowser(url: string): void {
  const cmd = process.platform === 'darwin' ? 'open'
    : process.platform === 'win32' ? 'cmd'
      : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
}

function applyOrg(tokens: StoredTokens, org?: string): StoredTokens {
  return org ? { ...tokens, org } : tokens;
}

export async function loginLoopback(options: LoginOptions = {}): Promise<StoredTokens> {
  const issuer = options.issuer ?? authOrigin();
  const clientId = options.clientId ?? 'botz-cli';
  const { verifier, challenge } = pkce();
  const state = randomBytes(16).toString('hex');
  const nonce = randomBytes(16).toString('hex');
  const server = createServer();
  const port = await new Promise<number>((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr !== 'string') resolve(addr.port);
      else reject(new Error('login_listen_failed'));
    });
    server.on('error', reject);
  });
  const redirectUri = `http://127.0.0.1:${port}/callback`;
  const authorize = new URL('/cli/authorize', issuer);
  authorize.searchParams.set('client_id', clientId);
  authorize.searchParams.set('redirect_uri', redirectUri);
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('code_challenge', challenge);
  authorize.searchParams.set('code_challenge_method', 'S256');
  authorize.searchParams.set('state', state);
  authorize.searchParams.set('nonce', nonce);
  if (options.org) authorize.searchParams.set('org', options.org);

  console.log(`Opening ${authorize.origin}/cli/authorize in your browser…`);
  console.log(`Waiting for the callback on ${redirectUri} …`);
  (options.openUrl ?? defaultOpenBrowser)(authorize.toString());

  const code = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => {
      server.close();
      reject(new Error('login_timeout'));
    }, 180_000);
    server.on('request', (req, res) => {
      const url = new URL(req.url ?? '/', redirectUri);
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('Signed in. You can close this window.');
      clearTimeout(timer);
      server.close();
      if (url.searchParams.get('state') !== state) reject(new Error('state_mismatch'));
      else {
        const c = url.searchParams.get('code');
        if (!c) reject(new Error('missing_code'));
        else resolve(c);
      }
    });
  });

  const exchanged = await postForm(new URL('/oauth/token', issuer), {
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: verifier,
  });
  if (!exchanged.ok) throw new Error(String(exchanged.data.error ?? 'token_exchange_failed'));
  const tokens = applyOrg({
    ...(exchanged.data as unknown as StoredTokens),
    issuer,
    client_id: clientId,
  }, options.org);
  writeConfig({ issuer });
  const backend = saveTokens(tokens);
  await offerModelAnalysisImport();
  console.log(`✓ Signed in`);
  console.log(`  Token stored in ${tokenStorageLabel(backend)}`);
  return tokens;
}

export async function loginDevice(options: LoginOptions = {}): Promise<StoredTokens> {
  const issuer = options.issuer ?? authOrigin();
  const clientId = options.clientId ?? 'botz-cli';
  const body: Record<string, string> = { client_id: clientId };
  if (options.org) body.org = options.org;
  const start = await postForm(new URL('/cli/device', issuer), body);
  if (!start.ok) throw new Error(String(start.data.error ?? 'device_start_failed'));
  const verificationUri = String(start.data.verification_uri ?? `${issuer}/device`);
  const userCode = String(start.data.user_code ?? '');
  console.log(`To sign in, open:  ${verificationUri}`);
  console.log(`and enter code:    ${userCode}`);
  console.log('Waiting for approval in the browser…');

  const interval = (Number(start.data.interval) || 5) * 1000;
  const deadline = Date.now() + (Number(start.data.expires_in) || 600) * 1000;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, interval));
    const poll = await postForm(new URL('/oauth/token', issuer), {
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      device_code: String(start.data.device_code),
      client_id: clientId,
    });
    if (poll.ok) {
      const tokens = applyOrg({
        ...(poll.data as unknown as StoredTokens),
        issuer,
        client_id: clientId,
      }, options.org);
      writeConfig({ issuer });
      const backend = saveTokens(tokens);
      await offerModelAnalysisImport();
      console.log('✓ Approved. Signed in');
      console.log(`  Token stored in ${tokenStorageLabel(backend)}`);
      return tokens;
    }
    if (poll.data.error === 'authorization_pending') continue;
    if (poll.data.error === 'slow_down') {
      await new Promise(r => setTimeout(r, interval));
      continue;
    }
    throw new Error(String(poll.data.error ?? 'device_login_failed'));
  }
  throw new Error('expired_token');
}

export async function runLogin(args: string[]): Promise<number> {
  let noBrowser = false;
  let org: string | undefined;
  let issuer: string | undefined;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--no-browser') noBrowser = true;
    else if (a === '--org' && args[i + 1]) { org = args[++i]; }
    else if (a === '--issuer' && args[i + 1]) { issuer = args[++i]; }
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: botz login [--no-browser] [--org <org>] [--issuer <url>]
Sign in through auth.botz.ai (loopback + browser, or device code with --no-browser).`);
      return 0;
    } else rest.push(a);
  }
  if (rest.length) throw new Error(`Unexpected arguments: ${rest.join(' ')}`);
  if (noBrowser) await loginDevice({ org, issuer });
  else await loginLoopback({ org, issuer });
  return 0;
}