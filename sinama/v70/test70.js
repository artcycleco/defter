// sürüm 70 sayfa sınaması. Çalıştır: bash sinama/hepsi.sh <playwright-core klasörü> (ya da node v70/test70.js <çalışma klasörü> <playwright klasörü>; önce v70/kur.sh)
const menu=async(p,id)=>{await p.evaluate(id=>{const d=document.querySelector('.card[data-id="'+id+'"] details.daha');if(d)d.open=true},id);await p.waitForTimeout(100)};   // 74 (D210): Soru sor, Açıklama iste, Takıldım menüde
const S=process.argv[2];const {chromium}=require((process.argv[3]||process.env.PW_KLASOR)+'/node_modules/playwright-core');const path=require('path');const fs=require('fs');
const KD=path.resolve(__dirname,'../..');
let gec=0,kal=0;const ok=(c,t)=>{c?gec++:kal++;console.log((c?'GEÇTİ':'KALDI')+' '+t)};
const U='http://localhost:8797/';
// ── 1) özet örnekleri: gerçek kaynaktan (karar-defteri.js) özet işlevleri alınır, Node'da koşulur
const kaynak=fs.readFileSync(KD+'/plugins/defter/skills/karar/karar-defteri.js','utf8');
const bas=kaynak.indexOf('  function ozetNesne('),son=kaynak.indexOf('  // ozet sonu');
const oz=new Function(kaynak.slice(bas,son)+';return {ozetNesne,cevapOzeti}')();
const ornek=JSON.parse(fs.readFileSync(KD+'/kur/ozet-ornekleri.json','utf8')).ornekler;
ornek.forEach((o,i)=>{const n=oz.ozetNesne(o.girdi),h=oz.cevapOzeti(o.girdi);
  ok(h===o.ozet&&JSON.stringify(Object.keys(n).sort().reduce((a,k)=>(a[k]=n[k],a),{}))===JSON.stringify(Object.keys(o.nesne).sort().reduce((a,k)=>(a[k]=o.nesne[k],a),{})),'özet örneği '+(i+1)+': '+h+' = '+o.ozet)});
ok([false,null,'',[]].every(v=>oz.cevapOzeti({choice:v})==='5465b825')&&oz.cevapOzeti({choice:0})!=='5465b825','özet: choice false, null, boş yazılmaz; 0 yazılır');
const tabanD70=fs.readFileSync(S+'/site/d70/taban.txt','utf8').trim();
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});
const yeni=async(w,ayar={},yol='d70/')=>{const c=await b.newContext({viewport:{width:w,height:900},hasTouch:w<600});
  for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,f)});
  await c.addInitScript(a=>{Object.assign(window,a);try{localStorage.setItem('kd-gor-'+(a.__defter||'d70'),JSON.stringify({X:1}));localStorage.setItem('kd-grup-'+(a.__defter||'d70'),JSON.stringify({_gorev:false}))}catch(e){}
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__pano=t}},configurable:true})},ayar);
  const p=await c.newPage();p.h=[];p.on('pageerror',e=>p.h.push(e.message));await p.goto(U+yol);await p.waitForSelector('.card');await p.waitForTimeout(700);return [c,p]};
const db=(p,y)=>p.evaluate(y=>{const v=window.__veri.get(y);return v?JSON.parse(JSON.stringify(v)):null},y);
const dis=(p,y,v)=>p.evaluate(([y,v])=>window.__dis(y,v),[y,v]);
const bl=p=>p.evaluate(()=>document.activeElement&&document.activeElement.blur());
const gon=p=>p.evaluate(()=>window.__gonderim.slice());
for(const w of (process.env.GENISLIK?[+process.env.GENISLIK]:[1280,390])){   // hepsi.sh iki genişliği aynı anda koşar
  let [c,p]=await yeni(w);
  // ── 2) her yazışta islenmedi ve ozet; sayfadaki özet örnekle aynı
  await p.click('.card[data-id="K1"] .opts label:nth-child(1)');await p.fill('#note-K1','  koyu olsun ');
  if(w<600){ok(await p.$eval('[data-not-tamam="K1"]',e=>getComputedStyle(e).display!=='none'),w+' alttan açılan not kutusunda Tamamla');await p.click('[data-not-tamam="K1"]')}else await p.click('[data-done="K1"]');await p.waitForTimeout(900);
  ok(await p.$eval('#doneCount',e=>/1 madde/.test(e.textContent)),w+' K1 tamamlandı');
  let k1=await db(p,'cevap/K1'),d1=await db(p,'defter/K1');
  ok(k1&&k1.islenmedi===true&&k1.ozet==='a1221a08',w+' cevap/K1: islenmedi ve örnekle aynı özet '+JSON.stringify(k1&&[k1.islenmedi,k1.ozet]));
  ok(d1&&d1.islenmedi===true&&d1.ozet==='a1221a08',w+' defter/K1: islenmedi ve özet');
  await p.fill('#note-K2','taslak not');await bl(p);await p.waitForTimeout(1000);
  let k2=await db(p,'cevap/K2');ok(k2&&k2.taslak&&k2.islenmedi===true&&k2.ozet===oz.cevapOzeti({note:'taslak not'}),w+' taslak cevapta da islenmedi ve özet: '+(k2&&k2.ozet));
  // ── 3) haber mesajı: tek satır, biçim, #h tam, Gönderildi işareti
  await p.click('#haberBtn');await p.waitForTimeout(600);let g=await gon(p);let m=(g.at(-1)||{}).text||'';
  ok(m.startsWith('Defteri doldurdum (d70, 2 cevap): K1 ✓ Belgesel, not: koyu olsun · K2 ✎ not: taslak not'),w+' haber biçimi: '+m);
  ok(!/[\n\r\u0000-\u001f]/.test(m)&&Buffer.byteLength(m)<=4096,w+' haber tek satır, 4 KiB altı');
  ok(m.endsWith('#h K1=a1221a08 K2='+k2.ozet),w+' #h bloğu özetleri taşır');
  ok(await p.$eval('.card[data-id="K1"] .durum-isaret',e=>e.dataset.durum==='gonderildi'&&/Gönderildi/.test(e.textContent)),w+' durum: Gönderildi');
  // ── 4) yavaş yazma varken haber bekler
  await p.evaluate(()=>{window.__yavas={ms:1500,desen:'^cevap/K2'}});await p.fill('#note-K2','yavaş giden not');await bl(p);await p.waitForTimeout(800);
  const t0=Date.now();await p.click('#haberBtn');await p.waitForTimeout(150);
  ok(await p.$eval('#haberBtn',e=>e.disabled&&/Kaydediliyor/.test(e.textContent)),w+' yazma sürerken düğme bekler: Kaydediliyor');
  await p.waitForTimeout(2200);g=await gon(p);const yz=await p.evaluate(()=>window.__yazilar.filter(x=>x.yol==='cevap/K2'&&!x.hata).at(-1));
  ok(g.at(-1).t>=yz.t&&/K2 ✎ not: yavaş giden not/.test(g.at(-1).text),w+' haber yazma bittikten sonra gitti ('+(g.at(-1).t-yz.t)+' ms sonra)');
  const k2b=await db(p,'cevap/K2');ok(g.at(-1).text.includes('K2='+k2b.ozet),w+' haberdeki özet veritabanındakiyle aynı');
  await p.evaluate(()=>{window.__yavas=null});
  // ── 5) başarısız yazmada haber gitmez; bir kez yeniden dener
  await p.evaluate(()=>{window.__yazHata={desen:'^defter/K3$',kalan:99}});await p.click('.card[data-id="K3"] .opts label:nth-child(2)');await p.waitForTimeout(900);
  const once=(await gon(p)).length;await p.click('#haberBtn');await p.waitForTimeout(900);
  ok((await gon(p)).length===once,w+' yazma başarısız: haber gönderilmedi');
  ok(await p.$eval('#status',e=>/kaydedilemedi/.test(e.textContent)),w+' sayfa uyarır: '+await p.$eval('#status',e=>e.textContent));
  const hs=await p.evaluate(()=>window.__yazHata.say);ok(hs>=2,w+' başarısız yazma yeniden denendi ('+hs+' deneme)');
  await p.evaluate(()=>{window.__yazHata=null});await p.click('#haberBtn');await p.waitForTimeout(900);
  ok((await gon(p)).length===once+1&&/K3 ✎ Hayır/.test((await gon(p)).at(-1).text),w+' yazma düzelince haber gitti');
  await p.evaluate(()=>{window.__yazHata={desen:'^cevap/K3$',kalan:1}});await p.fill('#note-K3','bir kez düşen not');await bl(p);await p.waitForTimeout(1000);
  ok(await p.evaluate(()=>window.__yazHata.say===1),w+' K3 yazması bir kez düştü');
  await p.click('#haberBtn');await p.waitForTimeout(900);
  ok((await gon(p)).length===once+2&&/K3 ✎ Hayır, not: bir kez düşen not/.test((await gon(p)).at(-1).text),w+' bir kez yeniden deneme başarılı, haber gitti: '+(await gon(p)).at(-1).text.slice(0,90));
  // ── 6) koşullu madde: K3=b iken K4 gizli; K3=a olunca görünür
  ok(!(await p.$('#open .card[data-id="K4"]')),w+' koşul tutmuyor: K4 gizli');
  await p.click('.card[data-id="K3"] .opts label:nth-child(1)');await p.waitForTimeout(300);
  ok(!!(await p.$('#open .card[data-id="K4"]')),w+' koşul tuttu: K4 göründü');
  // ── 7) karşılaştırma satırı şık seçer
  await p.click('.card[data-id="K5"] tr[data-tablo-sec="b"]');await p.waitForTimeout(900);
  ok(await p.$eval('.card[data-id="K5"] input[value="b"]',e=>e.checked)&&(await db(p,'defter/K5')||{}).choice==='b',w+' tablo satırı Temel şıkkını seçti ve kaydetti');
  ok(await p.$eval('.card[data-id="K5"] tr[data-tablo-sec="b"]',e=>e.classList.contains('secili')),w+' seçili satır işaretli');
  // ── 8) form: her alan ayrı belge, tek Tamamla
  await p.click('.card[data-id="F1"] fieldset[data-alan="F1a"] label:nth-child(2)');await p.waitForTimeout(900);
  let fa=await db(p,'cevap/F1a');ok(fa&&fa.choice==='b'&&fa.taslak&&fa.islenmedi===true,w+' form alanı seçilince kendi belgesine taslak yazar');
  await p.click('[data-done="F1"]');await p.waitForTimeout(1000);fa=await db(p,'cevap/F1a');const fb=await db(p,'cevap/F1b');
  ok(fa&&fa.doneAt&&fa.choice==='b'&&fb&&fb.doneAt&&fb.choice==='b'&&fb.ozet===oz.cevapOzeti({choice:'b',done:true}),w+' tek Tamamla iki alanı ayrı belge olarak tamamlar (boş alan önerilenle)');
  // ── 9) Açıklama iste, Soru, Takıldım: sendToClaude doğru metinle, karta çapalı
  await menu(p,'K2');await p.click('.card[data-id="K2"] [data-sohbet="aciklama"]');await p.fill('.card[data-id="K2"] [data-sohbet-gir]','yavaş ne demek');await bl(p);await p.click('.card[data-id="K2"] [data-sohbet-gonder]');await p.waitForTimeout(500);
  g=await gon(p);ok(g.at(-1).text==='Açıklama iste: K2 Hız. yavaş ne demek'&&g.at(-1).anchor.path==='K2',w+' Açıklama iste: '+g.at(-1).text);
  await menu(p,'K2');await p.click('.card[data-id="K2"] [data-hz="soru"]');await p.fill('[data-soru-gir="K2"]','Hızlı pahalı mı?');await bl(p);await p.click('[data-soru-kaydet="K2"]');await p.waitForTimeout(900);
  g=await gon(p);ok(g.at(-1).text==='Soru: K2 Hız: Hızlı pahalı mı?',w+' Soru: '+g.at(-1).text);
  k2=await db(p,'cevap/K2');ok(k2&&(k2.sorular||[]).some(x=>x.q==='Hızlı pahalı mı?')&&k2.islenmedi===true,w+' soru cevap belgesine sorular olarak yazıldı');
  await menu(p,'T1');await p.click('.card[data-id="T1"] [data-sohbet="takildim"]');await p.selectOption('.card[data-id="T1"] [data-sohbet-adim]','3');await p.fill('.card[data-id="T1"] [data-sohbet-gir]','kredi bitti');await bl(p);await p.click('.card[data-id="T1"] [data-sohbet-gonder]');await p.waitForTimeout(900);
  g=await gon(p);ok(g.at(-1).text==='Takıldım: T1 Kurulum, adım 3: kredi bitti',w+' Takıldım: '+g.at(-1).text);
  const t1=await db(p,'cevap/T1');ok(t1&&(t1.sorular||[]).some(x=>x.q==='adım 3: kredi bitti')&&t1.ozet===oz.cevapOzeti({sorular:['adım 3: kredi bitti']}),w+' Takıldım sorular olarak yazıldı, özet örnekle aynı biçimde');
  ok(!(await p.$('.card[data-id="K2"] [data-sohbet="takildim"]')),w+' Takıldım yalnız görevde');
  // ── 10) canlı belge: odaktaki yazı ve imleç korunur, madde yeniden yüklenmeden eklenir/değişir/kalkar
  await p.evaluate(()=>{window.__ayniSayfa=1});
  await p.click('#note-K2');await p.fill('#note-K2','yarım kalan cümle');await p.evaluate(()=>{const t=document.getElementById('note-K2');t.setSelectionRange(5,9)});
  const isl={K1:'a1221a08'};
  await dis(p,'ajan/canli',{taban:tabanD70,surum:1,at:new Date().toISOString(),items:[{id:'K9',priority:1,type:'design',title:'✎ Afiş rengi',why:'Yeni soru.',options:[{v:'a',t:'Kırmızı'},{v:'b',t:'Siyah'}],recv:'a'},{id:'K5',priority:2,type:'design',title:'✎ Paket (güncel)',why:'Değişti.',options:[{v:'a',t:'Pro'},{v:'b',t:'Temel'}],recv:'a',tablo:{olcutler:['Fiyat','Hız','Destek süresi ve kapsamı'],satirlar:{a:['30 $','hızlı','bir yıl, e-posta ve telefon'],b:['10 $','orta','yalnız e-posta']}}}],sil:['R1'],islendi:isl,rozet:{durum:'cevapları okudu',bekleyen:['K3'],at:new Date().toISOString()}});
  await p.waitForTimeout(500);
  ok(await p.evaluate(()=>window.__ayniSayfa===1),w+' sayfa yeniden yüklenmedi');
  ok(!!(await p.$('#open .card[data-id="K9"]')),w+' canlı belge: yeni madde K9 eklendi');
  ok(await p.$eval('.card[data-id="K5"] h3',e=>/güncel/.test(e.textContent)),w+' canlı belge: K5 değişti');
  ok(!(await p.$('.card[data-id="R1"]')),w+' canlı belge: R1 kalktı');
  ok(await p.evaluate(()=>{const t=document.activeElement;return t&&t.id==='note-K2'&&t.value==='yarım kalan cümle'&&t.selectionStart===5&&t.selectionEnd===9}),w+' odaktaki not, değeri ve seçimi korundu');
  ok(await p.$eval('#canliBildirim',e=>!e.hidden&&/1 yeni madde/.test(e.textContent)),w+' bildirim: '+await p.$eval('#canliBildirim',e=>e.textContent));
  ok(await p.$eval('#ajanRozet',e=>!e.hidden&&/Ajan: cevapları okudu/.test(e.textContent)&&/bekleyen: K3/.test(e.textContent)),w+' rozet canlı belgeden: '+await p.$eval('#ajanRozet',e=>e.textContent));
  await bl(p);await p.waitForTimeout(300);
  // ── 11) durum işaretleri: İşlendi ve islenmedi:false; Değişti
  ok(await p.$eval('.card[data-id="K1"] .durum-isaret',e=>e.dataset.durum==='islendi'),w+' durum: İşlendi');
  ok((await db(p,'cevap/K1')).islenmedi===false&&(await db(p,'defter/K1')).islenmedi===false,w+' işlenen cevap islenmedi:false olur');
  k2=await db(p,'defter/K2');
  await dis(p,'ajan/canli',Object.assign({},await db(p,'ajan/canli'),{islendi:{K1:'a1221a08',K2:k2.ozet}}));await p.waitForTimeout(300);
  await p.fill('#note-K2','sonradan değişti');await bl(p);await p.waitForTimeout(1000);await p.waitForTimeout(300);
  ok(await p.$eval('.card[data-id="K2"] .durum-isaret',e=>e.dataset.durum==='degisti'&&/Değişti/.test(e.textContent)),w+' durum: Değişti');
  ok((await db(p,'cevap/K2')).islenmedi===true,w+' değişen cevap yeniden islenmedi');
  await p.click('#haberBtn');await p.waitForTimeout(700);m=(await gon(p)).at(-1).text;
  ok(!/ K1 ✓/.test(m)&&/K2 \?/.test(m),w+' işlenen cevap haberden düşer, değişen gider: '+m.slice(0,120));
  // ── 12) taban uyuşmazsa uygulanmaz
  await dis(p,'ajan/canli',{taban:'ffffffff',surum:2,at:new Date(Date.now()+1000).toISOString(),items:[{id:'K8',priority:1,type:'info',title:'ⓘ Eski taban',why:'x'}],sil:[]});await p.waitForTimeout(400);
  ok(!(await p.$('.card[data-id="K8"]')),w+' taban tutmuyor: madde uygulanmadı');
  // ── 13) yeni oturumda devam, menüde Cevapları kopyala
  await p.click('#menuBtn');await p.waitForTimeout(400);await p.click('.menu-diger summary');await p.click('#devamBtn');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>window.__pano)==='Deneme 70 defterine devam: https://claude.ai/artifact/deneme70. /defter oku ile sürdür; kararlar defterde.',w+' yeni oturumda devam: '+await p.evaluate(()=>window.__pano));
  await p.click('#menuBtn');await p.waitForTimeout(400);await p.click('#cevapKopyala');await p.waitForTimeout(600);
  ok(/^Defteri doldurdum \(d70, \d+ cevap\): .* #h /.test(await p.evaluate(()=>window.__pano)),w+' menüde Cevapları kopyala haber metnini kopyalar');
  // ── 14) telefon düzeni
  if(w<600){
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+' yatay taşma yok');
    const hl=await p.$$eval('#open .card[data-id="K3"] .opts label',x=>x.map(e=>e.getBoundingClientRect().height));ok(hl.every(h=>h>=50),w+' büyük şık düğmeleri: '+hl.map(Math.round).join(','));
    ok(await p.$eval('.card[data-id="K5"] .tablo-sar',e=>e.getBoundingClientRect().right<=innerWidth+1),w+' karşılaştırma tablosu ekrana sığar');
    const yb=()=>p.$eval('[data-done="K3"]',e=>Math.round(e.getBoundingClientRect().top+scrollY));const y0=await yb();
    await p.focus('#note-K3');await p.waitForTimeout(200);const y1=await yb();ok(y0===y1,w+' not alttan açılınca kartın düğmeleri kaymaz ('+y0+' / '+y1+')');
    const alt=await p.$eval('.card[data-id="K3"] .not-sar',e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {pos:s.position,alt:Math.round(innerHeight-r.bottom),gen:Math.round(r.width)}});
    ok(alt.pos==='fixed'&&alt.alt<=1&&alt.gen>=380,w+' not kutusu alttan açılır: '+JSON.stringify(alt));
    await p.screenshot({path:S+'/v70/not-alttan-390.png'});await bl(p);
    // odak kipi: kaydırarak kart geçişi
    await p.click('#menuBtn');await p.waitForTimeout(400);await p.click('#menuOrtu [data-git="odak"]');await p.waitForTimeout(400);const ilk=await p.$eval('.card.odak-bu',e=>e.dataset.id);
    await p.evaluate(()=>{const k=document.querySelector('.card.odak-bu .head');const r=k.getBoundingClientRect();const o=(t,x)=>k.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerType:'touch',clientX:x,clientY:r.top+5}));o('pointerdown',300);o('pointerup',120)});await p.waitForTimeout(300);
    const iki=await p.$eval('.card.odak-bu',e=>e.dataset.id);ok(iki!==ilk,w+' odak kipinde sola kaydırınca sıradaki kart: '+ilk+' → '+iki);
    await p.screenshot({path:S+'/v70/odak-390.png'});await p.evaluate(()=>document.getElementById('odakBtn').click());await p.waitForTimeout(300);
  }
  await p.screenshot({path:S+'/v70/defter-'+w+'.png',fullPage:true});
  ok(!p.h.length,w+' sayfa hatası yok '+p.h.join(';'));await c.close();
  // ── 15) sendToClaude yoksa: düğme yok, haber yerinde Cevapları kopyala
  [c,p]=await yeni(w,{__claude:'no_session'});
  ok(!(await p.$('[data-sohbet]')),w+' sohbete gönderilemiyorsa Açıklama iste ve Takıldım yok');
  ok(await p.$eval('#haberBtn',e=>!e.hidden&&e.textContent==='Cevapları kopyala'),w+' haber düğmesinin yerinde Cevapları kopyala');
  await p.click('.card[data-id="K1"] .opts label:nth-child(2)');await p.click('[data-done="K1"]');await p.waitForTimeout(400);await p.click('#haberBtn');await p.waitForTimeout(600);
  const pano=await p.evaluate(()=>window.__pano||'');ok(/^Defteri doldurdum \(d70, 1 cevap\): K1 ✓ Kurgu #h K1=[0-9a-f]{8}$/.test(pano),w+' kopyala: '+pano);
  ok((await gon(p)).length===0,w+' kopyalamada sohbete bir şey gitmez');
  ok(!p.h.length,w+' hata yok (yorumsuz) '+p.h.join(';'));await c.close();
}
if(process.env.GENISLIK==='390'){await b.close();console.log('test70-390: '+gec+' geçti, '+kal+' kaldı');process.exit(0)}
// ── 16) mesaj sınırı: çok cevapta kırpılır, #h tam kalır
{const [c,p]=await yeni(1280);
  for(let i=0;i<45;i++){await p.fill('#addTitle','Uzun bir soru başlığı '+i+' '+'ayrıntı '.repeat(14));await p.click('#addBtn');await p.waitForTimeout(4)}
  await p.waitForTimeout(1500);await p.click('#haberBtn');await p.waitForTimeout(1200);const m=((await gon(p)).at(-1)||{}).text||'';const ids=(m.split(' #h ')[1]||'').split(' ');
  ok(Buffer.byteLength(m)<=4096&&/\+\d+ cevap daha \(oku ile\) #h /.test(m),'uzun mesaj 4 KiB içinde, kırpılınca "+N cevap daha": '+Buffer.byteLength(m)+' bayt');
  const ug=await p.evaluate(()=>[...window.__veri.keys()].filter(k=>/^defter\/UG-/.test(k)).length);
  ok(ids.length===ug&&ids.every(x=>/^UG-\w+=[0-9a-f]{8}$/.test(x)),'#h bloğu bütün cevapları taşır ('+ids.length+'/'+ug+')');
  await c.close()}
// ── 17) tabansız sayfa canlı maddeyi uygulamaz, rozeti gösterir
{const [c,p]=await yeni(1280,{__defter:'d70b'},'d70b/');
  await dis(p,'ajan/canli',{taban:tabanD70,surum:1,at:new Date().toISOString(),items:[{id:'K9',priority:1,type:'info',title:'ⓘ Yeni',why:'x'}],sil:[],islendi:{},rozet:{durum:'okudu',bekleyen:[],at:new Date().toISOString()}});await p.waitForTimeout(400);
  ok(!(await p.$('.card[data-id="K9"]'))&&await p.$eval('#ajanRozet',e=>!e.hidden),'D.taban yoksa canlı madde uygulanmaz, rozet görünür');await c.close()}
await b.close();console.log('test70: '+gec+' geçti, '+kal+' kaldı')})();
