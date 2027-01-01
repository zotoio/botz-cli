import { authOrigin } from './auth/origin.js';
import { resolveAccessToken, contextFromStores } from './auth/session.js';
import { readConfig } from './config.js';

/** Environment passed to extension subprocesses (never pass tokens via argv). */
export async function extensionEnv(base: NodeJS.ProcessEnv = process.env): Promise<NodeJS.ProcessEnv> {
  const token = await resolveAccessToken();
  const issuer = authOrigin(readConfig().issuer);
  const { org, project } = contextFromStores();
  const env: NodeJS.ProcessEnv = { ...base };
  if (token) env.BOTZ_AUTH_TOKEN = token;
  env.BOTZ_AUTH_ORIGIN = issuer;
  env.BOTZ_AUTH_ISSUER = issuer;
  if (org) env.BOTZ_ORG = org;
  if (project) env.BOTZ_PROJECT = project;
  return env;
}