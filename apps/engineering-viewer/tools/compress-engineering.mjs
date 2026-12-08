import { rename, stat } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { MeshoptEncoder } from 'meshoptimizer/encoder';

const path = process.argv[2] ?? new URL('../../../packages/engineering-data/EKAN-engineering.glb', import.meta.url).pathname;
const temporaryPath = path + '.tmp.glb';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const document = await io.read(path);
await document.transform(
  reorder({ encoder: MeshoptEncoder, target: 'size', cleanup: false }),
  quantize({ quantizePosition: 16, quantizeNormal: 10, pattern: /^(POSITION|NORMAL)$/ }),
);
document.createExtension(EXTMeshoptCompression).setRequired(true);
const before = (await stat(path)).size;
await io.write(temporaryPath, document);
const after = (await stat(temporaryPath)).size;
await rename(temporaryPath, path);
console.log(`Meshopt GLB ${(before / 1048576).toFixed(1)} MiB → ${(after / 1048576).toFixed(1)} MiB`);
