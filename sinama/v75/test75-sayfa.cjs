// test-75.sh sayfa kısmı. node test75-sayfa.cjs <playwright-core> <chrome> <sayfa.html>
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:C,args:['--disable-features=BackForwardCache']});const h=[],r={};
const ac=async o=>{const c=await b.newContext(o);for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,'..','v70',f)});
  await c.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{const m=document.createElement('meta');m.name='viewport';m.content='width=device-width, initial-scale=1';document.head.appendChild(m)}));
  const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>h.push(e.message));await p.goto('file://'+H);await p.waitForTimeout(1000);return p};
const kutu=(p,s)=>p.$eval(s,e=>{const q=e.getBoundingClientRect();return {l:q.left,t:q.top,w:q.width,h:q.height,b:q.bottom,r:q.right}});
const bek=(p,n=300)=>p.waitForTimeout(n);const pano='#open .sag-pano .card';const pid=p=>p.$eval(pano,e=>e.dataset.id).catch(()=>null);
async function masaustu(){const p=await ac({viewport:{width:1280,height:820}});
  r.iki=await p.evaluate(()=>document.body.classList.contains('iki-sutun'));r.ilkSecili=await pid(p);
  const sol=await kutu(p,'.satir-yer'),sag=await kutu(p,pano);r.yanyana=sag.l>=sol.r&&sag.w>sol.w;
  r.satirAlt=await p.$eval('.card.kisa[data-id="K2"] .satir-alt',e=>e.textContent);r.baslikBir=await p.$eval('#brandAd',e=>getComputedStyle(e).opacity);
  r.haberBos=await p.$eval('#haberBtn',e=>e.classList.contains('bos'));
  await p.click('.card.kisa[data-id="K3"] .kisa-bas');await bek(p);r.tikla=await pid(p);r.tekSecili=await p.$$eval('.satir-yer',a=>a.length)+'/'+await p.$$eval(pano,a=>a.length);
  await p.click(pano+' .opts label:nth-child(2)');await bek(p,200);r.satirSecim=await p.$eval('.satir-yer .satir-alt',e=>e.textContent);
  await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await bek(p,400);const s2=await kutu(p,pano);r.yapisik=s2.t>=0&&s2.t<140;r.ustteAd=await p.$eval('#brandAd',e=>getComputedStyle(e).opacity);
  await p.evaluate(()=>scrollTo(0,0));await p.click('[data-done="K3"]');await bek(p,500);r.sonraki=await pid(p);r.haberSay=await p.$eval('#haberBtn',e=>e.dataset.say);
  // yazarken ajan yazarsa not, imleç ve kart yerinde kalır
  await p.click('#note-K4');await p.fill('#note-K4','yarım cümle');await p.evaluate(()=>{const t=document.getElementById('note-K4');t.setSelectionRange(2,5)});
  await p.evaluate(()=>{window.__dis('ajan/canli',{taban:JSON.parse(document.getElementById('defter').textContent).taban,surum:1,at:new Date().toISOString(),items:[{id:'K99',priority:2,type:'design',title:'✎ Yeni soru',why:'x',options:[{v:'a',t:'A'},{v:'b',t:'B'}],recv:'a'}]})});await bek(p,500);
  r.canli=await p.evaluate(()=>{const t=document.activeElement;return [!!document.querySelector('#open .card[data-id="K99"]'),t.id,t.value,t.selectionStart,t.selectionEnd,document.querySelectorAll('.sag-pano').length]});
  await p.evaluate(()=>{const t=document.getElementById('note-K4');t.value='';t.dispatchEvent(new Event('input',{bubbles:true}));t.blur()});await bek(p,900);
  await p.keyboard.press('j');await bek(p,200);const j1=await pid(p);await p.keyboard.press('j');await bek(p,200);r.jk=[j1,await pid(p)];await p.keyboard.press('k');await bek(p,200);r.jk.push(await pid(p));
  await p.evaluate(()=>{location.hash='K7'});await bek(p,700);r.hash=await pid(p);
  // sürükleme: K8 satırı K5'in üstüne
  await p.evaluate(()=>scrollTo(0,0));await p.hover('.card.kisa[data-id="K8"]');const d=await kutu(p,'.card.kisa[data-id="K8"] .drag'),u=await kutu(p,'.card.kisa[data-id="K5"]');await p.mouse.move(d.l+d.w/2,d.t+d.h/2);await p.mouse.down();await p.mouse.move(u.l+60,u.t+20,{steps:6});await p.mouse.move(u.l+60,u.t+6,{steps:3});await p.mouse.up();await bek(p,400);
  r.surukle=await p.$$eval('#open .card',a=>{const l=a.map(e=>e.dataset.id);return l.indexOf('K8')<l.indexOf('K5')});
  r.yatay=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await p.evaluate(()=>dispatchEvent(new Event('beforeprint')));await bek(p,200);r.yazdir=await p.evaluate(()=>[document.querySelectorAll('.sag-pano').length,document.querySelectorAll('#open .card.kisa').length]);await p.evaluate(()=>dispatchEvent(new Event('afterprint')));await bek(p,200);
  await p.setViewportSize({width:1000,height:800});await bek(p,600);r.daral=await p.evaluate(()=>[document.body.classList.contains('iki-sutun'),document.querySelectorAll('.sag-pano').length]);await p.setViewportSize({width:1280,height:820});await bek(p,600);
  await p.evaluate(()=>{const x=document.querySelector('[data-ayar="ikiSutun"]');x.checked=false;x.dispatchEvent(new Event('change',{bubbles:true}))});await bek(p,500);r.kapaliAyar=await p.evaluate(()=>document.body.classList.contains('iki-sutun'))}
async function telefon(){const p=await ac({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  r.telTek=await p.evaluate(()=>!document.body.classList.contains('iki-sutun'));r.telHaber=await p.$eval('#haberBtn',e=>getComputedStyle(e).display);
  r.dok=await p.$$eval('#dok button',a=>a.filter(e=>e.checkVisibility()).map(e=>e.textContent||e.ariaLabel));await p.click('#cevaplaBtn');await bek(p,500);
  const bu=()=>p.$eval('.card.odak-bu',e=>e.dataset.id).catch(()=>null);const ilk=await bu();
  const f=await kutu(p,'.card.odak-bu .not-tamam');r.basparmak=f.b>844-70&&f.b<=844&&f.h>=44&&f.w>=84;r.etiket=[await p.$eval('.card.odak-bu .not-tamam',e=>e.textContent)];
  // acil karar şıksız geçmez
  await p.$eval('.card.odak-bu [data-done]',e=>e.click());await bek(p,300);r.acilDurur=await bu()===ilk&&ilk==='K1';
  await p.click('.card.odak-bu .opts label:nth-child(1)');r.etiket.push(await p.$eval('.card.odak-bu .not-tamam',e=>e.textContent));await p.click('.card.odak-bu .not-tamam');await bek(p,500);r.gecti=await bu();r.sayac=await p.$eval('#odakSayac',e=>e.textContent);
  const gez=[];for(let i=0;i<40;i++){const x=await bu();if(!x)break;gez.push(x);await p.click('[data-odak="1"]');await bek(p,90)}r.gez=gez;
  r.gonder=await p.$eval('.gonder',e=>e.querySelector('h2').textContent+'|'+e.querySelectorAll('li').length+'|'+e.querySelector('p').textContent);
  await p.click('[data-degistir="K1"]');await bek(p,500);r.degistir=await bu();r.degistirAcik=await p.evaluate(()=>!!document.querySelector('.card.odak-bu [data-done="K1"]'));
  await p.click('.card.odak-bu .opts label:nth-child(2)');await p.click('.card.odak-bu .not-tamam');await bek(p,400);
  await p.reload();await bek(p,1000);r.yenile=await p.evaluate(()=>[document.body.classList.contains('odak-kip'),!document.getElementById('akisUst').hidden]);
  for(let i=0;i<40;i++){if(!await bu())break;await p.click('[data-odak="1"]');await bek(p,60)}
  await p.click('[data-haber-ver]');await bek(p,300);await p.click('#gonderClaude');await bek(p,900);r.haber=(await p.evaluate(()=>(window.__gonderim.at(-1)||{}).text||'')).slice(0,60);r.gitti=await p.$eval('.gonder h2',e=>e.textContent);
  await p.click('[data-odak="cik"]');await bek(p,400);r.cik=await p.evaluate(()=>!document.body.classList.contains('odak-kip')&&!document.querySelector('.gonder')&&document.querySelectorAll('#open .card').length>5);
  r.telYatay=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)}
async function ipad(){const p=await ac({viewport:{width:1180,height:820},hasTouch:true,isMobile:true});r.ipadTek=await p.evaluate(()=>!document.body.classList.contains('iki-sutun'));
  await p.click('#cevaplaBtn');await bek(p,400);const f=await kutu(p,'.card.odak-bu .not-tamam');r.ipadOrta=Math.abs(f.r-970)<=4}
const canli=(p,x)=>p.evaluate(x=>window.__dis('ajan/canli',Object.assign({taban:JSON.parse(document.getElementById('defter').textContent).taban,surum:Date.now()%1e6,at:new Date().toISOString(),items:[]},x)),x);
const acilMadde={id:'K0',priority:1,type:'design',title:'✎ Acil soru',why:'x',options:[{v:'a',t:'A'},{v:'b',t:'B'}],recv:'a'};
// inceleme bulguları, telefon
async function bulguTel(){const p=await ac({viewport:{width:390,height:600},hasTouch:true,isMobile:true});const bu=()=>p.$$eval('.card.odak-bu',a=>a.map(e=>e.dataset.id).join());
  await p.click('#cevaplaBtn');await bek(p,400);await p.click('[data-odak="1"]');await bek(p,300);const once=await bu();
  await p.fill('.card.odak-bu textarea[data-note]','yazıyorum');await canli(p,{items:[acilMadde]});await bek(p,400);const yazarken=await bu();await p.evaluate(()=>document.activeElement.blur());await bek(p,900);
  r.akisSabit=[once,yazarken,await bu(),await p.$$eval('#open .card[data-id="K0"]',a=>a.length)];
  // uzun kartta tamamlayınca sıradaki başlık görünür
  await p.addStyleTag({content:'.card.odak-bu .opts label{min-height:260px!important}'});await p.click('.card.odak-bu .opts label:nth-child(1)');await p.evaluate(()=>scrollTo(0,900));await bek(p,700);await p.click('.card.odak-bu .not-tamam');await bek(p,700);
  r.basta=await p.evaluate(()=>[scrollY,document.querySelector('.card.odak-bu h3').getBoundingClientRect().top>0]);
  // geri al: akışta o maddeye döner
  const son=await bu();await p.click('[data-geri-al]');await bek(p,400);r.geriAl=[son,await bu()];
  // akıştan Bitti'ye geçince sekmeler görünür
  await p.click('.card.odak-bu .not-tamam');await bek(p,400);await p.evaluate(()=>document.querySelector('#tabDone').click());await bek(p,300);r.bittiyeGec=await p.evaluate(()=>[document.querySelector('.tabs').checkVisibility(),!document.getElementById('panelDone').hidden,getComputedStyle(document.getElementById('haberBtn')).display!=='none']);
  await p.evaluate(()=>window.__veri.size);await p.click('#tabOpen');await bek(p,300);
  // küçültülmüş madde akışta kaybolmaz
  await p.evaluate(()=>{const b=document.querySelector('#open .card.kisa [data-kisa-ac]');b.click()});await bek(p,400);const kid=await p.evaluate(()=>{const b=document.querySelector('#open .card.odak-bu [data-min]');const id=b.dataset.min;b.click();return id});await bek(p,400);
  r.kucultulen=await p.evaluate(id=>!!document.querySelector('#open .card[data-id="'+id+'"]:not(.min)'),kid)}
// inceleme bulguları, masaüstü
async function bulguMas(){const p=await ac({viewport:{width:1280,height:700}});
  await p.click('.card.kisa[data-id="K5"] .kisa-bas');await bek(p,200);await p.click(pano+' details.daha summary');await p.click(pano+' [data-hz="soru"]');await bek(p,150);await p.fill(pano+' [data-soru-gir]','yarım soru');
  await p.click('.card.kisa[data-id="K6"] .kisa-bas');await bek(p,200);await p.click('.card.kisa[data-id="K5"] .kisa-bas');await bek(p,200);r.taslak=await p.$eval(pano+' [data-soru-gir]',e=>[e.value,e.checkVisibility()]);
  await p.click(pano+' [data-soru-kaydet]');await bek(p,300);r.taslakSil=await p.$eval(pano+' [data-soru-gir]',e=>e.value);
  // rapor okurken gelen canlı belge okuma yerini bozmaz
  await p.click('.card.kisa[data-id="R1"] .kisa-bas');await bek(p,200);await p.evaluate(()=>{const b=document.querySelector('.sag-pano [data-devam]');if(b)b.click()});await bek(p,300);await p.$eval(pano,e=>{e.scrollTop=300});await canli(p,{items:[acilMadde]});await bek(p,500);r.okumaYeri=await p.$eval(pano,e=>[e.dataset.id,e.scrollTop]);
  // ajana yaz: tek kutu, ilk satır başlık; yaprak kapanır, odak düğmeye döner; Esc yazıyı silmez
  await p.click('#ekleBtn');await p.keyboard.type('Başlık satırı\nayrıntı');await p.keyboard.press('Escape');await bek(p,100);const kapandi=await p.evaluate(()=>[document.getElementById('ekleOrtu').hidden,document.activeElement.id,document.getElementById('addTitle').value.length>5]);await p.click('#ekleBtn');await p.click('#addBtn');await bek(p,900);
  r.ekle=[kapandi,await p.evaluate(()=>[...window.__veri].filter(([k])=>k.startsWith('defter/UG-')).map(([,v])=>v.title+'|'+v.body)),await p.evaluate(()=>document.getElementById('ekleOrtu').hidden)];
  // j ile inince seçili satır ekranda; ardından tıkla ve rakamla seç
  await p.evaluate(()=>scrollTo(0,0));await bek(p,700);for(let i=0;i<18;i++){await p.keyboard.press('j');await bek(p,30)}await bek(p,300);r.jEkranda=await p.$eval('.satir-yer',e=>{const q=e.getBoundingClientRect();return q.top>=0&&q.bottom<=innerHeight+1});
  await p.click('.card.kisa[data-id="K12"] .kisa-bas');await bek(p,200);r.odakSatir=await p.evaluate(()=>!!document.activeElement.closest('.satir-yer'));await p.keyboard.press('2');await bek(p,300);r.rakam=await p.evaluate(()=>[document.querySelector('.sag-pano .card').dataset.id,document.querySelectorAll('.sag-pano .opts input')[1].checked]);
  // tamamla, geri al: aynı madde seçili
  await p.click('[data-done="K12"]');await bek(p,300);await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('Control+z');await bek(p,400);r.geriSec=await pid(p);
  // yazarken ajan maddeyi kapatırsa ikinci pano üstüne binmez
  await p.click('.card.kisa[data-id="K3"] .kisa-bas');await bek(p,200);await p.fill('#note-K3','yazıyorum');await canli(p,{sil:['K3']});await bek(p,500);r.kapanan=await p.evaluate(()=>[document.querySelectorAll('.sag-pano').length,document.activeElement.id])}
await Promise.all([masaustu(),telefon(),ipad(),bulguTel(),bulguMas()].map(x=>x.catch(e=>h.push(String(e.message).slice(0,300)+(e.stack||'').match(/sayfa\.cjs:\d+:\d+/g)))));
r.hata=h;console.log(JSON.stringify(r));await b.close()})();
