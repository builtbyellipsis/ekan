const {chromium}=require('node:module').createRequire(require('node:path').resolve(__dirname, '../../apps/engineering-viewer/package.json'))('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const [base='http://127.0.0.1:5177',out='.artifacts/website']=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=document-user-activation-required']});
 const results=[];
 try{
 for(const width of [1440,390]){
 const stage={width,errors:[],requests:[],checks:[]};results.push(stage);
 const context=await browser.newContext({viewport:{width,height:width===1440?960:844},reducedMotion:'reduce'});
 const page=await context.newPage();
 page.on('pageerror',e=>stage.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')stage.errors.push(m.text())});
 page.on('response',r=>stage.requests.push({url:r.url(),status:r.status()}));page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED') stage.errors.push(r.url()+' '+r.failure()?.errorText)});
 try{
 const ready=()=>page.waitForFunction(()=>document.querySelector('.cane-canvas')?.dataset.ready==='true',null,{timeout:90000});
 const shot=async key=>{await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);await page.screenshot({path:path.join(out,width+'-'+key+'.png')});};
 assert.equal((await page.goto(base+'/')).status(),200);await ready();await shot('home');stage.checks.push('home/WebGL/fonts');
 assert.equal((await page.goto(base+'/?parity=inside#inside-ekan')).status(),200);await ready();
 await page.getByRole('slider',{name:'Explode assembly'}).fill('1');
 await page.waitForFunction(()=>document.querySelector('.cane-canvas')?.dataset.explode==='1.00');await shot('exploded');
 await page.getByRole('switch',{name:'See inside'}).click();
 await page.getByRole('switch',{name:'Show prices'}).click();await page.locator('#component').selectOption('pi');
 assert.match(await page.locator('.price-detail').innerText(),/13,459/);
 await page.getByRole('button',{name:'Ankle strap'}).click();await page.waitForFunction(()=>document.querySelector('.cane-canvas')?.dataset.mode==='strap');
 await page.getByRole('button',{name:'Switch to light mode'}).click();await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');stage.checks.push('explosion/cutaway/pricing/ankle/theme');
 await page.goto(base+'/#team');await page.waitForFunction(()=>{const a=[...document.querySelectorAll('.team-card img')];return a.length===4&&a.every(i=>i.complete&&i.naturalWidth);});await shot('team');
 const nav=()=>page.getByRole('navigation',{name:width===1440?'Main navigation':'Mobile navigation',exact:true});
 async function tab(label){if(width!==1440)await page.getByRole('button',{name:'Menu',exact:true}).click();await nav().getByRole('link',{name:label,exact:true}).click();}
 await tab('Features');await ready();assert.equal(await page.locator('.feature-row').count(),6);
 await page.locator('.feature-row').last().click();await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));assert.equal(new URL(page.url()).hash,'#features');
 await tab('Roadmap');assert.equal(await page.locator('.road-stop').count(),5);await page.goBack();assert.equal(new URL(page.url()).hash,'#features');await ready();stage.checks.push('team/navigation/scroll/history');
 const direct=await page.goto(base+'/problem',{waitUntil:'domcontentloaded'});assert.equal(direct.status(),200);
 await page.waitForFunction(()=>{const v=document.querySelector('video');return v?.currentTime>.2&&!v.paused},{},{timeout:90000});
 const viewport=await page.locator('.film-screen').evaluate(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
 assert.deepEqual(viewport,[0,0,width,width===1440?960:844]);assert.equal(await page.locator('video').getAttribute('controls'),null);
 await page.locator('video').evaluate(v=>new Promise(resolve=>{v.pause();v.addEventListener('seeked',resolve,{once:true});v.currentTime=4;}));await shot('film');
 const video=page.locator('video');
 await page.waitForLoadState('networkidle');await context.setOffline(true);
 const start=await video.evaluate(async v=>{assertBlob(v);v.muted=true;await v.play();return v.currentTime;function assertBlob(element){if(!element.currentSrc.startsWith('blob:'))throw new Error('Film must play from a downloaded blob');}});
 await page.waitForFunction(before=>document.querySelector('video')?.currentTime>before+.1,start,{timeout:20000});
 await page.locator('video').evaluate(v=>v.currentTime=v.duration-.15);await page.waitForSelector('.film-screen',{state:'detached'});
 await context.setOffline(false);await shot('problem');await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('.film-screen');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));stage.checks.push('direct problem/refresh/autoplay/offline playback/end/mobile fit');
 }catch(e){stage.assertion=e.message;}finally{await context.close();}
 }
 }finally{await browser.close();await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2));}
 console.log(results.map(({width,assertion,checks,errors})=>({width,assertion,checks,errors})));
 if(results.some(r=>r.assertion||r.errors.length||r.requests.some(q=>q.status>=400)))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
