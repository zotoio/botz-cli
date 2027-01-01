# CI usage

Use static API keys in pipelines—no browser login.

```yaml
env:
  BOTZ_API_KEY: ${{ secrets.BOTZ_API_KEY }}
steps:
  - run: npm install -g @zotoio/botz-cli
  - run: botz plugins install analysis
  - run: botz analysis execute --suite coding-capability-v3
```

For Swarm workers:

```yaml
env:
  SWARM_TOKEN: ${{ secrets.SWARM_TOKEN }}
  # or BOTZ_API_KEY for shared org keys
```

Optional OAuth client credentials (when auth.botz.ai supports the grant):

```yaml
env:
  BOTZ_CLIENT_CREDENTIALS: "1"
  BOTZ_CLIENT_ID: ${{ secrets.BOTZ_CLIENT_ID }}
  BOTZ_CLIENT_SECRET: ${{ secrets.BOTZ_CLIENT_SECRET }}
```

Never echo `botz auth token` output in public logs.