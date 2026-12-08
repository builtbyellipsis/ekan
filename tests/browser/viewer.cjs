const {chromium}=require('node:module').createRequire(require('node:path').resolve(__dirname, '../../apps/engineering-viewer/package.json'))('@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const artifacts=process.env.EKAN_ARTIFACTS || path.resolve(__dirname,'../../.artifacts/viewer');
(async()=>{
 await fs.mkdir(artifacts,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});const errors=[];const failures=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)failures.push(r.url()+' '+r.status());});
 try{
  await page.goto(process.env.EKAN_TEST_URL||'http://127.0.0.1:5174/');
  await page.waitForFunction(()=>window.__EKAN__||document.querySelector('.load-error'),{},{timeout:120000});
  assert(await page.evaluate(()=>Boolean(window.__EKAN__)),await page.locator('#loading').textContent());
  const counts=await page.evaluate(()=>({parts:__EKAN__.parts.size,manifest:Object.keys(__EKAN__.manifest).length,components:Object.keys(__EKAN__.data.components).length}));assert.equal(counts.parts,counts.manifest);
  // Metadata and real assembled transforms agree exactly at rest.
  await page.waitForTimeout(100);
  assert(await page.evaluate(()=>[...__EKAN__.parts].every(([id,p])=>p.position.distanceTo(new p.position.constructor(...__EKAN__.manifest[id].assembledPosition))<1e-6)));
  await page.getByRole('button',{name:'Explode',exact:true}).click();await page.waitForFunction(()=>__EKAN__.state.amount===1);assert.equal(await page.locator('#amount').textContent(),'100%');
  assert(await page.evaluate(()=>[...__EKAN__.parts].filter(([id])=>__EKAN__.manifest[id].zone!=='strap').every(([id,p])=>{const m=__EKAN__.manifest[id];return p.position.distanceTo(new p.position.constructor(...m.assembledPosition).add(new p.position.constructor(...m.explodeOffset)))<1e-6;})));
  await page.getByRole('combobox',{name:'Section',exact:true}).selectOption('ai');
  await page.locator('[data-part="pi"]').click();assert.match(await page.locator('#detail').textContent(),/Raspberry Pi 5/);assert.match(await page.locator('#detail').textContent(),/UART/);
  await page.locator('#detail [data-net="PI_TX_TO_S3_RX"]').click();assert.match(await page.locator('#detail').textContent(),/GPIO14_TX/);assert.match(await page.locator('#detail').textContent(),/GPIO17/);
  await page.getByRole('button',{name:'Circuit & netlist ↗'}).click();
  assert.equal(await page.locator('[data-diagram-net]').count(),await page.evaluate(()=>__EKAN__.data.nets.length));
  await page.getByRole('combobox',{name:'Diagram net'}).selectOption('PI_TX_TO_S3_RX');assert.equal(await page.locator('[data-diagram-part]').count(),2);
  await page.locator('[data-diagram-part="s3"]').click();assert(await page.locator('#circuit').evaluate(d=>!d.open));assert.match(await page.locator('#detail').textContent(),/ESP32-S3/);
  await page.getByRole('button',{name:'Ankle strap · BLE',exact:true}).click();assert.equal(await page.evaluate(()=>__EKAN__.state.mode),'strap');
  assert(await page.locator('[data-part="c3"]').isVisible());assert(!(await page.locator('[data-part="s3"]').count()));
  await page.locator('[data-part="c3"]').click();assert.match(await page.locator('#detail').textContent(),/No wired link/);
  await page.getByRole('button',{name:'Reset view',exact:true}).click();
  await page.getByRole('checkbox',{name:'Physical wiring',exact:true}).check();
  await page.waitForTimeout(150);
  assert(await page.evaluate(()=>__EKAN__.parts.get('foot_harness').visible));
  await page.getByRole('button',{name:'Explode',exact:true}).click();await page.waitForFunction(()=>!__EKAN__.parts.get('foot_harness').visible);
  await page.screenshot({path:path.join(artifacts,'strap-view.png')});
  await page.getByRole('button',{name:'Cane assembly',exact:true}).click();await page.getByRole('button',{name:'Reset view',exact:true}).click();
  for(let i=1;i<=6;i++){
   await page.getByRole('combobox',{name:'Feature',exact:true}).selectOption(String(i));assert.equal(await page.evaluate(()=>__EKAN__.state.feature),i);assert(await page.locator('#feature-detail').isVisible());
  }
  assert.match(await page.locator('#feature-detail').textContent(),/not validated safe navigation/);
  await page.locator('#tilt').fill('15');await page.locator('#tilt').dispatchEvent('input');assert.equal(await page.evaluate(()=>__EKAN__.state.tilt),15);
  await page.getByRole('button',{name:'Reset view',exact:true}).click();
  await page.getByRole('checkbox',{name:'Transparent shells',exact:true}).check();
  await page.getByRole('combobox',{name:'Section',exact:true}).selectOption('ai');await page.locator('[data-part="pi"]').click();
  await page.waitForTimeout(200);await page.screenshot({path:path.join(artifacts,'ai-inspection.png')});
  await page.getByRole('button',{name:'Reset view',exact:true}).click();await page.screenshot({path:path.join(artifacts,'cane-assembly.png')});
  // Real animation path and continuous slider, including reassembly and harness hiding.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#explosion').fill('50');await page.locator('#explosion').dispatchEvent('input');await page.waitForFunction(()=>__EKAN__.state.amount>0&&__EKAN__.state.amount<.5);
  assert.equal(await page.evaluate(()=>__EKAN__.state.explode),.5);
  await page.getByRole('button',{name:'Front',exact:true}).click();
  await page.getByRole('button',{name:'Side',exact:true}).click();
  await page.getByRole('button',{name:'Top',exact:true}).click();
  await page.getByRole('button',{name:'Isometric',exact:true}).click();
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(artifacts,'mobile-view.png'),fullPage:true});
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert(!overflow,'Mobile horizontal overflow');
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  const render=await page.evaluate(()=>({calls:__EKAN__.renderer.info.render.calls,triangles:__EKAN__.renderer.info.render.triangles}));
  const result={status:'pass',counts,render,consoleErrors:errors,failedRequests:failures,checks:['GLB and metadata loading','Assembled and fully exploded transforms','Component and net inspection','Circuit terminal → 3D selection','Independent strap mode','Harness hidden during explosion','All six feature explanations','Tilt interaction','Preset and reset controls','Mobile layout without horizontal overflow'],limitations:['Headless Chromium with software WebGL; not a hardware GPU performance benchmark','No hardware pinout, clinical, thermal, collision-free routing or power-capacity certification']};
  await fs.writeFile(path.join(artifacts,'browser-validation.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
