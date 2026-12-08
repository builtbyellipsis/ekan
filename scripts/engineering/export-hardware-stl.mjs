import { readFile, writeFile } from 'node:fs/promises';
import { Color, SRGBColorSpace, Vector3 } from 'three';
import occtImport from 'occt-import-js';
const inventory = JSON.parse(await readFile(new URL('../../hardware/cad/cad-inventory.json', import.meta.url), 'utf8'));
const assetKeys = ['c3', 'imu', 'laser', 'motor'];
const hardwareAssets = assetKeys.map(key => {
  const { source } = inventory[key];
  return { source, file: 'stl/' + source.replace(/\.step$/i, '.stl') };
});

const directory = new URL('../../hardware/cad/components/', import.meta.url);
const occt = await occtImport({
  wasmBinary: await readFile(new URL('./node_modules/occt-import-js/dist/occt-import-js.wasm', import.meta.url))
});

for (const { source, file } of Object.values(hardwareAssets)) {
  const result = occt.ReadStepFile(await readFile(new URL(source, directory)), {
    linearUnit: 'millimeter',
    linearDeflectionType: 'bounding_box_ratio',
    linearDeflection: 0.002,
    angularDeflection: 0.35
  });
  if (!result.success || !result.meshes.length) throw new Error(`Cannot tessellate ${source}`);

  const triangles = result.meshes.reduce((count, mesh) => count + mesh.index.array.length / 3, 0);
  const stl = Buffer.alloc(84 + triangles * 50);
  // Materialise Magics facet colors are supported by Three.js STLLoader.
  stl.write('COLOR=');
  stl.set([170, 179, 188, 255], 6);
  stl.writeUInt32LE(triangles, 80);
  let offset = 84;
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  const normal = new Vector3();
  const edge = new Vector3();

  for (const mesh of result.meshes) {
    const positions = mesh.attributes.position.array;
    const indices = mesh.index.array;
    const color = mesh.color && new Color(...mesh.color).getRGB({}, SRGBColorSpace);
    const channel = value => Math.round(Math.min(1, Math.max(0, value)) * 31);
    const attribute = color
      ? channel(color.r) | (channel(color.g) << 5) | (channel(color.b) << 10)
      : 0x8000;

    for (let i = 0; i < indices.length; i += 3) {
      a.fromArray(positions, indices[i] * 3);
      b.fromArray(positions, indices[i + 1] * 3);
      c.fromArray(positions, indices[i + 2] * 3);
      normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize();
      for (const vertex of [normal, a, b, c]) {
        for (const value of vertex) {
          stl.writeFloatLE(value, offset);
          offset += 4;
        }
      }
      stl.writeUInt16LE(attribute, offset);
      offset += 2;
    }
  }

  await writeFile(new URL(file, new URL('../../hardware/cad/exports/', import.meta.url)), stl);
  console.log(`${source} → ${file} (${triangles} triangles)`);
}
