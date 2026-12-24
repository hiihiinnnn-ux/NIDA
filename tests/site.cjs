const { chromium }=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
try{
for (const [width,height] of [[1440,900],[390,844],[320,640],[768,1024],[1280,720]]) {
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 p.on('pageerror',err=>{throw err});
 p.setDefaultTimeout(5000); await p.goto('http://127.0.0.1:8109');
 await p.evaluate(()=>document.fonts.ready);
 for(const lang of ['en','ar']){
  if(lang==='ar')await p.click('.lang');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.screenshot({path:'n'+width+lang+'.png'});
  await p.click('#pet');assert(await p.isVisible('#reply'));
  await p.click('.light');await p.click('.options button:nth-child(2)');assert(await p.isVisible('#clock'));
  await p.click('.options button:nth-child(3)');assert(await p.isVisible('#calc'));
  await p.click('.options button:nth-child(1)');await p.fill('#pad','hello');
  await p.click('summary');await p.click('a[href="#windows"]');assert(p.url().endsWith('#windows'));
  assert((await p.getAttribute("#download","href")).endsWith("/NidaSetup.exe"));assert(await p.isVisible("#download"));
  await p.click('footer a[href="#home"]');
 }
 console.log(width,'pass');await p.close();
}
}finally{await browser.close()}
})();
