import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';

const codes = new Map();
const devices = new Map();

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function parseBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      try {
        resolve(Object.fromEntries(new URLSearchParams(data)));
      } catch {
        resolve({});
      }
    });
  });
}

export function startMockAuthServer() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (req.method === 'GET' && url.pathname === '/cli/authorize') {
      const state = url.searchParams.get('state');
      const redirect = url.searchParams.get('redirect_uri');
      const challenge = url.searchParams.get('code_challenge');
      const code = randomBytes(12).toString('hex');
      codes.set(code, { challenge, redirect, state });
      res.writeHead(302, { Location: `${redirect}?code=${code}&state=${state}` });
      res.end();
      return;
    }
    if (req.method === 'POST' && url.pathname === '/cli/device') {
      const device = randomBytes(8).toString('hex');
      devices.set(device, { approved: true });
      json(res, 200, {
        device_code: device,
        user_code: 'TEST-CODE',
        verification_uri: 'http://127.0.0.1/device',
        expires_in: 600,
        interval: 1,
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/oauth/token') {
      const body = await parseBody(req);
      if (body.grant_type === 'authorization_code') {
        const entry = codes.get(body.code);
        if (!entry || entry.redirect !== body.redirect_uri) {
          json(res, 400, { error: 'invalid_grant' });
          return;
        }
        const verifier = body.code_verifier ?? '';
        const challenge = createHash('sha256').update(verifier).digest('base64url');
        if (challenge !== entry.challenge) {
          json(res, 400, { error: 'invalid_grant' });
          return;
        }
        json(res, 200, {
          access_token: 'access_mock',
          refresh_token: 'refresh_mock',
          expires_in: 3600,
          token_type: 'Bearer',
        });
        return;
      }
      if (body.grant_type === 'urn:ietf:params:oauth:grant-type:device_code') {
        if (!devices.has(body.device_code)) {
          json(res, 400, { error: 'authorization_pending' });
          return;
        }
        json(res, 200, {
          access_token: 'access_device',
          refresh_token: 'refresh_device',
          expires_in: 3600,
        });
        return;
      }
      if (body.grant_type === 'refresh_token') {
        json(res, 200, {
          access_token: 'access_refreshed',
          refresh_token: body.refresh_token,
          expires_in: 3600,
        });
        return;
      }
      json(res, 400, { error: 'unsupported_grant' });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/oauth/userinfo') {
      json(res, 200, {
        sub: 'user-1',
        email: 'alex@example.com',
        provider: 'GitHub',
        sites: ['analysis', 'swarm'],
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/oauth/revoke') {
      json(res, 200, {});
      return;
    }
    json(res, 404, { error: 'not_found' });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}