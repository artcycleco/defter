// test-grup.sh'in sayfa kismi: node test-grup-sayfa.cjs <playwright-core klasoru> <chrome> <sayfa.html>
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');
(async()=>{const b=await chromium.launch({executablePath:C});const p=await b.newPage({viewport:{width:1100,height:900}});const h=[];p.on('pageerror',e=>h.push(e.message));
await p.goto('file://'+H);await p.waitForTimeout(1200);
const sira=()=>p.$$eval('#open > .grup-ayirici, #open > .card',a=>a.map(e=>e.dataset.grup?'#'+e.dataset.grup:e.dataset.id).join(' '));
const r={ilk:await sira(),say:await p.$eval('[data-grup="_gorev"] .grup-say',e=>e.textContent),svg:await p.$$eval('.grup-ayirici svg',a=>a.length),ozet:await p.$$eval('#open > .grup-ozet li',a=>a.map(e=>e.textContent).join('|'))};
await p.click('[data-grup="_gorev"]');await p.waitForTimeout(300);r.gorevAcik=await sira();
await p.click('[data-grup="donanim"]');await p.waitForTimeout(300);await p.reload();await p.waitForTimeout(1000);r.yenile=await sira();
await p.click('[data-grup="donanim"]');await p.waitForTimeout(300);r.once=await p.$eval('.card[data-id="K1"] .once-oku',e=>e.textContent).catch(()=>'');r.kume=await p.$eval('.card[data-id="K1"]',e=>e.classList.contains('kume'));
r.emoji=/[\u{1F300}-\u{1FAFF}]/u.test((await p.$$eval('.grup-ayirici, .once-oku',a=>a.map(e=>e.textContent).join(' '))));r.hata=h;console.log(JSON.stringify(r));await b.close()})();
