import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const files = new Set(tracked);
const snapshot = 'apps/website/deployment/';
const canonical = 'packages/engineering-data/';
const isAsset = name => /\.(blend|glb|png|jpe?g|webp|gif|svg|stl|step|stp|mp4|ttf|woff2?|gz)$/i.test(name);
const references = new Set();
const missing = [];
const manifest = JSON.parse(await readFile(path.join(root, 'hardware/cad/cad-inventory.json'), 'utf8'));
function requireAsset(name, source) {
  if (files.has(name)) references.add(name);
  else missing.push(source + ' → ' + name);
}

for (const [key, entry] of Object.entries(manifest)) {
  requireAsset('hardware/cad/components/' + entry.source, 'CAD inventory');
  requireAsset('hardware/cad/tessellation/' + key + '.json.gz', 'Blender generation');
  if (['c3', 'imu', 'laser', 'motor'].includes(key)) {
    requireAsset('hardware/cad/exports/stl/' + entry.source.replace(/\.step$/i, '.stl'), 'CAD export');
  }
}
for (const name of ['hardware/cad/exports/EKAN.glb', 'hardware/cad/assemblies/ekan-assembly.blend',
  ...['ekan-assembly.glb','assembly.json','netlist.json','routing.json','prices.json','electrical-validation.json','mechanical-validation.json'].map(file => canonical + file)]) {
  requireAsset(name, 'engineering generation');
}
const snapshotFiles = (await readFile(path.join(root, 'docs/migration/production.sha256'), 'utf8')).trim().split('\n');
for (const entry of snapshotFiles) requireAsset(snapshot + entry.slice(66), 'protected production snapshot');
for (const name of tracked.filter(name => !name.startsWith(snapshot) && !name.startsWith('docs/migration/')
    && /\.(tsx?|css|html|md)$/.test(name))) {
  const content = await readFile(path.join(root, name), 'utf8');
  if (name.endsWith('.md')) {
    for (const [, target] of content.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      const local = path.posix.normalize(path.posix.join(path.posix.dirname(name), decodeURIComponent(target.split('#')[0]))).replace(/\/$/, '');
      if (files.has(local)) references.add(local);
      else if (!tracked.some(file => file.startsWith(local + '/'))) missing.push(name + ' → ' + target);
    }
  }
  if (!name.startsWith('apps/website/source/')) continue;
  for (const [, target] of content.matchAll(/['"(](\/(?:engineering|media|fonts|team)\/[^'"()\s]+|\/favicon\.svg)['")]/g)) {
    const asset = target.startsWith('/engineering/') ? canonical + target.split('/').at(-1) : snapshot + target.slice(1);
    requireAsset(asset, name);
  }
}

const groups = new Map();
for (const asset of tracked.filter(isAsset)) {
  const bytes = await readFile(path.join(root, asset));
  const hash = createHash('sha256').update(bytes).digest('hex');
  groups.set(hash, [...(groups.get(hash) ?? []), asset]);
}
const duplicates = [...groups.values()].filter(group => group.length > 1);
const prohibited = duplicates.filter(group => group.filter(file => !file.startsWith(snapshot)).length > 1
  && group.some(file => file.startsWith(canonical) || file.endsWith('.glb')));
const compiled = tracked.filter(name => !name.startsWith(snapshot)
  && /(?:^|\/)(?:node_modules|dist|\.generated|\.artifacts)\//.test(name));
const candidates = tracked.filter(name => isAsset(name) && !references.has(name));
console.log('EKAN Asset Audit');
console.log('Referenced assets:', tracked.filter(name => isAsset(name) && references.has(name)).length);
console.log('Generated engineering files:', tracked.filter(name => name.startsWith(canonical) && !name.endsWith('.md')).length);
console.log('Duplicate asset groups:', duplicates.length);
console.log('Unreferenced candidates:', candidates.length);
console.log('Missing references:', missing.length);
for (const group of duplicates) console.log('Duplicate:', group.join(' = '));
if (candidates.length) console.log('REVIEW REQUIRED\n' + candidates.join('\n'));
for (const error of [...missing, ...prohibited.map(group => 'Duplicate generated asset: ' + group.join(', ')), ...compiled]) {
  console.error(error);
}
if (missing.length || prohibited.length || compiled.length) process.exitCode = 1;
