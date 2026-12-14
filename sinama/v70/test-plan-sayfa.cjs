// test-plan.sh'in sayfa kismi: node test-plan-sayfa.cjs <playwright-core klasoru> <chrome> <sayfa.html>
// Plan kipi: sekme adi, slot etiketi sirada kalir, okla acilir ve hatirlanir, islenen not temizlenir, yayinsiz guncelleme.
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
const r={};
(async()=>{const b=await chromium.launch({executablePath:C});
for(const w of [1100,390]){const c=await b.newContext({viewport:{width:w,height:900},hasTouch:w<600});
  for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,f)});
  const p=await c.newPage();const h=[];p.on('pageerror',e=>h.push(e.message));
  await p.goto('file://'+H);await p.waitForTimeout(1200);
  const k=w>600?'g':'d';
  const sekme=await p.$('[data-sekme="s-senaryo"]');r[k+'sekme']=sekme?(await sekme.textContent()).trim():'';
  if(sekme)await sekme.click();await p.waitForTimeout(400);
  const satirlar=()=>p.$$eval('.plan-satir',a=>a.map(e=>e.dataset.sahne+'@'+((e.querySelector('.plan-slot')||{}).textContent||'')).join(' | '));
  r[k+'ilk']=await satirlar();
  r[k+'etiket']=await p.$eval('.plan-satir[data-sahne="P1"] .plan-etiket',e=>e.textContent).catch(()=>'');
  r[k+'tasiGorunur']=await p.$eval('.plan-tasi',e=>getComputedStyle(e).display!=='none');
  if(w<600){r.dHata=h;await c.close();continue}
  // sira: P1 asagi; slot etiketi yerinde kalir, oneri veritabanina gider
  await p.click('[data-sn-tasi="P1"][data-yon="1"]');await p.waitForTimeout(500);
  r.tasindi=await satirlar();
  r.siraDb=await p.evaluate(()=>JSON.stringify((window.__veri.get('defter/_senaryo_sira')||{}).bolumler||null));
  // okla ac; yenileyince acik kalir
  await p.click('[data-plan-ac="P2"]');await p.waitForTimeout(200);
  r.acik=await p.$eval('#plan-g-P2',e=>!e.hidden);
  await p.reload();await p.waitForTimeout(1200);const s2=await p.$('[data-sekme="s-senaryo"]');if(s2&&await s2.isVisible())await s2.click();await p.waitForTimeout(400);
  r.yenidenAcik=await p.$eval('#plan-g-P2',e=>!e.hidden).catch(()=>false);
  // not yaz; kayit ve isaret
  await p.fill('[data-sahne-not="P2"]','kapak daha sade');await p.click('.sn-bolum h4');await p.waitForTimeout(1500);
  const doc=await p.evaluate(()=>window.__veri.get('defter/SN-P2')||null);
  r.notDb=doc&&doc.not;r.docTam=doc;r.notIsaret=!!(await p.$('.plan-satir[data-sahne="P2"] .plan-notlu'));
  // ajan isledi: canli belge yanit getirir, islendi ozeti not belgesiyle ayni; sayfa yenilenmeden not temizlenir
  await p.evaluate(()=>{window.__ayni=1});
  const D=await p.evaluate(()=>JSON.parse(document.getElementById('defter').textContent));
  const sen=JSON.parse(JSON.stringify(D.senaryo));delete sen.dosya;sen.bolumler[0].sahneler.find(x=>x.id==='P2').yanit='Kapak sadeleşti.';
  await p.evaluate(([t,s,o])=>window.__dis('ajan/canli',{taban:t,surum:1,at:new Date().toISOString(),items:[],sil:[],islendi:{'SN-P2':o},senaryo:s,rozet:{durum:'isledi',bekleyen:[],at:new Date().toISOString()}}),[D.taban,sen,doc&&doc.ozet]);
  await p.waitForTimeout(1500);
  const doc2=await p.evaluate(()=>window.__veri.get('defter/SN-P2')||null);
  r.temizlendi=await p.$eval('[data-sahne-not="P2"]',e=>e.value).catch(()=>'?');
  r.doc2={not:doc2&&doc2.not,temizlendi:doc2&&doc2.temizlendi,islenmedi:doc2&&doc2.islenmedi,eski:doc&&doc.ozet};
  r.yanit=await p.$eval('.plan-satir[data-sahne="P2"] .plan-yanit',e=>e.textContent).catch(()=>'');
  r.ayniSayfa=await p.evaluate(()=>window.__ayni===1);
  // kullanici sonra yeniden yazarsa isaret duser, belge yeniden islenmedi olur
  await p.fill('[data-sahne-not="P2"]','bir de renk');await p.click('.sn-bolum h4');await p.waitForTimeout(1500);
  const doc3=await p.evaluate(()=>window.__veri.get('defter/SN-P2')||null);
  r.doc3={not:doc3&&doc3.not,temizlendi:doc3&&doc3.temizlendi||null,islenmedi:doc3&&doc3.islenmedi};
  // durum, sayac, kopyala, onay
  r.durumIlk=await p.$eval('.plan-satir[data-sahne="P1"] .plan-durum',e=>e.textContent).catch(()=>'');
  if(!(await p.$eval('#plan-g-P1',e=>!e.hidden)))await p.click('[data-plan-ac="P1"]');await p.waitForTimeout(200);
  r.sayac=await p.$eval('#plan-g-P1 .plan-metin .plan-sayac',e=>e.textContent).catch(()=>'');
  r.etiketSay=await p.$$eval('#plan-g-P1 .plan-sayac',a=>a.map(e=>e.textContent).find(t=>/etiket/.test(t))||'');
  await p.click('[data-plan-kopyala="P1"]');await p.waitForTimeout(300);r.kopya=await p.$eval('#status',e=>e.textContent);
  await p.click('[data-plan-onay="P1"]');await p.waitForTimeout(1200);
  r.onayDb=await p.evaluate(()=>(window.__veri.get('defter/SN-P1')||{}).onay||null);
  r.onayHap=await p.$eval('.plan-satir[data-sahne="P1"] .plan-durum',e=>e.textContent).catch(()=>'');
  r.onayBtn=await p.$eval('[data-plan-onay="P1"]',e=>e.textContent).catch(()=>'');
  await p.click('[data-plan-onay="P1"]');await p.waitForTimeout(1200);
  r.geriDb=await p.evaluate(()=>(window.__veri.get('defter/SN-P1')||{}).onay);
  r.gHata=h;await c.close()}
await b.close();console.log(JSON.stringify(r))})();
