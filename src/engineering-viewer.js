import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import './engineering.css';

const base = import.meta.env.BASE_URL + 'engineering/';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionPreference.matches;
const zones = { all:'Complete assembly', structure:'Outer structure', handle:'Handle & cues', control:'Cane controller', ai:'AI & vision', power:'Power system', strap:'Wireless ankle strap' };
const state = { mode:'cane', zone:'all', explode:0, amount:0, cutaway:false, wiring:false, category:'all', selected:null, net:null, feature:null, running:true, tilt:0 };
let data, manifest, routes, validation, model, ready=false, cameraGoal=null, diagramOpen=false;
const parts = new Map(), materials=[], wireMeshes=[];
const netById = new Map(), routesById = new Map();

document.body.innerHTML = `
 <header class="topbar"><a class="brand" href="./">EKAN<span>ENGINEERING EXPLORER</span></a><div class="project-state"><i></i> VIRTUAL PROTOTYPE </div><button id="open-circuit">Circuit & netlist ↗</button></header>
 <main><section class="viewport" aria-label="Interactive 3D engineering model"><div id="stage"></div>
 <div class="view-heading"><h1 id="view-title">EKAN cane assembly</h1><p id="view-subtitle">ESP32-S3 controller · Raspberry Pi 5 vision module</p></div>
 <div class="mode-tabs" role="group" aria-label="Assembly mode"><button data-mode="cane" aria-pressed="true">Cane assembly</button><button data-mode="strap" aria-pressed="false">Ankle strap · BLE</button></div>
 <div id="loading" role="status">Loading engineering assembly…</div><div id="part-label" hidden></div>
 <div class="view-tools"><button data-camera="front">Front</button><button data-camera="side">Side</button><button data-camera="top">Top</button><button data-camera="iso">Isometric</button><button id="reset">Reset view</button></div>
 <div class="viewport-note" id="viewport-note">Drag to orbit · Scroll to zoom · Right drag to pan</div>
 <div class="scale-note">METRIC CAD <span>Source cane calibration provisional</span></div>
 </section>
 <aside class="inspector" aria-label="Engineering inspector">
 <section class="controls"><div class="section-heading"><span>ASSEMBLY</span><output id="amount">0%</output></div>
 <label class="field">Section<select id="zone" aria-label="Section">${Object.entries(zones).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
 <div class="range-row"><button id="explode">Explode</button><input id="explosion" aria-label="Explode amount" type="range" min="0" max="100" value="0"></div>
 <div class="toggles"><label><input id="cutaway" type="checkbox"> Transparent shells</label><label><input id="wiring" type="checkbox"> Physical wiring</label></div>
 <label class="field" id="wire-filter" hidden>Wire class<select id="category" aria-label="Wire class"><option value="all">All electrical nets</option><option value="power">Power</option><option value="ground">Ground</option><option value="i2c">I2C</option><option value="uart">UART</option><option value="gpio">GPIO & interrupts</option><option value="driver">Actuator drivers</option><option value="ribbon">Camera ribbon</option></select></label>
 <p class="micro" id="route-note">Harness separates from the model during explosion.</p>
 </section>
 <section class="feature-section"><div class="section-heading"><span>FEATURES</span><button id="clear-feature" class="text-button">Clear</button></div><select id="feature" aria-label="Feature"><option value="">Choose a hardware data flow</option></select><div id="feature-detail" hidden></div><div class="flow-controls" hidden><button id="play-feature">Pause flow</button><label>Illustrated cane tilt<input id="tilt" aria-label="Cane tilt" type="range" min="-18" max="18" value="0"></label></div></section>
 <section class="component-section"><div class="section-heading"><span>COMPONENTS</span><span id="part-count">—</span></div><input type="search" id="search" placeholder="Find a component or terminal…" aria-label="Find a component"><div id="components"></div></section>
 <section id="detail" aria-live="polite"><span class="eyebrow">COMPONENT INSPECTION</span><h2>Select a component</h2><p>Click the model or select a part to inspect its purpose, source geometry and electrical connections.</p></section>
 <details class="limitations"><summary>Engineering status & unresolved items</summary><div id="limitations"></div><a href="${base}netlist.json" download>Download machine-readable netlist ↓</a><a href="${base}mechanical-validation.json" download>Download mechanical report ↓</a></details>
 </aside></main>
 <dialog id="circuit"><div class="dialog-heading"><div><span class="eyebrow">SHARED ELECTRICAL SOURCE</span><h2>System interconnect</h2></div><button id="close-circuit" aria-label="Close circuit diagram">Close ✕</button></div><p>Each row is one electrical net. Click a terminal to inspect its 3D component. Dashed connections are proposed; physical routing requires verified pad identities.</p><div class="diagram-tools"><label>Filter net <select id="diagram-net" aria-label="Diagram net"><option value="">All nets</option></select></label><button id="diagram-selected">Connected to selected component</button><button id="diagram-all">Show all</button></div><div id="diagram" tabindex="0" aria-label="Scrollable interactive circuit diagram"></div><div class="diagram-legend">BLE: wireless ankle link only. CSI and microSD rows represent connector contact groups, not individual conductors. This interconnect is not a fabrication schematic.</div></dialog>`;

const stage=$('#stage');
const initialDetail=$('#detail').innerHTML;
const scene=new THREE.Scene();scene.background=new THREE.Color('#15181d');
const camera=new THREE.PerspectiveCamera(34,1,.001,20);camera.position.set(1,.6,1.5);
let renderer;
try { renderer=new THREE.WebGLRenderer({antialias:true}); } catch { $('#loading').textContent='WebGL is unavailable. The circuit, component data and reports remain available.'; }
if(renderer){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;stage.append(renderer.domElement);
}
const controls=new OrbitControls(camera,renderer?.domElement ?? stage);controls.enableDamping=!reduced;controls.minDistance=.025;controls.maxDistance=4;controls.zoomToCursor=true;controls.addEventListener('start',()=>cameraGoal=null);
motionPreference.addEventListener('change', event => {
 reduced=event.matches;
 controls.enableDamping=!reduced;
});
scene.add(new THREE.HemisphereLight(0xe7eef6,0x616573,2.5));
for(const [pos,power] of [[[1,2,3],3], [[-2,1,-1],2]]) {const l=new THREE.DirectionalLight(0xffffff,power);l.position.set(...pos);scene.add(l);}
const grid=new THREE.GridHelper(1.7,34,0x3a424c,0x242c35);grid.position.y=-.008;scene.add(grid);
const caneRoot=new THREE.Group();scene.add(caneRoot);
const strapRoot=new THREE.Group();scene.add(strapRoot);strapRoot.visible=false;
const raycaster=new THREE.Raycaster();raycaster.params.Line.threshold=.002;const pointer=new THREE.Vector2();
let fovCamera=null,fovTof=null;

async function getJSON(file){const r=await fetch(base+file);if(!r.ok)throw Error(file+': '+r.status);return r.json();}
function catMatches(cat){return state.category==='all'||cat===state.category||(state.category==='i2c'&&cat.startsWith('i2c'))||(state.category==='gpio'&&['gpio','interrupt'].includes(cat));}
function inMode(id){return (manifest[id]?.zone==='strap')===(state.mode==='strap');}
function matches(id){return inMode(id)&&(state.zone==='all'||manifest[id]?.zone===state.zone);}
function meshesOf(root){const list=[];root.traverse(o=>{if(o.isMesh)list.push(o);});return list;}
function connectedNets(id){return data.nets.filter(n=>n.endpoints.some(e=>e.component===id));}
function selectPart(id,{frame=true}={}){
 if(!manifest?.[id])return;
 if((manifest[id].zone==='strap')!==(state.mode==='strap'))setMode(manifest[id].zone==='strap'?'strap':'cane');
 state.selected=id;state.net=null;
 if(state.zone!=='all'&&state.zone!==manifest[id].zone){state.zone='all';$('#zone').value='all';renderList();}
 renderDetail();renderHighlights();updateVisibility();if(frame)focusPart(id);
 for(const b of document.querySelectorAll('[data-part]'))b.setAttribute('aria-pressed',String(b.dataset.part===id));
 if(diagramOpen)renderDiagram();
}
function selectNet(id,routeId){
 const n=netById.get(id);if(!n)return;
 const mode=DZone(n)==='strap'?'strap':'cane';
 if(ready&&state.mode!==mode)setMode(mode);
 const route=routesById.get(routeId);
 const endpoints=route?[route.source,route.destination]:n.endpoints;
 state.net=id;state.selected=null;state.wiring=true;
 if(!catMatches(n.category)){state.category='all';$('#category').value='all';}$('#wiring').checked=true;$('#wire-filter').hidden=false;
 $('#detail').innerHTML=`<span class="eyebrow">${esc(n.category)} / ${n.voltage??'SWITCHED OR CONTACT GROUP'}${n.voltage!==null?' V':''}</span><h2>${esc(n.id.replaceAll('_',' '))}</h2><p>${esc(n.notes||'Proposed interconnect. Verify physical terminals before routing.')}</p><div class="terminal-list">${endpoints.map(e=>`<button data-select-component="${e.component}">${esc(data.components[e.component].name)}<b>${esc(e.terminal)}</b></button>`).join('')}</div><p class="micro">${route?'Proposed physical branch · clearance unverified':`${routes.filter(r=>r.net===id&&r.pointsMm.length).length} routed branches · ${routes.filter(r=>r.net===id&&!r.pointsMm.length).length} awaiting verified terminal positions`}</p>`;
 $('#detail').querySelectorAll('[data-select-component]').forEach(b=>b.onclick=()=>selectPart(b.dataset.selectComponent));renderList();renderHighlights();updateVisibility();
}
function renderList(){
 const query=$('#search').value.toLowerCase();let items=Object.values(manifest).filter(p=>matches(p.id)&&!p.id.endsWith('harness')&&(p.name+' '+p.id+' '+Object.keys(data.components[p.id]?.pins??{}).join(' ')).toLowerCase().includes(query));
 $('#part-count').textContent=items.length;
 $('#components').innerHTML=items.map(p=>`<button data-part="${esc(p.id)}" aria-pressed="${p.id===state.selected}"><span>${esc(p.name)}</span><small>${esc(data.components[p.id]?.asset?'SOURCE CAD':zones[p.zone]??p.zone)}</small></button>`).join('');
 $('#components').querySelectorAll('button').forEach(b=>b.onclick=()=>selectPart(b.dataset.part));
}
function renderDetail(){
 const id=state.selected,m=manifest[id],c=data.components[id];if(!m)return;
 const nets=c?connectedNets(id):[];
 $('#detail').innerHTML=`<span class="eyebrow">${esc(zones[m.zone]??m.zone)} / ${esc(id)}</span><h2>${esc(m.name)}</h2><p>${esc(c?.purpose??'Preserved cane structure or proposed serviceable mechanical assembly.')}</p>
 ${c?`<dl><dt>Interfaces</dt><dd>${esc(c.interfaces?.join(' · '))}</dd><dt>Source</dt><dd>${esc(c.source)}</dd><dt>Envelope</dt><dd>${c.dimensionsMm.map(v=>v.toFixed(1)).join(' × ')} mm</dd><dt>Assembled position</dt><dd>${c.positionMm.map(v=>v.toFixed(1)).join(', ')} mm</dd><dt>Identity / qualification</dt><dd>${esc(c.identity??'Proposed custom component')}</dd><dt>Terminals</dt><dd>${esc(c.terminalStatus)}</dd></dl>`:`<p class="micro">${esc(m.source)}</p>`}
 <button id="focus-part">Focus component</button>${nets.length?`<h3>Electrical connections</h3><div class="net-list">${nets.map(n=>`<button data-net="${esc(n.id)}"><i style="background:${data.colors[n.category]}"></i>${esc(n.id)}<small>${esc(n.endpoints.filter(e=>e.component===id).map(e=>e.terminal).join(', '))}</small></button>`).join('')}</div>`:''}
 ${c?`<h3>Used by</h3><p class="micro">${data.features.filter(f=>f.components.includes(id)).map(f=>esc(f.name)).join(' · ')||'Power conditioning / supporting circuit'}</p>`:''}`;
 $('#focus-part').onclick=()=>focusPart(id);$('#detail').querySelectorAll('[data-net]').forEach(b=>b.onclick=()=>selectNet(b.dataset.net));
}
function renderHighlights(step=null){
 const highlight=new Set();
 if(state.selected)highlight.add(state.selected);
 if(state.net){netById.get(state.net)?.endpoints.forEach(e=>highlight.add(e.component));}
 else if(state.feature){const f=data.features.find(f=>f.id===state.feature);f?.components.forEach(id=>highlight.add(id));}

 for(const {material,id,emissive} of materials){
  const active=highlight.has(id);material.emissive?.copy(emissive);
  if(active&&material.emissive)material.emissive.set(state.selected===id?'#3f8468':step===id?'#65876f':'#254438');
 }
 for(const {mesh,net} of wireMeshes){mesh.material.color.set(data.colors[netById.get(net)?.category]??'#aaa');if(state.net&&state.net===net)mesh.material.emissive?.set('#486050');else mesh.material.emissive?.set(0);}
 $('#part-label').hidden=!state.selected;
 if(state.selected)$('#part-label').textContent=manifest[state.selected].name;
}
function updateVisibility(){
 for(const [id,part] of parts){
  part.visible=matches(id)||(id==='harness'&&state.mode==='cane');
  if(id.endsWith('harness'))part.visible=inMode(id)&&state.wiring&&state.amount<.005;
  for(const mesh of meshesOf(part)){
   if(!manifest[id]?.shell)continue;
   const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   for(const mat of mats){mat.transparent=state.cutaway;mat.opacity=state.cutaway?.12:1;mat.depthWrite=!state.cutaway;}
  }
 }
 for(const {mesh,net} of wireMeshes){
  const n=netById.get(net);const zone=DZone(n);
  mesh.visible=state.wiring&&state.amount<.005&&catMatches(n.category)&&(!state.net||net===state.net)&&((zone==='strap')===(state.mode==='strap'));
 }
 // Hide all route geometry while exploded. Wire endpoints are never stretched.
 for(const id of ['harness','foot_harness'])if(parts.has(id))parts.get(id).visible=inMode(id)&&state.wiring&&state.amount<.005;
 $('#route-note').textContent=state.amount>.005?'Harness hidden: connectors require disconnection during explosion.':state.wiring?'Only mapped proposed routes shown. Imported board terminals remain unverified; inspect the circuit for all logical connections.':'Harness separates from the model during explosion.';
 grid.visible=state.mode==='cane';
 for(const guide of [fovCamera,fovTof])if(guide)guide.visible=state.feature===6&&state.mode==='cane';
}
function DZone(n){return data.components[n.endpoints[0].component].zone;}
function setMode(mode){
 state.mode=mode;state.zone='all';state.selected=null;state.net=null;$('#detail').innerHTML=initialDetail;state.tilt=0;$('#tilt').value=0;caneRoot.rotation.set(0,0,0);$('#zone').value='all';
 caneRoot.visible=mode==='cane';strapRoot.visible=mode==='strap';
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('#view-title').textContent=mode==='cane'?'EKAN cane assembly':'Wireless ankle strap';$('#view-subtitle').textContent=mode==='cane'?'ESP32-S3 controller · Raspberry Pi 5 vision module':'Independent motion sensing over Bluetooth Low Energy';
 for(const option of $('#zone').options)option.hidden=mode==='strap'?!['all','strap'].includes(option.value):option.value==='strap';
 renderList();renderHighlights();updateVisibility();frameAssembly();
}
function fitBox(box,direction=[.65,.25,1]){
 if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
 const dist=Math.max(size.y,size.x/camera.aspect,size.z)*.5/Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*1.45;
 cameraGoal={target:center,position:center.clone().addScaledVector(new THREE.Vector3(...direction).normalize(),Math.max(dist,.06))};
 if(reduced){camera.position.copy(cameraGoal.position);controls.target.copy(center);controls.update();cameraGoal=null;}
}
function selectionBox(ids){const box=new THREE.Box3();for(const id of ids){const p=parts.get(id);if(p&&p.visible)box.expandByObject(p);}return box;}
function frameAssembly(direction){fitBox(selectionBox([...parts.keys()].filter(id=>matches(id)&&!id.endsWith('harness'))),direction);}
function focusPart(id){const p=parts.get(id);if(p)fitBox(new THREE.Box3().setFromObject(p),[.45,.28,1]);}
function setFeature(value){
 if(!data)return;
 state.feature=value?Number(value):null;state.selected=null;state.net=null;state.running=true;$('#play-feature').textContent='Pause flow';$('#feature').value=value??'';
 const f=data.features.find(f=>f.id===state.feature);$('#feature-detail').hidden=!f;$('.flow-controls').hidden=!f;
 if(f){$('#feature-detail').innerHTML=`<h3>${esc(f.name)}</h3><p>${esc(f.description)}</p><ol class="feature-flow">${f.components.map(id=>`<li><button data-flow-part="${id}">${esc(data.components[id].name)}</button></li>`).join('')}</ol><small>Illustrative data flow · no live inference</small>`;$('#feature-detail').querySelectorAll('button').forEach(b=>b.onclick=()=>selectPart(b.dataset.flowPart));if(state.mode==='strap')setMode('cane');state.cutaway=true;$('#cutaway').checked=true;}
 renderHighlights();updateVisibility();
}
function renderDiagram(filter=$('#diagram-net').value,connected=false){
 let nets=data.nets.filter(n=>(!filter||n.id===filter)&&(!connected||n.endpoints.some(e=>e.component===state.selected))&&catMatches(n.category));
 let y=45;const rows=[];const maxCols=4,width=1280;
 for(const n of nets){
  const height=Math.max(1,Math.ceil(n.endpoints.length/maxCols))*57+32;const color=n.category==='ground'?'#a8b3bb':data.colors[n.category];
  rows.push(`<g data-diagram-net="${esc(n.id)}"><rect x="8" y="${y-19}" width="1256" height="${height}" rx="6" fill="${state.net===n.id?'#26392f':'#1b232c'}"/><text x="24" y="${y+2}" fill="${color}" font-size="12">${esc(n.id)}</text><text x="24" y="${y+19}" fill="#96a5b2" font-size="10">${esc(n.category)}${n.voltage!==null?' · '+n.voltage+'V':''}</text><path d="M 213 ${y+2} V ${y+height-44}" stroke="${color}" stroke-width="2"/>`);
  n.endpoints.forEach((e,i)=>{const x=240+(i%maxCols)*251,cy=y+Math.floor(i/maxCols)*57;
   rows.push(`<path d="M 213 ${cy+2} H ${x}" class="circuit-edge ${state.feature&&state.running?'flowing':''}" stroke="${color}" stroke-opacity=".5" stroke-dasharray="4 3" fill="none"/><g class="diagram-terminal" role="button" tabindex="0" aria-label="${esc(data.components[e.component].name+' '+e.terminal)}" data-diagram-part="${e.component}"><rect x="${x}" y="${cy-11}" width="232" height="41" rx="4" fill="${state.selected===e.component?'#294638':'#283440'}" stroke="${color}" stroke-opacity=".45"/><text x="${x+10}" y="${cy+4}" fill="#eef3f5" font-size="11">${esc(data.components[e.component].name.slice(0,34))}</text><text x="${x+10}" y="${cy+20}" fill="${color}" font-size="10">${esc(e.terminal)}</text></g>`);
  });rows.push('</g>');y+=height+12;
 }
 rows.push(`<g><text x="25" y="${y+10}" fill="#9fdbc1" font-size="13">ESP32-C3 ankle ┄┄ BLE wireless ┄┄ ESP32-S3 cane</text><text x="25" y="${y+31}" fill="#96a5b2" font-size="11">Independent power and ground. No physical conductor crosses between assemblies.</text></g>`);
 $('#diagram').innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${y+60}" width="${width}" height="${y+60}" aria-label="Netlist circuit connections">${rows.join('')}</svg>`;
 $('#diagram').querySelectorAll('[data-diagram-part]').forEach(g=>{const pick=()=>{$('#circuit').close();diagramOpen=false;selectPart(g.dataset.diagramPart);};g.onclick=pick;g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();pick();}};});
 $('#diagram').querySelectorAll('[data-diagram-net]').forEach(g=>g.onclick=e=>{if(!e.target.closest('[data-diagram-part]')){selectNet(g.dataset.diagramNet);renderDiagram(filter);}});
}
function buildSensingFrustum(id,halfWidth,halfHeight,length,color){
 const part=parts.get(id);if(!part)return null;
 const bounds=manifest[id].boundsMeters;const origin=new THREE.Vector3(...bounds[0].map((v,i)=>(v+bounds[1][i])/2));origin.z=bounds[1][2]+.002;
 const points=[[-halfWidth,-halfHeight,length],[halfWidth,-halfHeight,length],[halfWidth,halfHeight,length],[-halfWidth,halfHeight,length]];const vertices=[];
 points.forEach((p,i)=>{vertices.push(0,0,0,...p,...p,...points[(i+1)%4]);});
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color,transparent:true,opacity:.35}));lines.position.copy(origin).sub(part.position);part.add(lines);return lines;
}

async function init(){
 try{
  [data,manifest,routes,validation]=await Promise.all(['netlist.json','assembly.json','routing.json','mechanical-validation.json'].map(getJSON));
  for(const n of data.nets)netById.set(n.id,n);
  for(const route of routes)routesById.set(route.id,route);
  $('#feature').insertAdjacentHTML('beforeend',data.features.map(f=>`<option value="${f.id}">${f.id}. ${esc(f.name)}</option>`).join(''));
  $('#diagram-net').insertAdjacentHTML('beforeend',data.nets.map(n=>`<option value="${n.id}">${esc(n.id)}</option>`).join(''));
  $('#limitations').innerHTML=`<p>Engineering proposal. No clinical validation or certification.</p><ul>${data.releaseBlockers.map(s=>`<li>${esc(s)}</li>`).join('')}</ul><p>${routes.filter(r=>r.pointsMm.length).length} proposed routed branches / ${routes.length} total. ${validation.collisions.length} conservative collision candidates remain for review.</p>`;
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base+'EKAN-engineering.glb',event=>{if(event.total)$('#loading').textContent='Loading detailed CAD · '+Math.round(event.loaded/event.total*100)+'%';});model=gltf.scene;scene.add(model);
  // Select assembly roots by stable exported metadata, never by mesh name guesses.
  model.traverse(o=>{const id=o.userData.componentId;if(manifest[id]&&o.userData.assembledPosition)parts.set(id,o);});
  for(const [id,root] of parts){
   (manifest[id].zone==='strap'?strapRoot:caneRoot).attach(root);
   root.position.fromArray(manifest[id].assembledPosition);root.userData.basePosition=root.position.clone();
   root.userData.explosionVector=new THREE.Vector3(...manifest[id].explodeOffset);
   const box=manifest[id].boundsMeters;
   if(box){const center=new THREE.Vector3(...box[0].map((v,i)=>(v+box[1][i])/2));root.userData.centerOffset=center.sub(root.position);}
   // Exported top-level transforms use the same Y-up datum as the manifest.
   for(const mesh of meshesOf(root)){
    const ms=Array.isArray(mesh.material)?mesh.material:[mesh.material];const clones=ms.map(mat=>mat.clone());mesh.material=Array.isArray(mesh.material)?clones:clones[0];
    for(const mat of clones)materials.push({material:mat,id,emissive:mat.emissive?.clone()??new THREE.Color(0)});
    if(mesh.userData.netId)wireMeshes.push({mesh,net:mesh.userData.netId});
   }
  }
  if(parts.size!==Object.keys(manifest).length)throw Error(`Assembly metadata mismatch: ${parts.size} of ${Object.keys(manifest).length}`);
  fovCamera=buildSensingFrustum('camera',.19,.12,.22,'#a7d6c0');fovTof=buildSensingFrustum('tof',.07,.07,.16,'#7499bb');
  ready=true;$('#loading').hidden=Boolean(renderer);
 if(!renderer)$('#loading').textContent='WebGL is unavailable. Circuit and component data remain available.';
 setMode('cane');
  window.__EKAN__={get state(){return {...state};},data,manifest,routes,parts,scene,camera,renderer,validation,selectPart,selectNet,setFeature,frameAssembly};
 }catch(error){console.error(error);$('#loading').hidden=false;$('#loading').classList.add('load-error');$('#loading').textContent='Could not open engineering assembly: '+error.message;}
}
$('#zone').onchange=e=>{if(!ready)return;state.zone=e.target.value;renderList();updateVisibility();frameAssembly();};
$('#search').oninput=()=>ready&&renderList();
$('#explosion').oninput=e=>{state.explode=Number(e.target.value)/100;$('#amount').value=e.target.value+'%';$('#explode').textContent=state.explode?'Assemble':'Explode';};
$('#explosion').onchange=()=>{setTimeout(()=>frameAssembly(),reduced?0:450);};
$('#explode').onclick=()=>{state.explode=state.explode?0:1;$('#explosion').value=state.explode*100;$('#amount').value=state.explode*100+'%';$('#explode').textContent=state.explode?'Assemble':'Explode';setTimeout(()=>frameAssembly(),reduced?30:700);};
$('#cutaway').onchange=e=>{state.cutaway=e.target.checked;updateVisibility();};
$('#wiring').onchange=e=>{state.wiring=e.target.checked;$('#wire-filter').hidden=!state.wiring;updateVisibility();};
$('#category').onchange=e=>{state.category=e.target.value;updateVisibility();if(diagramOpen)renderDiagram();};
$('#feature').onchange=e=>setFeature(e.target.value);$('#clear-feature').onclick=()=>setFeature(null);
$('#play-feature').onclick=()=>{state.running=!state.running;$('#play-feature').textContent=state.running?'Pause flow':'Play flow';if(diagramOpen)renderDiagram();};
$('#tilt').oninput=e=>{state.tilt=Number(e.target.value);caneRoot.rotation.x=THREE.MathUtils.degToRad(state.tilt);};
$('#reset').onclick=()=>{if(!ready)return;$('#detail').innerHTML=initialDetail;state.explode=0;state.cutaway=false;state.wiring=false;state.category='all';state.tilt=0;state.zone='all';state.selected=null;state.net=null;setFeature(null);caneRoot.rotation.set(0,0,0);$('#tilt').value=0;$('#zone').value='all';$('#explosion').value=0;$('#amount').value='0%';$('#explode').textContent='Explode';$('#cutaway').checked=false;$('#wiring').checked=false;$('#category').value='all';$('#wire-filter').hidden=true;renderList();updateVisibility();frameAssembly();};
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>ready&&setMode(b.dataset.mode);
for(const b of document.querySelectorAll('[data-camera]'))b.onclick=()=>frameAssembly({front:[0,0,1],side:[1,0,0.01],top:[0,1,.001],iso:[.65,.25,1]}[b.dataset.camera]);
$('#open-circuit').onclick=()=>{if(!data)return;diagramOpen=true;$('#circuit').showModal();renderDiagram();};$('#close-circuit').onclick=()=>{$('#circuit').close();diagramOpen=false;};$('#circuit').addEventListener('close',()=>diagramOpen=false);
$('#diagram-net').onchange=()=>renderDiagram();$('#diagram-selected').onclick=()=>renderDiagram('',Boolean(state.selected));$('#diagram-all').onclick=()=>{$('#diagram-net').value='';renderDiagram('');};
let down;
renderer?.domElement.addEventListener('pointerdown',e=>{if(e.button===0)down=[e.clientX,e.clientY];});
renderer?.domElement.addEventListener('pointerup',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6){down=null;return;}down=null;if(!ready)return;
 const box=stage.getBoundingClientRect();pointer.set((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1);raycaster.setFromCamera(pointer,camera);
 const roots=[...parts.entries()].filter(([id,o])=>o.visible&&(!id.endsWith('harness')||state.wiring)).flatMap(([,o])=>meshesOf(o).filter(m=>m.visible));
 for(const hit of raycaster.intersectObjects(roots,false)){
  if(hit.object.userData.netId){selectNet(hit.object.userData.netId,hit.object.userData.routeId);break;}
  let o=hit.object,id;while(o){if(o.userData.componentId&&manifest[o.userData.componentId]){id=o.userData.componentId;break;}o=o.parent;}
  if(id&&!id.endsWith('harness')){selectPart(id,{frame:false});break;}
 }
});
renderer?.domElement.addEventListener('pointercancel',()=>down=null);
new ResizeObserver(()=>{const {width,height}=stage.getBoundingClientRect();camera.aspect=width/Math.max(height,1);camera.updateProjectionMatrix();renderer?.setSize(width,height);}).observe(stage);
let last=0,lastStep=-1;
function animate(time){
 requestAnimationFrame(animate);const dt=Math.min((time-last)/1000,.05);last=time;
 if(ready){
  const before=state.amount;state.amount=reduced?state.explode:THREE.MathUtils.damp(state.amount,state.explode,7,dt);if(Math.abs(state.amount-state.explode)<.0001)state.amount=state.explode;
  for(const [id,p] of parts){const m=manifest[id];const t=(state.zone==='all'||m.zone===state.zone)?state.amount:0;p.position.copy(p.userData.basePosition).addScaledVector(p.userData.explosionVector,t*t*(3-2*t));}
  if(before!==state.amount)updateVisibility();
  if(cameraGoal){camera.position.lerp(cameraGoal.position,1-Math.exp(-7*dt));controls.target.lerp(cameraGoal.target,1-Math.exp(-7*dt));if(camera.position.distanceTo(cameraGoal.position)<.0001)cameraGoal=null;}
  if(state.selected){const p=parts.get(state.selected);if(p){const worldPoint=p.parent.localToWorld(p.position.clone().add(p.userData.centerOffset??new THREE.Vector3()));const v=worldPoint.project(camera);const r=stage.getBoundingClientRect();const l=$('#part-label');l.style.left=Math.min(r.width-160,Math.max(18,(v.x+1)*r.width/2+15))+'px';l.style.top=Math.min(r.height-120,Math.max(140,(-v.y+1)*r.height/2))+'px';l.hidden=!p.visible;}}
  if(state.feature&&state.running&&!reduced){const f=data.features.find(f=>f.id===state.feature);const step=Math.floor(time/1100)%f.components.length;if(step!==lastStep){lastStep=step;renderHighlights(f.components[step]);document.querySelectorAll('.feature-flow li').forEach((el,i)=>el.classList.toggle('active',i===step));}}
 }
 controls.update();renderer?.render(scene,camera);
}
requestAnimationFrame(animate);init();
