// test-75.sh sayfa kısmı. node test75-sayfa.cjs <playwright-core> <chrome> <sayfa.html>
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:C});const h=[],r={};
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
  r.ozet=await p.$eval('.bugun-ozet',e=>e.textContent);await p.click('.bugun-basla');await bek(p,500);
  const bu=()=>p.$eval('.card.odak-bu',e=>e.dataset.id).catch(()=>null);const ilk=await bu();
  const f=await kutu(p,'.card.odak-bu .foot .btn');r.basparmak=f.b>844-70&&f.b<=844&&f.h>=44&&f.w>180;
  // acil karar şıksız geçmez
  await p.click('.card.odak-bu [data-done]');await bek(p,300);r.acilDurur=await bu()===ilk&&ilk==='K1';
  await p.click('.card.odak-bu .opts label:nth-child(1)');await p.click('.card.odak-bu [data-done]');await bek(p,500);r.gecti=await bu();r.sayac=await p.$eval('#odakSayac',e=>e.textContent);
  const gez=[];for(let i=0;i<40;i++){const x=await bu();if(!x)break;gez.push(x);await p.click('[data-odak="1"]');await bek(p,90)}r.gez=gez;
  r.gonder=await p.$eval('.gonder',e=>e.querySelector('h2').textContent+'|'+e.querySelectorAll('li').length+'|'+e.querySelector('p').textContent);
  await p.click('[data-degistir="K1"]');await bek(p,500);r.degistir=await bu();r.degistirAcik=await p.evaluate(()=>!!document.querySelector('.card.odak-bu [data-done="K1"]'));
  await p.click('.card.odak-bu .opts label:nth-child(2)');await p.click('.card.odak-bu [data-done]');await bek(p,400);
  await p.reload();await bek(p,1000);r.yenile=await p.evaluate(()=>[document.body.classList.contains('odak-kip'),!document.getElementById('akisUst').hidden]);
  for(let i=0;i<40;i++){if(!await bu())break;await p.click('[data-odak="1"]');await bek(p,60)}
  await p.click('[data-haber-ver]');await bek(p,900);r.haber=(await p.evaluate(()=>(window.__gonderim.at(-1)||{}).text||'')).slice(0,60);r.gitti=await p.$eval('.gonder h2',e=>e.textContent);
  await p.click('[data-akis-cik]');await bek(p,400);r.cik=await p.evaluate(()=>!document.body.classList.contains('odak-kip')&&!document.querySelector('.gonder')&&document.querySelectorAll('#open .card').length>5);
  r.telYatay=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)}
async function ipad(){const p=await ac({viewport:{width:1180,height:820},hasTouch:true,isMobile:true});r.ipadTek=await p.evaluate(()=>!document.body.classList.contains('iki-sutun'));
  await p.click('.bugun-basla');await bek(p,400);const f=await kutu(p,'.card.odak-bu .foot .btn');r.ipadOrta=Math.abs(f.l+f.w/2-590)<3}
await Promise.all([masaustu(),telefon(),ipad()].map(x=>x.catch(e=>h.push(String(e.message).slice(0,300)+(e.stack||'').match(/sayfa\.cjs:\d+:\d+/g)))));
r.hata=h;console.log(JSON.stringify(r));await b.close()})();
