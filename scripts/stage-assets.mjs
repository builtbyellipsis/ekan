import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = join(root, 'packages/engineering-data');
const deployment = join(root, 'apps/website/deployment');
const app = process.argv[2];
const sharedFiles = ['EKAN-engineering.glb', 'assembly.json', 'netlist.json', 'prices.json'];

if (app === 'check' || app === 'release') {
  for (const name of sharedFiles) {
    const canonical = join(data, name);
    const snapshot = join(deployment, 'engineering', name);
    if (app === 'release') {
      if (process.argv[3] !== '--update-snapshot') throw new Error('Pass --update-snapshot for an approved release');
      await cp(canonical, snapshot);
    } else if (!(await readFile(canonical)).equals(await readFile(snapshot))) {
      throw new Error('Engineering data differs from deployment snapshot: ' + name);
    }
  }
  console.log('Verified ' + sharedFiles.length + ' shared files');
} else if (app === 'viewer' || app === 'website') {
  const module = join(root, app === 'viewer' ? 'apps/engineering-viewer' : 'apps/website/source');
  const destination = join(module, '.generated', 'public');
  await rm(destination, { recursive: true, force: true });
  await mkdir(join(destination, 'engineering'), { recursive: true });
  const assets = app === 'viewer' ? ['favicon.svg'] : ['favicon.svg', 'fonts', 'media', 'team'];
  for (const name of assets) {
    await cp(join(app === 'viewer' ? join(module, 'public') : deployment, name), join(destination, name), { recursive: true });
  }
  if (app === 'viewer') {
    await cp(data, join(destination, 'engineering'), { recursive: true, filter: path => !path.endsWith('/README.md') });
  } else {
    for (const name of sharedFiles) await cp(join(data, name), join(destination, 'engineering', name));
    await mkdir(join(module, 'src/.generated'), { recursive: true });
    await writeFile(join(module, 'src/.generated/pricing.json'), await readFile(join(data, 'prices.json')));
  }
} else {
  throw new Error('Expected viewer, website, check or release');
}
