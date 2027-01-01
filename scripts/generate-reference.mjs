#!/usr/bin/env node
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(fileURLToPath(new URL('..', import.meta.url)));
const cli = join(root, 'dist/cli.js');
const outDir = join(root, 'docs/reference');

function capture(args) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    env: { ...process.env, PATH: '', BOTZ_PLUGIN_HOME: join(root, '.empty-plugins') },
  });
  return (result.stdout || result.stderr || '').trimEnd();
}

mkdirSync(outDir, { recursive: true });

writeFileSync(join(outDir, 'botz.md'), `# botz\n\n\`\`\`text\n${capture(['--help'])}\n\`\`\`\n`);
writeFileSync(join(outDir, 'botz-login.md'), `# botz login\n\n\`\`\`text\n${capture(['login', '--help'])}\n\`\`\`\n`);
writeFileSync(join(outDir, 'botz-mcp.md'), `# botz mcp\n\n\`\`\`text\n${capture(['mcp', '--help'])}\n\`\`\`\n`);

console.log(`Wrote reference docs to ${outDir}`);