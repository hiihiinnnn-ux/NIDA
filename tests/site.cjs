const { chromium }=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
try{
for (const [width,height] of [[1440,900],[390,844],[320,640],[768,1024],[1280,720]]) {
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 p.on('pageerror',err=>{throw err});
 p.setDefaultTimeout(5000); await p.goto('http://127.0.0.1:8109');
 assert.equal(await p.getAttribute('html','data-theme'),'gray');
 assert.equal(await p.getAttribute('#theme','aria-pressed'),'true');
 assert(await p.isVisible('#theme .sun'));
 await p.click('#theme');await p.reload();
 assert.equal(await p.getAttribute('html','data-theme'),'sky');
 assert.equal(await p.getAttribute('#theme','aria-pressed'),'false');
 assert(await p.isVisible('#theme .moon'));
 await p.evaluate(()=>document.fonts.ready);
 for(const lang of ['en','ar']){
  if(lang==='ar')await p.click('.lang');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await p.locator('a[href$="/NIDA"] .arrow use[href="#out"]').count(),2);
  assert.equal(await p.locator('body').textContent().then(t=>t.includes('↗')),false);
  assert.equal(await p.locator('.scene .result:visible').count(),3);
  assert.equal(await p.locator('.eyes i').first().evaluate(e=>getComputedStyle(e).animationName),'none');
  assert(await p.evaluate(()=>document.querySelector('.brand').getBoundingClientRect().width+document.querySelector('.controls').getBoundingClientRect().width<=document.querySelector('header').clientWidth+1));
  await p.screenshot({path:'n'+width+lang+'.png'});
  await p.click('#pet');assert(await p.isVisible('#reply'));
  await p.click('.light');await p.click('.options button:nth-child(2)');assert(await p.isVisible('#clock'));
  await p.click('#theme'); assert(await p.isVisible('#clock'));
  assert.equal(await p.getAttribute('#theme','aria-pressed'),'true');
  assert(await p.evaluate(()=>document.querySelector('.mini').getBoundingClientRect().top>=0));
  await p.click('.options button:nth-child(3)');assert(await p.isVisible('#calc'));
  await p.click('.options button:nth-child(1)');await p.fill('#pad','hello');
  await p.click('#theme');assert.equal(await p.inputValue('#pad'),'hello');
  assert.equal(await p.getAttribute('#theme','aria-pressed'),'false');
  await p.click('summary');await p.click('a[href="#windows"]');assert(p.url().endsWith('#windows'));
  assert((await p.getAttribute("#download","href")).endsWith("/NidaSetup.exe"));assert(await p.isVisible("#download"));
  await p.click('footer a[href="#home"]');
 }
 await p.click('#theme');await p.reload();
 assert.equal(await p.getAttribute('html','data-theme'),'gray');
 assert.equal(await p.getAttribute('html','lang'),'ar');
 await p.screenshot({path:'n'+width+'-gray.png'});
 console.log(width,'pass');await p.close();
}
const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
p.on('pageerror',err=>{throw err});
p.setDefaultTimeout(6000);
await p.goto('http://127.0.0.1:8109');
assert.equal(await p.locator('.eyes i').first().evaluate(e=>getComputedStyle(e).animationName),'blink');
await p.click('#motion');
assert.equal(await p.locator('.track ul').first().evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
await p.click('#motion');
for(const id of ['files','local','countdown']){
 await p.locator('#'+id).scrollIntoViewIfNeeded();
 await p.click('#'+id+' .replay');
 await p.waitForSelector('#'+id+'.typing');
 await p.waitForSelector('#'+id+' .result',{state:'visible'});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
await p.waitForFunction(()=>document.querySelector('.ring b').textContent==='00:09');
await p.click('.lang');
await p.emulateMedia({reducedMotion:'reduce'});
await p.waitForSelector('.scene.typing',{state:'detached'});
assert.equal(await p.textContent('#files .command span'),'نداء، افتحي الملفات');
console.log('Motion and reduced motion pass');
}finally{await browser.close()}
})();
