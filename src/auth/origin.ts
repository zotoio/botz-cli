import { readConfig } from '../config.js';
import { loadTokens } from './store.js';

/** Configurable auth issuer (env BOTZ_AUTH_ORIGIN, default production). */
export function authOrigin(configIssuer?: string): string {
  const fromEnv = process.env.BOTZ_AUTH_ORIGIN?.replace(/\/$/, '');
  if (fromEnv) return fromEnv;
  if (configIssuer) return configIssuer.replace(/\/$/, '');
  return 'https://auth.botz.ai';
}

/** Issuer from the active sign-in session (stored tokens), then config/env defaults. */
export function activeIssuer(): string {
  const { tokens } = loadTokens();
  if (tokens?.issuer) return tokens.issuer.replace(/\/$/, '');
  return authOrigin(readConfig().issuer);
}