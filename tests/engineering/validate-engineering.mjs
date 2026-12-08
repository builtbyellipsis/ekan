import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const dir=new URL('../../packages/engineering-data/',import.meta.url);
const read=async n=>JSON.parse(await readFile(new URL(n,dir),'utf8'));
const [d,routes,assembly,mechanical]=await Promise.all(['netlist.json','routing.json','assembly.json','mechanical-validation.json'].map(read));
const checks=[];const check=(name,fn)=>{fn();checks.push({name,result:'pass'});};
const getNet=id=>{const n=d.nets.find(n=>n.id===id);assert(n,`Missing net ${id}`);return n;};
const has=(n,id,pin)=>n.endpoints.some(e=>e.component===id&&e.terminal===pin);
check('Unique component and net identifiers',()=>{assert.equal(new Set(d.nets.map(n=>n.id)).size,d.nets.length);for(const [id,c]of Object.entries(d.components))assert.equal(c.id,id);});
check('Every logical endpoint exists, and each terminal belongs to one net',()=>{const seen=new Set();for(const n of d.nets){assert(n.endpoints.length>=2);for(const e of n.endpoints){assert(d.components[e.component]?.pins[e.terminal],JSON.stringify(e));const key=e.component+'.'+e.terminal;assert(!seen.has(key),'Terminal assigned twice: '+key);seen.add(key);}}});
check('Every declared terminal is connected',()=>{for(const [id,c]of Object.entries(d.components))for(const pin of Object.keys(c.pins))assert(d.nets.some(n=>has(n,id,pin)),`Floating terminal ${id}.${pin}`);});
check('No logical voltage mismatch on declared rails',()=>{for(const n of d.nets)for(const e of n.endpoints){const p=d.components[e.component].pins[e.terminal];if(p.voltage!==null&&n.voltage!==null)assert.equal(p.voltage,n.voltage,`${n.id}: ${e.component}.${e.terminal}`);}});
check('No electrical conductor between foot strap and cane',()=>{for(const n of d.nets){const zones=new Set(n.endpoints.map(e=>d.components[e.component].zone==='strap'));assert.equal(zones.size,1,n.id);}assert.equal(d.wireless.length,1);assert.equal(d.wireless[0].physicalWire,false);});
check('Pi UART crosses TX/RX at 3.3V',()=>{const tx=getNet('PI_TX_TO_S3_RX'),rx=getNet('S3_TX_TO_PI_RX');assert(has(tx,'pi','GPIO14_TX')&&has(tx,'s3','GPIO17'));assert(has(rx,'s3','GPIO16')&&has(rx,'pi','GPIO15_RX'));assert.equal(tx.voltage,3.3);assert(has(getNet('CANE_GND'),'pi','GND'));});
check('Requested cane and foot I2C assignments',()=>{for(const [id,c,p]of [['CANE_SDA','s3','GPIO8'],['CANE_SCL','s3','GPIO9'],['FOOT_SDA','c3','GPIO4'],['FOOT_SCL','c3','GPIO5']])assert(has(getNet(id),c,p));});
check('Actuators use gate resistors, pull-downs and MOSFET returns',()=>{for(const [id,pin]of [['laser','GPIO6'],['buzzer','GPIO7'],['motor','GPIO10']]){assert(has(getNet(id.toUpperCase()+'_CONTROL'),'s3',pin));assert(has(getNet(id.toUpperCase()+'_GATE'),'q_'+id,'G'));assert(has(getNet(id.toUpperCase()+'_GATE'),'rpd_'+id,'A'));const ret=getNet(id.toUpperCase()+'_SWITCHED_RETURN');assert(has(ret,id,'MINUS'));assert(has(ret,'q_'+id,'D'));assert(has(getNet('CANE_GND'),'q_'+id,'S'));if(id!=='laser')assert(has(ret,'d_'+id,'A'));}});
check('Every electrical component has exactly one assembly root',()=>{for(const id of Object.keys(d.components))assert(assembly[id],id);});
check('Route endpoints match netlist and route coordinates',()=>{let expected=0;for(const n of d.nets)expected+=n.endpoints.length-1;assert.equal(routes.length,expected);for(const r of routes){const n=getNet(r.net);assert(has(n,r.source.component,r.source.terminal));assert(has(n,r.destination.component,r.destination.terminal));if(r.pointsMm.length){for(const [index,ep]of [[0,r.source],[r.pointsMm.length-1,r.destination]]){const physical=d.components[ep.component].pins[ep.terminal].physical;assert(physical);assert.deepEqual(r.pointsMm[index],physical.positionMm);}assert(r.radiusMm>0&&r.radiusMm<3);}else assert.equal(r.status,'blocked_unmapped_terminal');}});
check('All six feature flows reference existing physical assemblies',()=>{assert.equal(d.features.length,6);for(const f of d.features)for(const c of f.components)assert(assembly[c]);});
check('Assembled coordinates and explosion offsets are finite',()=>{for(const p of Object.values(assembly))for(const v of [...p.assembledPosition,...p.explodeOffset])assert(Number.isFinite(v));});
// Binary metadata is checked below after the logical checks.
const glb=await readFile(new URL('EKAN-engineering.glb',dir));
assert.equal(glb.readUInt32LE(0),0x46546c67);
const jsonSize=glb.readUInt32LE(12),gltf=JSON.parse(glb.subarray(20,20+jsonSize).toString());
const nodes=gltf.nodes.filter(n=>n.extras?.assembledPosition);
assert.equal(nodes.length,Object.keys(assembly).length);
check('GLB assembly metadata matches shared manifest',()=>{
 for(const n of nodes){const id=n.extras.componentId;assert(assembly[id]);assert.deepEqual(n.extras.assembledPosition,assembly[id].assembledPosition);assert.deepEqual(n.extras.explodeOffset,assembly[id].explodeOffset);}
});
check('Each routed physical branch has exactly one matching GLB mesh',()=>{
 const meshRoutes=new Map();
 for(const node of gltf.nodes.filter(node=>node.extras?.routeId)){
  assert.equal(typeof node.mesh,'number',node.extras.routeId);
  assert(!meshRoutes.has(node.extras.routeId),node.extras.routeId);
  meshRoutes.set(node.extras.routeId,node.extras.netId);
 }
 for(const route of routes){
  if(route.pointsMm.length)assert.equal(meshRoutes.get(route.id),route.net);
  else assert(!meshRoutes.has(route.id),route.id);
 }
 assert.equal(meshRoutes.size,routes.filter(route=>route.pointsMm.length).length);
});
check('Pi UART and signal ground are located on the documented GPIO header',()=>{
 const pins=d.components.pi.pins;
 for(const [pin,number] of [['GND',6],['GPIO14_TX',8],['GPIO15_RX',10]]){
  assert.equal(pins[pin].physical?.headerPin,number);
  assert(pins[pin].physical.positionMm.every(Number.isFinite));
 }
});

const unresolved=routes.filter(r=>!r.pointsMm.length);
const report={status:'PROPOSED — NOT ENGINEERING RELEASE',netlistSha256:createHash('sha256').update(await readFile(new URL('netlist.json',dir))).digest('hex'),checks,counts:{components:Object.keys(d.components).length,nets:d.nets.length,branches:routes.length,proposedRoutes:routes.length-unresolved.length,blockedRoutes:unresolved.length,collisionCandidates:mechanical.collisions.length},releaseBlockers:d.releaseBlockers,unresolvedRoutes:unresolved.map(r=>r.id),scope:'Passing checks establish logical consistency only, not verified pin identities, adequate power, collision-free routing, PCB correctness, firmware reliability or clinical efficacy.'};
const serialized = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--write')) await writeFile(new URL('electrical-validation.json',dir), serialized);
else assert.equal(await readFile(new URL('electrical-validation.json',dir), 'utf8'), serialized, 'Electrical validation report is stale. Re-run with --write after reviewing generation changes.');
console.log(JSON.stringify({checks:checks.length,status:report.status,...report.counts},null,2));
