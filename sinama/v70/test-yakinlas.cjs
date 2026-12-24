// Telefonda yakınlaştırma: görüntüleyicide iki parmak yalnız görseli büyütür, sayfa büyümez; kartlarda sayfa yakınlaştırması serbest.
// Çalıştır: node test-yakinlas.cjs <playwright-core klasoru> <chrome> <sayfa.html>
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:C});const r={};
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,f)});
  const p=await c.newPage();const h=[];p.on('pageerror',e=>h.push(e.message));await p.goto('file://'+H);await p.waitForTimeout(1200);
  r.kart=await p.$eval('#open .card',e=>getComputedStyle(e).touchAction);
  await p.evaluate(()=>{const b=document.getElementById('haberBtn');if(b){b.hidden=false;b.classList.remove('bos');document.getElementById('dok').classList.add('gonderir')}});   // 75: cevap yokken düğme zaten görünmez
  r.dok=await p.$eval('#dok',e=>{const q=e.getBoundingClientRect();return [getComputedStyle(e).position,Math.round(q.left),Math.round(q.right),Math.round(innerHeight-q.bottom),[...e.children].every(b=>b.getBoundingClientRect().height>=48)]});r.altBosluk=await p.evaluate(()=>parseFloat(getComputedStyle(document.body).paddingBottom));
  await p.evaluate(()=>window.scrollBy(0,400));await p.waitForTimeout(150);r.kayinca=await p.$eval('#haberBtn',e=>e.getBoundingClientRect().bottom<=innerHeight);
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(200);
  await p.click('[data-ek-ac]');await p.waitForTimeout(800);
  r.acik=await p.$eval('#tuval',e=>!e.hidden);r.tuval=await p.$eval('#tuval',e=>getComputedStyle(e).touchAction);
  const z0=await p.$eval('#zoomDeger',e=>e.textContent.trim());
  const s=await c.newCDPSession(p);const nok=(x1,x2)=>[{x:x1,y:420,id:1},{x:x2,y:440,id:2}];
  await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:nok(170,220)});
  for(let i=1;i<=6;i++){await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:nok(170-i*15,220+i*15)});await p.waitForTimeout(30)}
  await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(300);
  r.z0=z0;r.z1=await p.$eval('#zoomDeger',e=>e.textContent.trim());
  r.sayfaOlcek=await p.evaluate(()=>window.visualViewport?visualViewport.scale:1);
  r.cizgi=await p.evaluate(()=>document.querySelectorAll('#igneListe li').length);
  r.hata=h;console.log(JSON.stringify(r));await b.close()})();
