// test-plan.sh'in sayfa kismi: node test-plan-sayfa.cjs <playwright-core klasoru> <chrome> <sayfa.html>
// Plan kipi: sekme adi, slot etiketi sirada kalir, okla acilir ve hatirlanir, islenen not temizlenir, yayinsiz guncelleme.
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
const r={};
(async()=>{const b=await chromium.launch({executablePath:C});
for(const w of [1090,390]){const c=await b.newContext({viewport:{width:w,height:900},hasTouch:w<600});
  for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,f)});
  const p=await c.newPage();await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));const h=[];p.on('pageerror',e=>h.push(e.message));
  await p.goto('file://'+H);await p.waitForTimeout(1200);
  const k=w>600?'g':'d';
  const zaman=()=>p.$$eval('.plan-satir',a=>a.map(e=>e.dataset.sahne+':'+[...e.querySelectorAll('.plan-zaman')].map(z=>z.textContent).join('+')+(e.classList.contains('plan-gecti')?':gecti':'')).join(' '));
  const sekme=await p.$('[data-sekme="s-senaryo"]');r[k+'sekme']=sekme?(await sekme.textContent()).trim():'';
  if(sekme)await sekme.click();await p.waitForTimeout(400);
  const satirlar=()=>p.$$eval('.plan-satir',a=>a.map(e=>e.dataset.sahne+'@'+(((e.querySelector('.plan-slot')||{}).firstChild||{}).textContent||'')).join(' | '));
  r[k+'ilk']=await satirlar();r[k+'zaman']=await zaman();
  r[k+'etiket']=await p.$eval('.plan-satir[data-sahne="P1"] .plan-etiket',e=>e.textContent).catch(()=>'');
  if(w<600){const ac=()=>p.evaluate(()=>[document.body.classList.contains('sn-tam'),(document.querySelector('.sn-pano [data-sahne]')||{dataset:{}}).dataset.sahne,(document.querySelector('.sn-pano .sayac')||{}).textContent]);r.dTam=[await ac()];await p.click('[data-sn-sec="P1"]');await p.waitForTimeout(300);r.dTam.push(await ac(),await p.$eval('#plan-g-P1',e=>e.checkVisibility()));await p.click('.sn-pano [data-sn-gec]:not([disabled])');await p.waitForTimeout(300);r.dTam.push(await ac());await p.click('[data-sn-kapat]');await p.waitForTimeout(300);r.dTam.push(await ac(),await p.evaluate(()=>document.activeElement.dataset.snSec));
    r.dHata=h;await c.close();continue}
  // sira: P1 asagi; slot etiketi yerinde kalir, oneri veritabanina gider
  await p.click('#sahne-P1 .sn-daha summary');await p.click('[data-sn-tasi="P1"][data-yon="1"]');await p.waitForTimeout(500);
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
  r.blok=await p.$eval('#plan-g-P1 .plan-paylasim',e=>e.textContent).catch(()=>'');r.kopyaBtn=await p.$eval('[data-plan-kopyala="P1"]',e=>e.textContent).catch(()=>'');
  r.etiketSatiri=await p.$$eval('#plan-g-P1 .sn-ad',a=>a.some(e=>/etiket/i.test(e.textContent)));
  await p.click('[data-plan-kopyala="P1"]');await p.waitForTimeout(300);r.kopya=await p.$eval('#status',e=>e.textContent);
  r.kanallar=await p.$$eval('[data-plan-kanal="P1"]',a=>a.map(e=>e.textContent).join(','));
  await p.click('[data-plan-kanal="P1"][data-alan="Metin · Threads"]');await p.waitForTimeout(300);
  r.thBlok=await p.$eval('#plan-g-P1 .plan-paylasim',e=>e.textContent).catch(()=>'');r.thSayac=await p.$eval('#plan-g-P1 .plan-metin .plan-sayac',e=>e.textContent).catch(()=>'');
  await p.click('[data-plan-kopyala="P1"]');await p.waitForTimeout(300);r.thKopya=await p.$eval('#status',e=>e.textContent);
  await p.click('[data-plan-kanal="P1"][data-alan="Metin"]');await p.waitForTimeout(300);
  await p.click('[data-plan-onay="P1"]');await p.waitForTimeout(1200);
  r.onayDb=await p.evaluate(()=>(window.__veri.get('defter/SN-P1')||{}).onay||null);
  r.onayHap=await p.$eval('.plan-satir[data-sahne="P1"] .plan-durum',e=>e.textContent).catch(()=>'');
  r.onayBtn=await p.$eval('[data-plan-onay="P1"]',e=>e.textContent).catch(()=>'');
  await p.click('[data-plan-onay="P1"]');await p.waitForTimeout(1200);
  r.geriDb=await p.evaluate(()=>(window.__veri.get('defter/SN-P1')||{}).onay);
  // ızgara: akıştaki paylaşımlar, en yeni sol üstte; kareye dokununca listede açılır
  const liste=await p.$$eval('.plan-satir',a=>a.map(e=>e.dataset.sahne));
  await p.click('[data-plan-gorunum="izgara"]');await p.waitForTimeout(300);
  r.izgara=await p.$$eval('.plan-hucre',a=>a.map(e=>e.dataset.planGit).join(','));r.izgaraBek=liste.slice().reverse().join(',');
  r.izgaraListeYok=!(await p.$('.plan-satir'));
  await p.click('.plan-hucre');await p.waitForTimeout(400);
  r.hucreActi=await p.$eval('#plan-g-'+liste[liste.length-1],e=>!e.hidden).catch(()=>false);
  // zaman ilerler: geçen paylaşımlar soluk
  await p.clock.setFixedTime(new Date('2026-12-24T10:00:00'));await p.click('[data-plan-gorunum="liste"]');await p.waitForTimeout(300);
  r.sonraZaman=await zaman();
  r.gHata=h;await c.close()}
if(process.argv[5]){const c=await b.newContext({viewport:{width:1090,height:900}});
  for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,f)});
  const p=await c.newPage();await p.goto('file://'+process.argv[5]);await p.waitForTimeout(1200);await p.click('[data-sekme="s-senaryo"]');await p.waitForTimeout(300);
  await p.click('[data-plan-ac="P2"]');await p.waitForTimeout(200);r.kesik=await p.$eval('#plan-g-P2 .plan-kesik',e=>e.getAttribute('aria-label')+'|'+e.textContent).catch(()=>'');
  r.kesikYazi=await p.$eval('#plan-g-P2 .plan-paylasim',e=>[...e.firstChild.textContent].length).catch(()=>0);r.kesikSon=await p.$eval('#plan-g-P2 .plan-paylasim',e=>/\s$/.test(e.firstChild.textContent)).catch(()=>false);
  await p.click('[data-plan-ac="P1"]');await p.waitForTimeout(800);r.oran=await p.$eval('.plan-satir[data-sahne="P1"] .plan-oran',e=>e.hidden?'':e.textContent).catch(()=>'?');
  await p.fill('[data-plan-fikir="Hafta 1"] input','Yılbaşı çekilişi');await p.click('[data-plan-fikir="Hafta 1"] button');await p.waitForTimeout(1200);
  r.fikirDb=await p.evaluate(()=>{const e=[...window.__veri].find(([k,v])=>k.startsWith('defter/UG-'));return e?[e[1].title,e[1].fikir]:null});
  r.fikirListe=await p.$eval('.plan-fikirler',e=>e.textContent).catch(()=>'');
  r.haftaBtn=await p.$eval('[data-plan-hafta-onay]',e=>e.textContent).catch(()=>'');
  if(r.haftaBtn)await p.click('[data-plan-hafta-onay]');await p.waitForTimeout(1500);
  r.haftaOnay=await p.evaluate(()=>['P1','P2'].map(x=>!!(window.__veri.get('defter/SN-'+x)||{}).onay));
  r.haftaHap=await p.$$eval('.plan-durum',a=>a.map(e=>e.textContent).join(','));
  r.haftaBtnSonra=!!(await p.$('[data-plan-hafta-onay]'));
  await p.evaluate(()=>document.getElementById('haberBtn').click());await p.waitForTimeout(200);await p.evaluate(()=>document.getElementById('gonderClaude').click());await p.waitForTimeout(1200);r.planHaber=await p.evaluate(()=>[((window.__gonderim||[]).at(-1)||{}).text||'',document.getElementById('haberBtn').classList.contains('bos')]);await c.close()}
await b.close();console.log(JSON.stringify(r))})();
