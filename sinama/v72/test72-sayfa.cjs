// test-72.sh'in sayfa kismi: node test72-sayfa.cjs <playwright-core klasoru> <chrome> <sayfa.html>
const [T,C,H]=process.argv.slice(2);const path_png=require('path').join(require('path').dirname(H),'a.png');const {chromium}=require(T+'/node_modules/playwright-core');
(async()=>{const b=await chromium.launch({executablePath:C});const c=await b.newContext({viewport:{width:390,height:844}});for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:require('path').join(__dirname,'..','v70',f)});const p=await c.newPage();const h=[];p.on('pageerror',e=>h.push(e.message));
await p.goto('file://'+H);await p.waitForTimeout(1200);
const r={};
r.sira=await p.$$eval('#open > .grup-ayirici, #open > .card',a=>a.map(e=>e.dataset.grup?'#'+e.dataset.grup:e.dataset.id).filter(Boolean).join(' '));
r.say=await p.$eval('.grup-ayirici .grup-say',e=>e.textContent);r.dugme=await p.$$eval('[data-grup="_gorev"]',a=>a.length);

r.kume=await p.$$eval('.card[data-id="K1"], .card[data-id="K2"]',a=>a.map(e=>e.classList.contains('kume')));
r.onceOku=await p.$$eval('.card[data-id="K1"] .once-oku, .card[data-id="K2"] .once-oku',a=>a.length);
r.recSerit=await p.$$eval('.card[data-id="K1"] .rec.acik',a=>a.length);
r.hayir=await p.$$eval('.card[data-id="K1"] [data-hz="hayir"]',a=>a.length);r.raporHayir=await p.$$eval('.card[data-id="R1"] [data-hz="hayir"]',a=>a.length);
r.hizliNot=await p.$$eval('.card[data-id="K1"] textarea[data-note]',async a=>{const k=a[0].closest('.not-sar').querySelector('.hazir'),g=()=>getComputedStyle(k).display;const o=g();a[0].focus();const s=g();a[0].blur();return [o,s]});
r.pill=await p.$$eval('#open .card .head .pill',a=>a.map(e=>e.textContent));
r.hepsi=await p.$eval('.card[data-id="K2"] [data-hepsi-indir] span',e=>e.textContent).catch(()=>'');
r.gorevSira=await p.$$eval('#open > .card',a=>a.map(e=>e.dataset.id).filter(x=>/^U/.test(x)).join(' '));
// görsel ekranı
await p.click('.card[data-id="K2"] [data-ek-ac]');await p.waitForTimeout(500);
r.ikon=await p.$$eval('#tuval .arac .ikon',a=>a.filter(e=>e.offsetParent).length>=2);
r.kaydetBtn=await p.$$eval('#tuval [data-ciz="kaydet"]',a=>a.length);
r.kapatYazi=await p.$$eval('#tuval .arac button',a=>a.filter(e=>e.textContent.trim()==='Kapat').length);
{const fs=require('fs'),path=require('path'),dir=path.dirname(H),js=fs.readdirSync(dir).filter(f=>/^defter-.*\.js$/.test(f)).map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  const parca=[/const dosyaAdi=u=>\{.*?\};/s,/const UZANTI=\{.*?\};/s,/function uzantiliAd\(m,blob\)\{.*?return ad\}/s].map(re=>(js.match(re)||[''])[0]);
  try{r.uzanti=new Function(parca.join('\n')+';return uzantiliAd({url:"https://x/y/abc",ad:"Kapak"},{type:"image/png"})')()}catch(e){r.uzanti='yok:'+e.message}}
await p.keyboard.press('Escape');await p.waitForTimeout(300);
// silgi: kendi görselin üzerine çiz, sil
await p.evaluate(()=>document.querySelector('.card[data-id="K1"] .ek-btn').click());await p.setInputFiles('#dosya',path_png);await p.waitForTimeout(1200);
await p.click('.card[data-id="K1"] [data-gorsel-ac]');await p.waitForTimeout(800);
const q=await p.$eval('#tuvalKanvas',c=>{const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
await p.mouse.move(q.x-30,q.y);await p.mouse.down();await p.mouse.move(q.x,q.y,{steps:4});await p.mouse.move(q.x+30,q.y,{steps:4});await p.mouse.up();await p.waitForTimeout(100);
const say=()=>p.evaluate(()=>{const c=document.getElementById('tuvalKanvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]<90&&d[i+2]<80)n++;return n>0?1:0});
const n1=await say();await p.click('#silgiBtn');await p.mouse.click(q.x,q.y);await p.waitForTimeout(150);const n2=await say();await p.click('[data-ciz="geri"]');await p.waitForTimeout(150);const n3=await say();const sil=[n1,n2,n3];
r.silgi=sil;
await p.click('#paletBtn');await p.waitForTimeout(150);r.paletAcik=await p.evaluate(()=>!document.getElementById('renkPaneli').hidden);
await p.click('#rpRenkler [data-renk="#2F7BFF"]');await p.waitForTimeout(150);r.palet=[await p.$eval('#renkHizli .renk',e=>e.dataset.renk),await p.evaluate(()=>document.getElementById('renkPaneli').hidden)];await p.keyboard.press('Escape');await p.waitForTimeout(300);
// öneri şeridi
await p.click('[data-oneri-serit]');await p.waitForTimeout(200);r.serit=await p.$$eval('.oneri-serit li',a=>a.length);
await p.click('[data-oneri-onay]');await p.waitForTimeout(300);r.seritBitti=await p.$$eval('#done .card',a=>a.filter(e=>['K1','K2','K3','K4'].includes(e.dataset.id)).length);
{const c2=await b.newContext({viewport:{width:820,height:1180},hasTouch:true,isMobile:true});await c2.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{const m=document.createElement('meta');m.name='viewport';m.content='width=device-width, initial-scale=1';document.head.appendChild(m)}));
  const p2=await c2.newPage();await p2.goto('file://'+H);await p2.waitForTimeout(800);r.ipad=await p2.evaluate(()=>[getComputedStyle(document.getElementById('dok')).position,Math.round(document.getElementById('open').getBoundingClientRect().width)]);await c2.close()}
r.hata=h;console.log(JSON.stringify(r));await b.close()})();
