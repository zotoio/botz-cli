import { rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { catalog, resolveCatalogName } from './catalog.js';
import { pluginHome } from './plugins.js';

export function removePlugin(name: string): void {
  const resolved = resolveCatalogName(name) ?? name;
  if (!catalog[resolved]) throw new Error(`Unknown extension '${name}'`);
  const home = pluginHome();
  const target = join(home, resolved);
  if (!existsSync(target)) throw new Error(`Extension '${resolved}' is not installed`);
  rmSync(target, { recursive: true, force: true });
  console.log(`Removed ${resolved}.`);
}