import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const folder = 'packages/engineering-data/';
const read = path => readFile(new URL(path, root));
const readJson = async path => JSON.parse(await read(path));
const sha = data => createHash('sha256').update(data).digest('hex');
const dataFiles = ['netlist.json', 'assembly.json', 'routing.json', 'mechanical-validation.json', 'prices.json', 'ekan-assembly.glb'];
const files = await Promise.all(dataFiles.map(name => read(folder + name)));
const [data, assembly, routing, mechanical, prices] = files.slice(0, 5).map(bytes => JSON.parse(bytes));
const glb = files[5];
const bom = await readJson('hardware/electronics/bom/components.json');
const inventory = await readJson('hardware/cad/cad-inventory.json');

assert.equal(data.schemaVersion, 2);
assert.equal(data.components.cane_mcu.asset, 'c3');
assert.equal(data.components.strap_mcu.asset, 'c3');
assert.equal(data.components.strap_imu.asset, 'imu');
assert.equal(Object.values(data.components).filter(part => part.asset === 'imu').length, 1);
assert(data.components.smartphone.virtualOnly && !assembly.smartphone);
assert.deepEqual(data.components.smartphone.pins, {});
const obsolete = /^(pi|s3|camera|sd|tof|foot_imu|imu|bank|battery|ai_shell)(?:_|$)/i;
assert(Object.keys(data.components).every(id => !obsolete.test(id)));
assert(Object.keys(assembly).every(id => !obsolete.test(id)));
assert.deepEqual(Object.keys(inventory).sort(), ['buzzer', 'c3', 'imu', 'laser', 'motor', 'power']);

const nets = new Map(data.nets.map(net => [net.id, net]));
assert.equal(nets.size, data.nets.length);
const seen = new Set();
for (const net of data.nets) {
  assert(net.endpoints.length >= 2);
  assert.equal(new Set(net.endpoints.map(endpoint => data.components[endpoint.component]?.zone === 'strap')).size, 1);
  for (const { component, terminal } of net.endpoints) {
    const part = data.components[component];
    assert(part && !part.virtualOnly && Object.hasOwn(part.pins, terminal), component + '.' + terminal);
    const key = component + '.' + terminal;
    assert(!seen.has(key), 'Repeated terminal ' + key);
    seen.add(key);
  }
}
for (const part of Object.values(data.components)) {
  assert(part.virtualOnly || assembly[part.id], 'Missing physical assembly ' + part.id);
  assert(!part.asset || inventory[part.asset], 'Missing supplier asset ' + part.asset);
  for (const [name, pin] of Object.entries(part.pins)) {
    assert(seen.has(part.id + '.' + name));
    assert.equal(pin.voltage, null, 'Unverified numeric rating added');
    assert(!pin.physical?.verified, 'Unverified terminal marked verified');
  }
}
assert.deepEqual(data.wireless.map(link => [link.source, link.destination, link.protocol, link.physicalWire]),
  [['strap_mcu', 'smartphone', 'BLE', false], ['smartphone', 'cane_mcu', 'BLE', false]]);
assert.equal(data.features.length, 6);
assert(data.features.every(feature => feature.components.every(id => data.components[id])));
assert.deepEqual(prices, bom);
assert.equal(bom.items.reduce((sum, item) => sum + item.amount, 0), 1040);
for (const item of bom.items) assert(item.members.every(id => data.components[id]));
for (const id of ['controllers', 'buttons']) {
  const item = bom.items.find(row => row.id === id);
  assert.equal(item.quantity, item.members.length);
  assert(item.members.every(id => assembly[id]));
}

assert.equal(glb.readUInt32LE(0), 0x46546c67);
const exported = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
const parts = exported.nodes.filter(node => node.extras?.assembledPosition);
assert.equal(parts.length, Object.keys(assembly).length);
assert.equal(new Set(parts.map(node => node.extras.componentId)).size, parts.length);
for (const { extras } of parts) {
  const part = assembly[extras.componentId];
  assert(part);
  assert.deepEqual(extras.assembledPosition, part.assembledPosition);
  assert.deepEqual(extras.explodeOffset, part.explodeOffset);
  assert([...part.assembledPosition, ...part.explodeOffset].every(Number.isFinite));
}
const routeMeshes = new Map(exported.nodes.filter(node => node.extras?.routeId)
  .map(node => [node.extras.routeId, node.extras.netId]));
const physical = endpoint => data.components[endpoint.component].pins[endpoint.terminal].physical;
assert.equal(routing.length, data.nets.reduce((count, net) => count + net.endpoints.length - 1, 0));
assert.equal(new Set(routing.map(route => route.id)).size, routing.length);
for (const route of routing) {
  const net = nets.get(route.net);
  for (const endpoint of [route.source, route.destination]) assert(net.endpoints.some(e =>
    e.component === endpoint.component && e.terminal === endpoint.terminal));
  if (route.pointsMm.length) {
    assert.deepEqual(route.pointsMm[0], physical(route.source)?.positionMm);
    assert.deepEqual(route.pointsMm.at(-1), physical(route.destination)?.positionMm);
    assert.equal(routeMeshes.get(route.id), route.net);
  } else {
    assert.equal(route.status, 'blocked_unmapped_terminal');
    assert(!routeMeshes.has(route.id));
  }
}
assert.equal(routeMeshes.size, routing.filter(route => route.pointsMm.length).length);
assert(mechanical.envelopeChecks.every(check => assembly[check.component] && assembly[check.housing]));
assert(mechanical.limitations.some(note => note.includes('mount deferred')));

const sourcePaths = [
  'hardware/electronics/bom/components.json',
  'hardware/cad/cad-inventory.json',
  'hardware/cad/exports/EKAN.glb',
  'scripts/engineering/design-netlist.py',
  'scripts/engineering/build-engineering.py',
  'scripts/engineering/compress-engineering.mjs',
  ...Object.values(inventory).map(part => 'hardware/cad/components/' + part.source),
  ...(await readdir(new URL('hardware/cad/tessellation/', root))).sort().map(name => 'hardware/cad/tessellation/' + name),
];
const report = {
  status: 'Proposed virtual engineering design. Physical and clinical suitability are unverified.',
  checks: ['stable identifiers', 'isolated wired domains', 'wireless-only phone', 'BOM quantities and budget',
    'assembly and mesh parity', 'route endpoints and blocked routes', 'mechanical limitations', 'source and output hashes'],
  counts: {
    assemblies: parts.length, components: Object.keys(data.components).length, nets: nets.size,
    modeledRoutes: routeMeshes.size, blockedRoutes: routing.length - routeMeshes.size,
    collisionCandidates: mechanical.collisions.length,
  },
  releaseBlockers: data.releaseBlockers,
  sourceSha256: Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha(await read(path))]))),
  outputSha256: Object.fromEntries(dataFiles.map((name, index) => [name, sha(files[index])])),
};
const serialized = JSON.stringify(report, null, 2) + '\n';
const path = folder + 'electrical-validation.json';
if (process.argv.includes('--write')) await writeFile(new URL(path, root), serialized);
else assert.equal((await read(path)).toString(), serialized, 'Engineering sources or outputs changed. Regenerate and review the report.');
console.log(JSON.stringify(report.counts, null, 2));
