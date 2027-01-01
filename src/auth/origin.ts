/** Configurable auth issuer (env BOTZ_AUTH_ORIGIN, default production). */
export function authOrigin(configIssuer?: string): string {
  const fromEnv = process.env.BOTZ_AUTH_ORIGIN?.replace(/\/$/, '');
  if (fromEnv) return fromEnv;
  if (configIssuer) return configIssuer.replace(/\/$/, '');
  return 'https://auth.botz.ai';
}