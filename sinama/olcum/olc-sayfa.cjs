// Ölçüm: sayfanın telefon, iPad ve masaüstündeki sayıları. node olc-sayfa.cjs <playwright-core> <chrome> <sayfa.html>
const [T,C,H]=process.argv.slice(2);const {chromium}=require(T+'/node_modules/playwright-core');const path=require('path');
const med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
(async()=>{const b=await chromium.launch({executablePath:C,args:['--enable-precise-memory-info']});const out={};
const cihaz=[['telefon',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}],['ipad',{viewport:{width:820,height:1180},hasTouch:true,isMobile:true}],['masaüstü',{viewport:{width:1280,height:900}}]];
for(const [ad,o] of cihaz){const r={},ilk=[],sec=[];
 for(let k=0;k<3;k++){const c=await b.newContext(o);for(const f of ['sahte-taban.js','sahte70.js'])await c.addInitScript({path:path.join(__dirname,'..','v70',f)});
  await c.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const m=document.createElement('meta');m.name='viewport';m.content='width=device-width, initial-scale=1';document.head.appendChild(m)});
    new MutationObserver((l,ob)=>{if(document.querySelector('#open .card')){window.__ilk=performance.now();ob.disconnect()}}).observe(document,{childList:true,subtree:true})});
  const p=await c.newPage();await p.goto('file://'+H);await p.waitForTimeout(1500);ilk.push(await p.evaluate(()=>window.__ilk||-1));
  if(k===0){Object.assign(r,await p.evaluate((dokun)=>{const g=e=>(e.checkVisibility?e.checkVisibility({checkVisibilityCSS:true,contentVisibilityAuto:true}):e.offsetParent!==null)&&e.getBoundingClientRect().width>0;const dug=[...document.querySelectorAll('button,a,summary,input,label')].filter(g);
    const sin=dokun?44:24;const ilkK=document.querySelector('#open .card');
    return {"DOM düğümü":document.getElementsByTagName('*').length,"görünen düğme":dug.length,["küçük hedef (<"+sin+"px)"]:dug.filter(e=>{const q=e.getBoundingClientRect();return q.width<sin||q.height<sin}).length,
     "sayfa yüksekliği px":document.documentElement.scrollHeight,"ilk kartın yeri px":ilkK?Math.round(ilkK.getBoundingClientRect().top+scrollY):-1,
     "ilk ekranda kart":[...document.querySelectorAll('#open .card')].filter(e=>e.getBoundingClientRect().top<innerHeight).length,
     "JS belleği MB":performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):-1}},!!o.hasTouch))}
  if(k===0){await p.reload();await p.waitForTimeout(1200);Object.assign(r,await p.evaluate(()=>{const ilkK=document.querySelector('#open .card');return {"ikinci açılış: ilk kartın yeri px":ilkK?Math.round(ilkK.getBoundingClientRect().top+scrollY):-1,"ikinci açılış: ilk ekranda kart":[...document.querySelectorAll('#open .card')].filter(e=>e.getBoundingClientRect().top<innerHeight).length}}))}
  const t=await p.evaluate(async()=>{for(let i=0;i<12&&!document.querySelector('#open .card .opts label:nth-child(2)');i++){const kb=document.querySelector('#open .card.kisa [data-kisa-ac]');if(!kb)break;kb.click();await new Promise(r=>setTimeout(r,150))}const l=document.querySelector('#open .card .opts label:nth-child(2)');if(!l)return -1;const t0=performance.now();l.click();return performance.now()-t0});
  sec.push(t);await c.close()}
 r["ilk kart ms"]=Math.round(med(ilk));r["seçim JS ms"]=+med(sec).toFixed(1);out[ad]=r}
console.log(JSON.stringify(out));await b.close()})();
