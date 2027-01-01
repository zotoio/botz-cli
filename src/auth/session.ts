import { loadTokens, saveTokens, clearTokens } from './store.js';
import { postForm } from './http.js';
import { authOrigin } from './origin.js';
import { readConfig } from '../config.js';
import type { StoredTokens, UserInfo } from './types.js';

const CLIENT_CREDENTIALS_ENABLED = process.env.BOTZ_CLIENT_CREDENTIALS === '1';

function expiresSoon(tokens: StoredTokens): boolean {
  if (!tokens.expires_at) return false;
  return Date.now() >= tokens.expires_at;
}

async function refresh(tokens: StoredTokens, issuer: string): Promise<StoredTokens> {
  if (!tokens.refresh_token) throw new Error('no_refresh_token');
  const result = await postForm(new URL('/oauth/token', issuer), {
    grant_type: 'refresh_token',
    refresh_token: tokens.refresh_token,
    client_id: tokens.client_id ?? 'botz-cli',
  });
  if (!result.ok) throw new Error(String(result.data.error ?? 'refresh_failed'));
  const next: StoredTokens = {
    ...tokens,
    ...(result.data as unknown as StoredTokens),
    issuer,
    refresh_token: String(result.data.refresh_token ?? tokens.refresh_token),
  };
  if (next.expires_in) next.expires_at = Date.now() + next.expires_in * 1000 - 30_000;
  saveTokens(next);
  return next;
}

async function clientCredentials(issuer: string): Promise<string | null> {
  if (!CLIENT_CREDENTIALS_ENABLED) return null;
  const id = process.env.BOTZ_CLIENT_ID;
  const secret = process.env.BOTZ_CLIENT_SECRET;
  if (!id || !secret) return null;
  const result = await postForm(new URL('/oauth/token', issuer), {
    grant_type: 'client_credentials',
    client_id: id,
    client_secret: secret,
  });
  if (!result.ok) return null;
  return String((result.data as unknown as StoredTokens).access_token ?? '');
}

/** Bearer token for API calls: env API key, optional client credentials, else OAuth with refresh. */
export async function resolveAccessToken(): Promise<string | null> {
  if (process.env.BOTZ_API_KEY?.trim()) return process.env.BOTZ_API_KEY.trim();
  const fromCc = await clientCredentials(authOrigin(readConfig().issuer));
  if (fromCc) return fromCc;
  const { tokens } = loadTokens();
  if (!tokens?.access_token) return null;
  const issuer = tokens.issuer ?? authOrigin(readConfig().issuer);
  if (!expiresSoon(tokens)) return tokens.access_token;
  try {
    const refreshed = await refresh(tokens, issuer);
    return refreshed.access_token;
  } catch {
    return null;
  }
}

export async function fetchUserInfo(issuer?: string): Promise<UserInfo | null> {
  const token = await resolveAccessToken();
  if (!token) return null;
  const { tokens } = loadTokens();
  const base = issuer ?? tokens?.issuer ?? authOrigin(readConfig().issuer);
  const res = await fetch(new URL('/oauth/userinfo', base), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json() as Promise<UserInfo>;
}

export async function logoutSession(issuer?: string): Promise<void> {
  const { tokens } = loadTokens();
  const base = issuer ?? tokens?.issuer ?? authOrigin(readConfig().issuer);
  const refresh = tokens?.refresh_token;
  try {
    if (refresh) {
      try {
        await postForm(new URL('/oauth/revoke', base), { token: refresh });
      } catch {
        // Revoke is best-effort when the auth server is unreachable.
      }
    }
  } finally {
    clearTokens();
  }
}

export function contextFromStores(): { org?: string; project?: string } {
  const config = readConfig();
  const { tokens } = loadTokens();
  return {
    org: process.env.BOTZ_ORG ?? config.org ?? tokens?.org,
    project: process.env.BOTZ_PROJECT ?? config.project ?? tokens?.project,
  };
}