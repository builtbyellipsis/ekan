import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import occtImport from 'occt-import-js';
const cad = new URL('../../hardware/cad/', import.meta.url);
const inventory = new URL('cad-inventory.json', cad);
const tessellation = new URL('tessellation/', cad);
await mkdir(tessellation, { recursive: true });
const occt = await occtImport({ wasmBinary: await readFile(new URL('node_modules/occt-import-js/dist/occt-import-js.wasm', import.meta.url)) });
const report = JSON.parse(await readFile(inventory, 'utf8'));
const assets = Object.fromEntries(Object.entries(report).map(([id, model]) => [id, model.source]));
const selected=process.argv.slice(2);
if (selected.some(id => !(id in assets))) throw new Error('Unknown CAD asset: ' + selected.filter(id => !(id in assets)).join(', '));
for(const [id,source] of Object.entries(assets)) {
 if(selected.length&&!selected.includes(id))continue;
 const result=occt.ReadStepFile(await readFile(new URL('components/' + encodeURIComponent(source), cad)),{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:0.002,angularDeflection:0.35});
 if(!result.success||!result.meshes?.length) throw Error(source);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 let triangles=0;
 const meshes=result.meshes.map(m=>{const p=m.attributes.position.array; for(let i=0;i<p.length;i++) {const a=i%3;min[a]=Math.min(min[a],p[i]);max[a]=Math.max(max[a],p[i]);} triangles+=m.index.array.length/3; return {name:m.name,color:m.color,positions:p,indices:m.index.array};});
 report[id]={source,min,max,dimensionsMm:max.map((v,i)=>v-min[i]),triangles,meshes:meshes.length};
 await writeFile(new URL(id + '.json.gz', tessellation),gzipSync(JSON.stringify({source,meshes}), {mtime: 0}));
 await writeFile(inventory,JSON.stringify(report,null,2));
 console.log(id,report[id]);
}
