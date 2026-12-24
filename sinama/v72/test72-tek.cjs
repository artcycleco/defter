// test-72.sh: gruplamasiz defter sayfasi. node test72-tek.cjs <playwright-core klasoru> <chrome> <sayfa.html>
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:C});const c=await b.newContext({viewport:{width:390,height:844}});
for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,'..','v70',f)});const p=await c.newPage();const h=[];p.on('pageerror',e=>h.push(e.message));
await p.goto('file://'+H);await p.waitForTimeout(1200);const sira=()=>p.$$eval('#open > .card',a=>a.map(e=>e.dataset.id).join(' '));const r={};
r.ilk=await sira();
await p.click('[data-oneri-serit]');await p.waitForTimeout(200);r.serit=await p.$$eval('#oneriListe li',a=>a.map(e=>e.textContent).join(' '));await p.click('#oneriOrtu [data-yaprak-kapat]');await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('.card[data-id="K7"] [data-later]').click());await p.waitForTimeout(400);
r.sonra=await sira();r.kumeK7=await p.$eval('.card[data-id="K7"]',e=>e.classList.contains('kume'));r.hata=h;console.log(JSON.stringify(r));await b.close()})();
