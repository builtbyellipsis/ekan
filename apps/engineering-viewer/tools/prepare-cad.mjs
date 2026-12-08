import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import occtImport from 'occt-import-js';
const assets = {
 motor:'Microdrive Haptic Motor (1).STEP',c3:'ESP32-C3 supermini v5 (1).step',
 tof:'TOF Sensor VL53L5CX (1).step',imu:'GY-521_MPU6050 Accelerometer (1).step',
 laser:'Line Laser (1).step',s3:'ESP32-S3-N16R8_GOOUUU_TECH (1).step',
 camera:'Camera Moudule 3 v8 (1).step',pi:'rpi-5b_with_graphics.step',
 power:'Powerbank (2).stp',buzzer:'Active_Buzzer (2).step'
};
await mkdir('../../hardware/cad/tessellation',{recursive:true});
const occt=await occtImport({wasmBinary:await readFile(new URL('../node_modules/occt-import-js/dist/occt-import-js.wasm', import.meta.url))});
const report=JSON.parse(await readFile('../../hardware/cad/cad-inventory.json','utf8').catch(()=>'{}'));
const selected=process.argv.slice(2);
for(const [id,source] of Object.entries(assets)) {
 if(selected.length&&!selected.includes(id))continue;
 const result=occt.ReadStepFile(await readFile('../../hardware/cad/components/'+source),{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:0.002,angularDeflection:0.35});
 if(!result.success||!result.meshes?.length) throw Error(source);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 let triangles=0;
 const meshes=result.meshes.map(m=>{const p=m.attributes.position.array; for(let i=0;i<p.length;i++) {const a=i%3;min[a]=Math.min(min[a],p[i]);max[a]=Math.max(max[a],p[i]);} triangles+=m.index.array.length/3; return {name:m.name,color:m.color,positions:p,indices:m.index.array};});
 report[id]={source,min,max,dimensionsMm:max.map((v,i)=>v-min[i]),triangles,meshes:meshes.length};
 await writeFile('../../hardware/cad/tessellation/'+id+'.json.gz',gzipSync(JSON.stringify({source,meshes})));
 await writeFile('../../hardware/cad/cad-inventory.json',JSON.stringify(report,null,2));
 console.log(id,report[id]);
}
