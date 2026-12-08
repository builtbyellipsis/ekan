import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const canonical = join(root, 'packages/engineering-data');
const snapshot = join(root, 'apps/website/deployment');
const destination = join(root, 'apps/website/source/.generated/public');

await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
for (const name of ['favicon.svg', 'fonts', 'media', 'team']) {
  await cp(join(snapshot, name), join(destination, name), { recursive: true });
}
await cp(canonical, join(destination, 'engineering'), {
  recursive: true,
  filter: name => !name.endsWith('/README.md'),
});
