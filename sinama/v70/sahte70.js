// sürüm 70 sahte platformu: sahte38 + sahte54 üstüne yüklenir. db (belge dinleme, where sorgusu, yavaş ve bozuk yazma), comments (sendToClaude kaydı)
(()=>{const eski=window.claude.use;const veri=new Map(),kdin=new Map(),bdin=new Map();window.__veri=veri;window.__yazilar=[];window.__haber=[];window.__gonderim=[];
const kopya=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const bsnap=p=>({id:p.split('/').pop(),exists:veri.has(p),data:()=>kopya(veri.get(p)),metadata:{fromCache:false,hasPendingWrites:false}});
const ksnap=(c,f)=>({docs:[...veri].filter(([k,v])=>k.startsWith(c+'/')&&k.split('/').length===2&&(!f||f.every(([a,o,d])=>o==='=='?v[a]===d:true))).map(([k,v])=>({id:k.split('/')[1],exists:true,data:()=>kopya(v)})),metadata:{fromCache:false}});
const bildir=p=>{const c=p.split('/')[0];(kdin.get(c)||[]).forEach(f=>setTimeout(()=>f(ksnap(c)),5));(bdin.get(p)||[]).forEach(f=>setTimeout(()=>f(bsnap(p)),5))};
const bekle=p=>{const y=window.__yavas;return y&&new RegExp(y.desen||'.').test(p)?new Promise(r=>setTimeout(r,y.ms||1000)):Promise.resolve()};
const hata=p=>{const h=window.__yazHata;if(h&&new RegExp(h.desen||'.').test(p)&&h.kalan>0){h.kalan--;h.say=(h.say||0)+1;return true}return false};
const yaz=async(p,tur,v)=>{await bekle(p);if(hata(p)){window.__yazilar.push({yol:p,tur,hata:true,t:Date.now()});const e=new Error('unavailable');e.code='unavailable';throw e}
  if(tur==='set')veri.set(p,kopya(v));else if(tur==='update'){if(!veri.has(p)){const e=new Error('yok');e.code='invalid_argument';throw e}veri.set(p,Object.assign({},veri.get(p),kopya(v)))}else veri.delete(p);
  window.__yazilar.push({yol:p,tur,t:Date.now(),veri:kopya(v)});bildir(p)};
const doc=p=>({id:p.split('/').pop(),path:p,get:async()=>bsnap(p),set:v=>yaz(p,'set',v),update:v=>yaz(p,'update',v),delete:()=>yaz(p,'delete'),
  onSnapshot:(f,h)=>{bdin.set(p,(bdin.get(p)||[]).concat(f));setTimeout(()=>f(bsnap(p)),5);return ()=>{}}});
const sorgu=(c,f)=>({where:(a,o,d)=>sorgu(c,f.concat([[a,o,d]])),get:async()=>ksnap(c,f),onSnapshot:(g,h)=>{kdin.set(c,(kdin.get(c)||[]).concat(g));setTimeout(()=>g(ksnap(c)),5);return ()=>{}}});
const db={doc,collection:c=>Object.assign(sorgu(c,[]),{doc:k=>doc(c+'/'+k)})};
// ajanın dışarıdan yazması (ArtifactData gibi): dinleyenlere gider
window.__dis=(p,v)=>{if(v===null)veri.delete(p);else veri.set(p,kopya(v));bildir(p)};
const comments={canSendToClaude:async()=>window.__claude||'available',anchorFor:async el=>({path:(el&&el.dataset&&el.dataset.id)||(el&&el.id)||'x',x:0,y:0}),
  sendToClaude:async t=>{if(window.__claude&&window.__claude!=='available'){const e=new Error('x');e.code='claude_unavailable';throw e}window.__haber.push(t.text);window.__gonderim.push({text:t.text,anchor:t.anchor,t:Date.now()});return {threadId:'t',commentId:'c'}}};
window.claude={use:async x=>x==='db'?(window.__dbYok?null:db):(x==='comments'?(window.__yorumYok?null:comments):eski(x))};})();
