# Authentication

`botz` signs you in once against **auth.botz.ai** (configurable with `BOTZ_AUTH_ORIGIN`, default `https://auth.botz.ai`).

## Interactive sign-in

```bash
botz login                  # browser + loopback callback (PKCE S256)
botz login --no-browser     # device code flow for SSH and headless hosts
botz login --org acme       # hint org for tenant routing
```

Tokens are stored in the **OS keychain** when available (`service: botz-auth`, Linux `secret-tool`, macOS Keychain). If the keychain is unavailable or `BOTZ_AUTH_TOKEN_STORE=file`, tokens are written to `~/.config/botz/auth.json` with mode `0600`. Short-lived access tokens are refreshed automatically using the refresh token; `botz logout` revokes the refresh token.

On first `botz login`, if a plain JSON model-analysis token file exists under `~/.config/model-analysis/`, you are offered a one-time import into the botz store.

## Whoami and tokens

```bash
botz whoami
botz whoami --json
botz auth token              # print access token to stdout (for scripts)
```

**Never pass bearer tokens as command-line arguments** (they appear in process listings). Extensions receive `BOTZ_AUTH_TOKEN`, `BOTZ_AUTH_ORIGIN`, `BOTZ_ORG`, and `BOTZ_PROJECT` in the environment, or may run `botz auth token`.

## CI and API keys

For pipelines, set a static bearer key:

```bash
export BOTZ_API_KEY=bzt_...
botz analysis execute --suite my-suite
```

Swarm continues to accept `SWARM_TOKEN`, `SWARM_WORKER_TOKEN`, and `BOTZ_API_KEY`.

OAuth **client credentials** for service accounts is feature-flagged with `BOTZ_CLIENT_CREDENTIALS=1` and `BOTZ_CLIENT_ID` / `BOTZ_CLIENT_SECRET` once auth.botz.ai supports the grant.

## Context

Org and project context live in `~/.config/botz/config.json` and are passed to tools as `BOTZ_ORG` and `BOTZ_PROJECT`:

```bash
botz context show
botz context use --org acme --project core-evals
botz org use acme
botz project use core-evals
```