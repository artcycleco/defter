// test-76.sh sayfa kısmı. node test76-sayfa.cjs <playwright-core> <chrome> <http kökü>   (g.html günlük, film.html, plan.html)
const [T,C,K]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:C});const h=[],r={};
const ac=async(o,s)=>{const c=await b.newContext(o);for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,'..','v70',f)});
  await c.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{const m=document.createElement('meta');m.name='viewport';m.content='width=device-width, initial-scale=1';document.head.appendChild(m)}));
  const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>h.push(s+' '+e.message));p.istek=[];p.on('request',q=>{if(/kararlar-/.test(q.url()))p.istek.push(q.url())});await p.goto(K+'/'+s);await p.waitForTimeout(1000);return p};
const bek=(p,n=250)=>p.waitForTimeout(n),mas={viewport:{width:1280,height:800}},tel={viewport:{width:390,height:844},hasTouch:true,isMobile:true};
async function bitti(){const p=await ac(mas,'g.html');r.sayac=await p.$eval('#doneCount',e=>e.textContent);r.onceIstek=p.istek.length;
  await p.click('#tabDone');await bek(p,500);r.istek=p.istek.length;r.satir=await p.$$eval('.g-kayit',a=>a.length);r.aylar=await p.$$eval('.g-bas',a=>a.map(e=>e.textContent));
  r.ilk=await p.$eval('.g-kayit',e=>[e.dataset.gunluk,e.querySelector('.g-ad').textContent,e.querySelector('.g-cvp').textContent]);
  await p.click('[data-bitti-hepsi]');await bek(p);r.hepsi=await p.$$eval('.g-kayit',a=>a.length);
  await p.fill('#bittiAra','İZMİR');await bek(p);r.ara=await p.$$eval('.g-kayit',a=>a.map(e=>e.dataset.gunluk));await p.fill('#bittiAra','');await bek(p);
  r.konular=await p.$$eval('#bittiKonu .chip',a=>a.map(e=>e.textContent));await p.click('#bittiKonu .chip:nth-child(2)');await bek(p);r.konuSuz=await p.$$eval('.g-kayit',a=>a.length);await p.click('#bittiKonu .chip:nth-child(1)');await bek(p);
  // açık kayıt, yeniden çizimde açık kalır; canlı belgeyle yeni kapanan gelir
  await p.click('.g-kayit summary');await p.evaluate(()=>window.__dis('ajan/canli',{taban:JSON.parse(document.getElementById('defter').textContent).taban,surum:9,at:new Date().toISOString(),items:[],sil:[],kararlar:[{id:'Z9',t:'Canlıdan gelen',l:'Olur',at:'2027-01-02T10:00:00Z'}]}));await bek(p,500);
  r.canli=await p.evaluate(()=>[document.querySelector('.g-kayit').dataset.gunluk,document.querySelectorAll('.g-kayit[open]').length,document.getElementById('doneCount').textContent]);
  await p.click('.g-kayit[open] [data-yeniden-konus]');await bek(p,600);r.konus=await p.evaluate(()=>[document.getElementById('addTitle').value,!document.getElementById('panelOpen').hidden,document.activeElement.id]);
  // işlenmemiş cevap üstte satır; açılınca Geri aç
  await p.click('[data-done="A1"]').catch(()=>{});await bek(p,300);await p.click('#tabDone');await bek(p,300);r.yeni=await p.$eval('#done .card[data-id="A1"]',e=>[e.classList.contains('kisa'),e.querySelector('.g-cvp').textContent]);
  await p.click('[data-bitti-ac="A1"]');await bek(p);r.geriAc=await p.$$eval('#done .card[data-id="A1"] [data-reopen]',a=>a.length);await p.click('#done [data-reopen="A1"]');await bek(p,400);r.acildi=await p.evaluate(()=>!document.getElementById('panelOpen').hidden&&!!document.querySelector('#open [data-id="A1"]'));
  // seçili satır da sürüklenir
  await p.evaluate(()=>scrollTo(0,0));await p.click('.card.kisa[data-id="A3"] .kisa-bas');await bek(p);await p.hover('.satir-yer');const kt=s=>p.$eval(s,e=>{const q=e.getBoundingClientRect();return {l:q.left,t:q.top,w:q.width,h:q.height}});const d=await kt('.satir-yer .drag'),u=await kt('.card.kisa[data-id="A1"]');
  await p.mouse.move(d.l+d.w/2,d.t+d.h/2);await p.mouse.down();await p.mouse.move(u.l+80,u.t+24,{steps:6});await p.mouse.move(u.l+80,u.t+5,{steps:3});await p.mouse.up();await bek(p,400);r.surukle=await p.evaluate(()=>[...document.querySelectorAll('#open .card.kisa,#open .satir-yer')].map(e=>e.dataset.id||e.dataset.yer))}
async function inmez(){const p=await ac(tel,'g.html');let izin=false;await p.route('**/kararlar-*.json',q=>izin?q.continue():q.abort());await p.click('#tabDone');await bek(p,400);r.hataYazisi=await p.$$eval('[data-gunluk-yeniden]',a=>a.length);izin=true;await p.click('[data-gunluk-yeniden]');await bek(p,500);r.yenidenIndi=await p.$$eval('.g-kayit',a=>a.length);r.yatay=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)}
async function menu(){const p=await ac(tel,'g.html');await p.click('#menuBtn');await bek(p,600);r.menu=await p.$$eval('#menuOrtu nav>button',a=>a.filter(e=>e.checkVisibility()).map(e=>e.querySelector('span').textContent));
  r.gizli=await p.$eval('#toplu,[data-git="toplu"]',e=>e.checkVisibility());await p.click('.menu-diger summary');await bek(p);r.diger=await p.$$eval('.md-grup button',a=>a.filter(e=>e.checkVisibility()).length);
  await p.click('.menu-diger [data-git="toplu"]');await bek(p,500);r.toplu=await p.evaluate(()=>[document.body.classList.contains('toplu-kip'),!document.documentElement.classList.contains('menu-acik')]);
  await p.reload();await bek(p,900);await p.click('#menuBtn');await bek(p,500);await p.click('.menu-diger summary');await p.click('#ozetBtn');await bek(p,300);r.kisayol=await p.evaluate(()=>[!document.getElementById('ozetOrtu').hidden,!document.documentElement.classList.contains('menu-acik')])}
async function film(){const p=await ac(mas,'film.html');await p.click('[data-sekme="s-senaryo"]');await bek(p,400);const pano=()=>p.$$eval('.sn-pano [data-sahne]',a=>a.map(e=>e.dataset.sahne).join());
  r.film=await p.evaluate(()=>{const a=document.querySelector('.sn-sol').getBoundingClientRect(),b=document.querySelector('.sn-pano').getBoundingClientRect();return b.left>=a.right&&document.querySelectorAll('.sn-satir').length===4});r.filmIlk=await pano();
  await p.click('[data-sn-sec="S2"]');await bek(p);r.filmSec=await pano();await p.fill('.sn-pano [data-sahne-not="S2"]','ışık daha az');await p.evaluate(()=>{const d=document.querySelector('.sn-pano .sn-uretim');d.open=true});await p.fill('.sn-pano [data-ur="prompt"]','yarım prompt');
  await p.click('[data-sn-sec="S3"]');await bek(p,1200);r.notDb=await p.evaluate(()=>(window.__veri.get('defter/SN-S2')||{}).not);r.notNokta=await p.$$eval('.sn-satir[data-sahne="S2"] .plan-notlu',a=>a.length);
  await p.click('[data-sn-sec="S2"]');await bek(p);r.geri=await p.evaluate(()=>[document.querySelector('.sn-pano [data-sahne-not]').value,document.querySelector('.sn-pano [data-ur="prompt"]').value]);
  await p.click('.sn-pano [data-sn-tasi="S2"][data-yon="1"]');await bek(p,500);r.tasi=await p.$$eval('.sn-liste',a=>a.map(l=>[...l.children].map(e=>e.dataset.sahne).join()).join('|'));r.tasiSec=await pano();
  await p.click('.sn-dilim[data-sn-git="S4"]');await bek(p,400);r.git=await pano();r.filmDetay=[r.tasi,r.tasiSec,r.git];
  await p.evaluate(()=>dispatchEvent(new Event('beforeprint')));await bek(p);r.yazdir=await p.evaluate(()=>[document.querySelectorAll('.sn-iki').length,document.querySelectorAll('.sn-sahne').length]);await p.evaluate(()=>dispatchEvent(new Event('afterprint')));await bek(p);
  await p.setViewportSize({width:1000,height:800});await bek(p,600);r.dar=await p.$$eval('.sn-iki',a=>a.length)}
async function plan(){const p=await ac(mas,'plan.html');await p.click('[data-sekme="s-senaryo"]');await bek(p,400);const pano=()=>p.$$eval('.sn-pano [data-sahne]',a=>a.map(e=>e.dataset.sahne).join());r.planIlk=await pano();
  r.planGovde=await p.$eval('.sn-pano .plan-govde',e=>e.checkVisibility());await p.click('.sn-pano [data-plan-onay]');await bek(p,500);r.planOnay=await p.$eval('.sn-satir.secili .plan-durum',e=>e.textContent);
  await p.click('[data-plan-gorunum="izgara"]');await bek(p);r.izgara=await p.$$eval('.sn-iki',a=>a.length);await p.click('[data-plan-git="P3"]');await bek(p,500);r.izgaraGit=await pano();
  await p.reload();await bek(p,900);const s=await p.$('[data-sekme="s-senaryo"][aria-selected="false"]');if(s)await s.click();await bek(p);r.hatirla=await pano();
  const q=await ac(tel,'plan.html');const t=await q.$('[data-sekme="s-senaryo"]');await t.click();await bek(q,300);r.telTek=await q.$$eval('.sn-iki',a=>a.length)}
await Promise.all([bitti(),inmez(),menu(),film(),plan()].map(x=>x.catch(e=>h.push(String(e.message).slice(0,260)+(e.stack||'').match(/sayfa\.cjs:\d+:\d+/g)))));
r.hata=h;console.log(JSON.stringify(r));await b.close()})();
