import { writeConfig, readConfig, configGet, configSet } from '../config.js';
import { loadTokens, saveTokens } from '../auth/store.js';
import { runLogin } from '../auth/login.js';
import { fetchUserInfo, logoutSession, resolveAccessToken, contextFromStores } from '../auth/session.js';
import { authOrigin } from '../auth/origin.js';

export async function handleAuth(args: string[]): Promise<number> {
  const sub = args[0];
  if (sub === 'token') {
  const rest = args.slice(1);
    if (rest.includes('--help') || rest.includes('-h')) {
      console.log('Usage: botz auth token\nPrint a fresh access token to stdout for scripts and subcommands.');
      return 0;
    }
    const token = await resolveAccessToken();
    if (!token) {
      console.error('botz: not signed in. Run: botz login');
      return 1;
    }
    process.stdout.write(`${token}\n`);
    return 0;
  }
  if (!sub || sub === '--help' || sub === '-h') {
    console.log('Usage: botz auth token\nPrint a fresh access token (never pass tokens as command-line arguments).');
    return 0;
  }
  throw new Error(`Unknown auth command '${sub}'`);
}

export async function handleWhoami(args: string[]): Promise<number> {
  const json = args.includes('--json');
  if (args.some(a => a !== '--json' && a.startsWith('-'))) throw new Error('Usage: botz whoami [--json]');
  const info = await fetchUserInfo();
  const ctx = contextFromStores();
  const config = readConfig();
  if (!info && !process.env.BOTZ_API_KEY) {
    console.error('botz: not signed in. Run: botz login');
    return 1;
  }
  if (process.env.BOTZ_API_KEY && !info) {
    const line = {
      subject: 'api_key',
      org: ctx.org,
      project: ctx.project,
      issuer: authOrigin(config.issuer),
    };
    if (json) console.log(JSON.stringify(line, null, 2));
    else {
      console.log('token:api_key');
      if (ctx.org) console.log(`Org:      ${ctx.org}`);
      if (ctx.project) console.log(`Project:  ${ctx.project}`);
    }
    return 0;
  }
  const email = info?.email ?? info?.preferred_username ?? info?.sub ?? 'unknown';
  if (json) console.log(JSON.stringify({ ...info, org: ctx.org ?? info?.org, project: ctx.project ?? info?.project }, null, 2));
  else {
    console.log(email);
    if (info?.provider) console.log(`Provider: ${info.provider}`);
    if (ctx.org ?? info?.org) console.log(`Org:      ${ctx.org ?? info?.org}`);
    if (ctx.project ?? info?.project) console.log(`Project:  ${ctx.project ?? info?.project}`);
    if (Array.isArray(info?.sites) && info.sites.length) {
      console.log(`Sites:    ${info.sites.join(', ')}`);
    }
  }
  return 0;
}

export async function handleLogout(args: string[]): Promise<number> {
  if (args.length && !['--help', '-h'].includes(args[0])) throw new Error('Usage: botz logout');
  await logoutSession();
  console.log('✓ Signed out. Refresh token revoked and local token removed.');
  return 0;
}

export async function handleOrg(args: string[]): Promise<number> {
  const action = args[0] ?? 'list';
  if (action === 'use') {
    const org = args[1];
    if (!org) throw new Error('Usage: botz org use <org>');
    writeConfig({ org });
    const { tokens } = loadTokens();
    if (tokens) saveTokens({ ...tokens, org });
    console.log(`✓ Org: ${org}`);
    return 0;
  }
  if (action === 'list') {
    console.log('Orgs are listed by auth.botz.ai after sign-in. Set one with: botz org use <org>');
    return 0;
  }
  throw new Error(`Unknown org command '${action}'`);
}

export async function handleProject(args: string[]): Promise<number> {
  const action = args[0] ?? 'list';
  if (action === 'use') {
    const project = args[1];
    if (!project) throw new Error('Usage: botz project use <project>');
    writeConfig({ project });
    const { tokens } = loadTokens();
    if (tokens) saveTokens({ ...tokens, project });
    console.log(`✓ Project: ${project}`);
    return 0;
  }
  if (action === 'list') {
    console.log('Projects are listed by each site API. Set one with: botz project use <project>');
    return 0;
  }
  throw new Error(`Unknown project command '${action}'`);
}

export async function handleContext(args: string[]): Promise<number> {
  const action = args.shift() ?? 'show';
  if (action === 'show') {
    const ctx = contextFromStores();
    const config = readConfig();
    const json = args.includes('--json');
    const payload = { org: ctx.org, project: ctx.project, issuer: authOrigin(config.issuer) };
    if (json) console.log(JSON.stringify(payload, null, 2));
    else {
      console.log(`Issuer:   ${payload.issuer}`);
      console.log(`Org:      ${ctx.org ?? '(not set)'}`);
      console.log(`Project:  ${ctx.project ?? '(not set)'}`);
    }
    return 0;
  }
  if (action === 'use') {
    let org: string | undefined;
    let project: string | undefined;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--org' && args[i + 1]) org = args[++i];
      else if (args[i] === '--project' && args[i + 1]) project = args[++i];
      else throw new Error('Usage: botz context use [--org <org>] [--project <project>]');
    }
    if (!org && !project) throw new Error('Usage: botz context use [--org <org>] [--project <project>]');
    const patch: { org?: string; project?: string } = {};
    if (org) patch.org = org;
    if (project) patch.project = project;
    writeConfig(patch);
    const { tokens } = loadTokens();
    if (tokens) saveTokens({ ...tokens, ...patch });
    if (org) console.log(`✓ Org: ${org}`);
    if (project) console.log(`✓ Project: ${project}`);
    return 0;
  }
  throw new Error(`Unknown context command '${action}'`);
}

export async function handleConfig(args: string[]): Promise<number> {
  const action = args[0] ?? 'list';
  if (action === 'list') {
    console.log(JSON.stringify(readConfig(), null, 2));
    return 0;
  }
  if (action === 'get') {
    const key = args[1];
    if (!key) throw new Error('Usage: botz config get <key>');
    console.log(String(configGet(key)));
    return 0;
  }
  if (action === 'set') {
    const key = args[1];
    const value = args[2];
    if (!key || value === undefined) throw new Error('Usage: botz config set <key> <value>');
    configSet(key, value);
    return 0;
  }
  throw new Error(`Unknown config command '${action}'`);
}

export { runLogin };