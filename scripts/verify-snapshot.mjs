import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

const snapshot = new URL('../apps/website/deployment/', import.meta.url);
const manifest = new URL('../docs/migration/production.sha256', import.meta.url);

async function inventory(dir, prefix = '') {
  const entries = {};
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const name = prefix + entry.name;
    const url = new URL(encodeURIComponent(entry.name) + (entry.isDirectory() ? '/' : ''), dir);
    if (entry.isDirectory()) Object.assign(entries, await inventory(url, name + '/'));
    else {
      assert(entry.isFile(), 'Expected a regular deployment file: ' + name);
      entries[name] = createHash('sha256').update(await readFile(url)).digest('hex');
    }
  }
  return entries;
}

const expected = Object.fromEntries((await readFile(manifest, 'utf8')).trimEnd().split('\n').map(line => {
  assert(/^[0-9a-f]{64}  .+$/.test(line), 'Malformed manifest entry: ' + line);
  return [line.slice(66), line.slice(0, 64)];
}));
assert.deepEqual(await inventory(snapshot), expected, 'Production deployment snapshot differs');
console.log('Verified ' + Object.keys(expected).length + ' production paths and SHA-256 hashes');
