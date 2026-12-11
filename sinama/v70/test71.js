// sürüm 70.1 sayfa sınaması: düzenlenen tamamlanmış madde Açık'a döner; bir saatlik aradan sonra haber uyarısı. Çalıştır: bash sinama/hepsi.sh
const S=process.argv[2];const {chromium}=require((process.argv[3]||process.env.PW_KLASOR)+'/node_modules/playwright-core');const path=require('path');const fs=require('fs');
let gec=0,kal=0;const ok=(c,t)=>{c?gec++:kal++;console.log((c?'GEÇTİ':'KALDI')+' '+t)};
const U='http://localhost:8797/';const taban=fs.readFileSync(S+'/site/d70/taban.txt','utf8').trim();
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});
for(const w of [1280,390]){
  const c=await b.newContext({viewport:{width:w,height:900},hasTouch:w<600});
  for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,f)});
  await c.addInitScript(()=>{try{localStorage.setItem('kd-gor-d70',JSON.stringify({X:1}))}catch(e){}});
  const p=await c.newPage();const h=[];p.on('pageerror',e=>h.push(e.message));await p.goto(U+'d70/');await p.waitForSelector('.card');await p.waitForTimeout(700);
  const dis=(y,v)=>p.evaluate(([y,v])=>window.__dis(y,v),[y,v]);
  const acikta=id=>p.evaluate(id=>!!document.querySelector('#list .card[data-id="'+id+'"]')||[...document.querySelectorAll('.card[data-id="'+id+'"]')].some(e=>e.offsetParent&&!e.closest('[data-sekme="done"],#doneList')),id);
  // 1) K1'i tamamla; Bitti'ye gider
  await p.click('.card[data-id="K1"] .opts label:nth-child(1)');await p.click('[data-done="K1"]');await p.waitForTimeout(500);
  const once=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('kd-d70')||'{}');return 1});
  // 2) ajan K1'i sonradan düzenler (duzenlendi > doneAt)
  const k1=await p.evaluate(()=>JSON.parse(document.getElementById('defter').textContent).items.find(x=>x.id==='K1'));
  await dis('ajan/canli',{taban,surum:1,at:new Date().toISOString(),items:[Object.assign({},k1,{why:'Yeni gerekçe.',duzenlendi:new Date(Date.now()+2000).toISOString()})],sil:[],islendi:{},rozet:{durum:'okudu',bekleyen:[],at:new Date().toISOString()}});
  await p.waitForTimeout(600);
  const kart=await p.$('.card[data-id="K1"]');const metin=kart?await kart.textContent():'';
  ok(/yeniden açıldı/.test(metin),w+' düzenlenen tamamlanmış madde "yeniden açıldı" ile görünür');
  ok(await p.$('.card[data-id="K1"] [data-done="K1"]')!==null,w+' yeniden açılan maddede Tamamla düğmesi var (Açık sekmesinde)');
  // 3) yeniden tamamlayınca Açık'tan çıkar
  await p.click('[data-done="K1"]');await p.waitForTimeout(500);
  ok(await p.$('.card[data-id="K1"] [data-done="K1"]')===null,w+' yeniden Tamamla ile madde kapanır');
  // 4) ajan iki saattir sessiz: ilk basış uyarır, göndermez; ikinci basış gönderir
  await dis('ajan/canli',{taban,surum:2,at:new Date(Date.now()-72e5).toISOString(),items:[],sil:[],islendi:{},rozet:{durum:'okudu',bekleyen:[],at:new Date(Date.now()-72e5).toISOString()}});
  await p.waitForTimeout(400);
  const n0=await p.evaluate(()=>window.__gonderim.length);
  await p.click('#haberBtn');await p.waitForTimeout(600);
  ok(/bir saatten uzun/.test(await p.$eval('#status',e=>e.textContent))&&await p.evaluate(()=>window.__gonderim.length)===n0,w+' uzun aradan sonra ilk basış uyarır, göndermez');
  await p.click('#haberBtn');await p.waitForTimeout(1200);
  ok(await p.evaluate(()=>window.__gonderim.length)===n0+1,w+' ikinci basış gönderir');
  ok(!h.length,w+' sayfa hatası yok '+h.join('|'));
  await c.close()}
await b.close();console.log('test71: '+gec+' geçti, '+kal+' kaldı')})();
