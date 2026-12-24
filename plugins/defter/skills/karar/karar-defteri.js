(async function(){
  // maddeler veri.json'dan; sayfada gömülü kopya da var (uretildi damgalı). veri.json yayına gitmediyse ya da
  // sayfadan eskiyse gömülü kopya gösterilir: ajan dosyayı unutsa da kullanıcı eski listeyi görmez
  const D=await (async()=>{const ic=JSON.parse(document.getElementById('defter').textContent);if(!ic.veri)return ic;
    const gomulu=Array.isArray(ic.items)&&!!ic.uretildi;
    try{const r=await fetch(ic.veri+(ic.veri.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'});if(r.ok){const d=await r.json();if(d&&Array.isArray(d.items)&&(!gomulu||String(d.uretildi||'')>=ic.uretildi))return Object.assign({},d,{id:ic.id||d.id})}}catch(e){}
    if(gomulu)return ic;
    return Object.assign({items:[]},ic,{_veriYok:true})})();
  // şık başka adla yazılmışsa (text, label, ad; ya da düz metin) yine görünsün; öneri yalnız harfse şıkkın adı yazılsın
  const harfV=i=>String.fromCharCode(97+i);
  function sikNormalle(it){if(!it||!Array.isArray(it.options))return;
    it.options=it.options.map((o,i)=>{if(o===null||o===undefined)return {v:harfV(i),t:''};if(typeof o!=='object')return {v:harfV(i),t:String(o)};
      const v=[o.v,o.id,o.value,o.key,o.deger].find(x=>x!==undefined&&x!==null&&x!=='');const t=[o.t,o.text,o.label,o.ad,o.baslik,o.title,o.name,o.secenek].find(x=>typeof x==='string'&&x.trim());
      const d=[o.d,o.desc,o.description,o.aciklama].find(x=>typeof x==='string'&&x.trim());
      return Object.assign({},o,{v:v!==undefined?String(v):harfV(i),t:t||''},d?{d}:{})});
    const sec=it.options.find(o=>String(it.rec||'').trim().toLowerCase()===String(o.v).toLowerCase());if(sec&&sec.t)it.rec=sec.t}
  // 70: form maddesinin alanları da aynı şık biçimine girer (her alan ayrı cevap belgesi)
  function maddeNormalle(it){if(!it||typeof it!=='object')return it;sikNormalle(it);if(Array.isArray(it.alanlar))it.alanlar=it.alanlar.filter(a=>a&&a.id).map(a=>{a=Object.assign({},a);sikNormalle(a);return a});return it}
  (Array.isArray(D.items)?D.items:[]).forEach(maddeNormalle);
  const P={1:'Acil',2:'Önemli',3:'Sonra'};
  const oncelikAd=k=>P[k], baslikKisa=()=>D.title.split(';')[0];   // şablon metninde büyük harfle başlayan yer tutucu yok: Dizin tarayıcısı onu ortam değişkeni sanıyor
  const FT={all:'Hepsi',design:'Karar',tech:'Teknik',info:'Bilgi',report:'Rapor',task:'Görev'};
  const state={}; let lastOpen=[]; let prevOpen=[]; let db=null, filter='all', onlyUrgent=false; const timers=new Map(); const pins={};
  const $=id=>document.getElementById(id);
  // ── tema
  let skin=null; try{skin=localStorage.getItem('kd-skin')}catch(e){}
  if(!skin) skin=(document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches))?'kulis':'atolye';
  function applySkin(){document.body.dataset.skin=skin;$('swBtn').setAttribute('aria-pressed',skin==='kulis')}
  applySkin();
  const FS=[15,17,19];let fs=15;try{fs=+localStorage.getItem('kd-fs')||15}catch(e){}
  const applyFs=()=>{document.body.style.setProperty('--fs',fs+'px');document.body.style.setProperty('--b',fs/15);if(fs===15)delete document.body.dataset.punto;else document.body.dataset.punto=fs;$('fsBtn').textContent='Aa '+fs};applyFs();
  $('fsBtn').addEventListener('click',()=>{fs=FS[(FS.indexOf(fs)+1)%FS.length];try{localStorage.setItem('kd-fs',fs)}catch(e){};applyFs()});
  $('swBtn').addEventListener('click',()=>{skin=skin==='kulis'?'atolye':'kulis';try{localStorage.setItem('kd-skin',skin)}catch(_){};applySkin()});
  // ── başlık
  document.title=D.title; $('brandAd').textContent=D.title.split(/[—;]/)[0].trim();
  if(window.IntersectionObserver)new IntersectionObserver(l=>document.body.classList.toggle('baslik-ustte',!l[0].isIntersecting)).observe($('title'));else document.body.classList.add('baslik-ustte');
  $('title').textContent=D.title; $('purpose').textContent=D.purpose; $('agent').textContent=D.agent; $('date').textContent=D.date;
  // ── süzgeç
  $('filters').innerHTML=Object.entries(FT).map(([v,t])=>`<button class="chip" data-f="${v}" aria-pressed="${v==='all'}">${t}</button>`).join('');
  $('onlyUrgent').title='Yalnız iş durduran maddeleri göster';
  $('filters').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;filter=b.dataset.f;[...$('filters').children].forEach(c=>c.setAttribute('aria-pressed',c.dataset.f===filter));render()});
  $('onlyUrgent').addEventListener('click',()=>{onlyUrgent=!onlyUrgent;$('onlyUrgent').setAttribute('aria-pressed',onlyUrgent);render()});
  // ── kayıt
  const key='kd-'+D.id;
  function loadLocal(){try{return JSON.parse(localStorage.getItem(key)||'{}')}catch(e){return {}}}
  function saveLocal(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch(e){return false}}
  let uyariSonu=0;
  let durumSaat=null;
  function setStatus(t,c){if(!t){if(Date.now()>uyariSonu)$('status').classList.remove('goster');return}if(t==='kaydediliyor…'||t==='kaydedildi')return; // her kayıtta bildirim çıkmaz; kartta "kaydedildi" yazar
    const sabit=t==='bağlı · otomatik kayıt'||t==='tarayıcı hafızası'||t==='…';const s=$('status');
    if(sabit){const b=$('baglanti');if(b){b.dataset.durum=t==='bağlı · otomatik kayıt'?'bagli':'yerel';b.title=t==='bağlı · otomatik kayıt'?'Bağlı; cevaplar otomatik kaydediliyor':'Bu görünümde cevaplar tarayıcıda'}return}
    const sure=c==='uyari'?6000:3200;if(c==='uyari'){uyariSonu=Date.now()+6000;c=''}
    s.textContent=t;s.className='status goster '+(c||'');clearTimeout(durumSaat);durumSaat=setTimeout(()=>s.classList.remove('goster'),sure)}
  const cizimOnbellek=new Map();
  // ── 70: cevap özeti (kur/ozet-ornekleri.json): FNV-1a 32 bit, UTF-8, sıralı anahtarlı boşluksuz JSON; Python aynısını hesaplar
  // ajanlar ve eski tur oneriyi 'Önerim:' ile yazmis olabilir; sayfa onu zaten basar
  // öneri şıklardan birinin adıysa kartta ayrıca yazılmaz (D192)
  function recSikta(it){const m=recMetin(it).trim().toLowerCase();return !!m&&(it.options||[]).some(o=>String(o.t||'').trim().toLowerCase()===m)}
  function recMetin(it){return window.String(it.rec||'').replace(/^\s*Önerim:\s*/i,'')}
  function ozetNesne(c){c=c||{};const o={},kirp=x=>String(x==null?'':x).trim();
    if(Array.isArray(c.choice)){if(c.choice.length)o.choice=c.choice.slice()}else if(c.choice!==undefined&&c.choice!==null&&c.choice!==''&&c.choice!==false)o.choice=c.choice;
    if(kirp(c.note))o.note=kirp(c.note);
    if(Array.isArray(c.steps)&&c.steps.some(Boolean))o.steps=c.steps.map(x=>!!x);
    const sq=(Array.isArray(c.sorular)?c.sorular:[]).map(x=>kirp(x&&typeof x==='object'?x.q:x)).filter(Boolean);if(sq.length)o.sorular=sq;
    if(kirp(c.ret))o.ret=kirp(c.ret);if(c.gereksiz)o.gereksiz=true;
    const ck=(Array.isArray(c.ciktilar)?c.ciktilar:[]).map(x=>String(x&&typeof x==='object'?(x.m==null?'':x.m):x));if(ck.length)o.ciktilar=ck;
    const nl=(Array.isArray(c.notlar)?c.notlar:[]).filter(x=>x&&kirp(x.not)).map(x=>({ad:x.ad,not:x.not}));if(nl.length)o.notlar=nl;
    if(c.done)o.done=true;return o}
  const sirali=x=>Array.isArray(x)?x.map(sirali):(x&&typeof x==='object'?Object.keys(x).sort().reduce((a,k)=>{a[k]=sirali(x[k]);return a},{}):x);
  function fnv1a(t){const b=new TextEncoder().encode(t);let h=0x811c9dc5;for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
  function cevapOzeti(c){return fnv1a(JSON.stringify(sirali(ozetNesne(c))))}
  // SN- ve UG- belgeleri: meta dışında bütün belge (Python belge_ozeti ile aynı)
  const BELGE_META=['updatedAt','createdAt','doneAt','islenmedi','ozet','yazanlar','kim','temizlendi'];
  function belgeOzeti(d){const x={};Object.keys(d||{}).forEach(k=>{if(!BELGE_META.includes(k)&&d[k]!==undefined)x[k]=d[k]});return fnv1a(JSON.stringify(sirali(x)))}
  // ozet sonu
  const BOS_OZET=cevapOzeti({});
  // sayfadaki cevabın özet girdisi: madde durumu, komut çıktıları ve dosya notları ajana giden biçimde
  const ozetGirdi=(id,d)=>Object.assign({},d,{ciktilar:ciktiListe(d||{}),notlar:/^(_|UG-|SN-)/.test(id)?[]:dosyaNotlari(id,d||{})});
  const guncelOzet=id=>cevapOzeti(ozetGirdi(id,state[id]||{}));
  async function cevapYaz(id,d,oz){
    // ajanın okuduğu ince belge: yalnız tamamlanmış maddeler, yalnız gereken alanlar
    const ref=db.doc('cevap/'+id);const sor=Array.isArray(d.sorular)?d.sorular:[];
    // açık maddedeki soru da ajana gider (acik:true); ajan cevaplar, madde açık kalır
    // tamamlanmamış maddeye yazılan not, seçim ya da dosya notu da gider (taslak:true): Kullanıcı yazdıysa ajan görür
    const ck=ciktiListe(d),ok=ortakListe(d);
    if(!d.done){const nl=dosyaNotlari(id,d),sec=Array.isArray(d.choice)?d.choice.length>0:!!d.choice,not=String(d.note||'').trim();
      if(!sor.length&&!not&&!sec&&!nl.length&&!ck.length){try{await ref.delete()}catch(e){}return}
      const c={q:d.q||'',acik:true,updatedAt:d.updatedAt||new Date().toISOString()};if(sor.length)c.sorular=sor;
      if(not||sec||nl.length||ck.length){c.taslak=true;if(not)c.note=d.note;if(sec){c.choice=d.choice;c.label=d.label||d.choice}if(nl.length)c.notlar=nl;if(ck.length)c.ciktilar=ck;if(ok.length)c.ortak=ok}
      c.islenmedi=true;c.ozet=oz;await ref.set(c);return}
    const c={q:d.q||'',doneAt:d.doneAt||'',updatedAt:d.updatedAt||new Date().toISOString()};   // updatedAt: ajan yalniz degisenleri sorgular
    ['sinif','ret','gerekce','kaynak','kesin','teyit'].forEach(k=>{if(d[k])c[k]=d[k]});if(d.gereksiz)c.gereksiz=true;if(sor.length)c.sorular=sor;
    {const it=D.items.find(x=>x.id===id);if(it&&it.acildi&&d.doneAt){const h=Math.round((new Date(d.doneAt)-acildiT(it))/36e5);if(h>=0)c.bekledi=h}}
    if(d.choice){c.choice=d.choice;c.label=d.label||d.choice}
    if(d.note)c.note=d.note;
    if(Array.isArray(d.steps)&&d.steps.some(Boolean))c.steps=d.steps.map(x=>!!x);
    if(Array.isArray(d.gorseller)&&d.gorseller.length)c.gorsel=d.gorseller.length;const nl=dosyaNotlari(id,d);if(nl.length)c.notlar=nl;
    if(ck.length)c.ciktilar=ck;if(ok.length)c.ortak=ok;
    c.islenmedi=true;c.ozet=oz;await ref.set(c);
  }
  // komut çıktısı: son 40 satır, en çok 3000 karakter (ajana birkaç yüz token)
  function ciktiListe(d){return Object.keys(d.ciktilar||{}).sort().map(n=>d.ciktilar[n]).filter(v=>v&&String(v.m||'').trim()).map(v=>{const m=String(v.m).replace(/\s+$/,'').split('\n').slice(-40).join('\n').slice(-3000);return v.k?{k:v.k,m}:{m}})}
  // ortak defter: birden çok kişi yazdıysa her birinin son sözü (ad değil, sahip ya da arkadaş)
  function ortakListe(d){const y=Object.entries(d.yazanlar||{});if(y.length<2)return [];
    return y.sort((a,b)=>String(a[1].at).localeCompare(String(b[1].at))).map(([k,v])=>Object.assign({kim:v.sahip?'sahip':'arkadas'},v.label?{label:v.label}:{},v.note?{note:v.note}:{},v.done?{done:true}:{}))}
  let ozetSaat=null;
  function ozetYaz(){clearTimeout(ozetSaat);ozetSaat=setTimeout(()=>{if(!db)return;
    const acik=D.items.filter(it=>!it.resolved&&!(state[it.id]||{}).done).length;
    const bitti=D.items.filter(it=>!it.resolved&&(state[it.id]||{}).done).length;
    const senden=Object.keys(state).filter(k=>k.startsWith('UG-')).length;
    const taslak=D.items.filter(it=>{const s=state[it.id]||{};return !it.resolved&&!s.done&&String(s.note||'').trim()}).length;
    db.doc('defter/_ozet').set({acik,bitti,senden,taslak,son:new Date().toISOString()}).catch(()=>{})},1500)}
  function zenginlestir(id){
    if(id.startsWith('_')||id.startsWith('UG-'))return;
    const it=D.items.find(x=>x.id===id)||alanBul(id),s=state[id];if(!it||!s)return;
    s.q=String(it.title).replace(/^[✎⚙ⓘ▤☐]\s*/,'').slice(0,90);
    if(s.choice&&secimEtiket(it,s.choice))s.label=secimEtiket(it,s.choice); else delete s.label;
    // notu kelimelerden sınıfla: ajan onay ve reti tek satır okur, gerisini tam okur
    const n=(s.note||'').trim().toLowerCase();
    const sf=!n?'':(/\?|ne demek|anlamadım|nedir/.test(n)?'soru':(/^(hayır|hayir|yok|olmasın|olmasin|yapma|istemiyorum)\b/.test(n)?'ret':(/^(tamam|okey|ok|evet|olur|onay|uygun|güzel|süper)\b/.test(n)&&n.length<40?'onay':'serbest')));
    const sf2=s.gereksiz?'gereksiz':(s.ret?'ret':sf);
    if(sf2)s.sinif=sf2;else delete s.sinif;
  }
  const temizlenen=new Set();   // plan kipi: sayfanın kendisinin temizlediği SN- belgeleri (ajana yeni iş gibi gitmez)
  async function persist(id){
    zenginlestir(id);
    // plan kipi: sayfanın temizlediği işlenmiş not işaretlidir; kullanıcı sonra yeni bir şey yazarsa işaret düşer
    if(id.startsWith('SN-')&&state[id]&&state[id].temizlendi&&!temizlenen.has(id)){const s2=Object.assign({},state[id]);delete s2.temizlendi;state[id]=s2}
    if(benimId&&!/^(_|UG-|SN-)/.test(id)&&state[id]){const s0=state[id],y=Object.assign({},s0.yazanlar),g={at:new Date().toISOString()};
      if(s0.label)g.label=s0.label;else if(s0.choice!==undefined&&s0.choice!==null&&s0.choice!=='')g.label=String(s0.choice);if(s0.note)g.note=s0.note;if(s0.done)g.done=true;if(benSahip)g.sahip=true;
      y[benimId]=g;state[id]=Object.assign({},s0,{yazanlar:y,kim:benimId})}
    const d=Object.assign({},state[id],{updatedAt:new Date().toISOString()});
    // 70: gelen kutusu: her yazışta islenmedi ve cevabın özeti (ajan zaman damgasıyla değil bunlarla süzer)
    const oz=id.startsWith('_')?null:cevapOzeti(ozetGirdi(id,d));if(oz){d.islenmedi=true;d.ozet=oz}
    state[id]=d;silinen.delete(id);haberSay();
    const yerelOk=saveLocal();
    const el=document.querySelector(`[data-saved="${id}"]`);
    if(db){setStatus('kaydediliyor…');
      // aynı belgeye bir yazma bitmeden ötekine geçilmez; Gönder bütün kuyruğun bitmesini bekler
      const onceki=yazKuyruk.get(id)||Promise.resolve();
      const is=onceki.then(()=>persistYaz(id,d,oz,el));yazKuyruk.set(id,is);is.then(()=>{if(yazKuyruk.get(id)===is)yazKuyruk.delete(id)});
      return is}
    else if(!yerelOk){setStatus('tarayıcıya sığmadı; görselleri azalt ya da kararları kopyala','');if(el)el.textContent='kaydedilemedi'}
    else{setStatus('tarayıcıya kaydedildi','ok');if(el)el.textContent='kaydedildi'}
    if(!$('tuval').hidden&&tv.id===id)$('tuvalKayit').textContent='kaydedildi';
    return yerelOk;
  }
  const yazKuyruk=new Map();
  async function persistYaz(id,d,oz,el){let basari=false;
    try{
        const yaz=Object.assign({},d);
        if(Array.isArray(yaz.gorseller)){
          // çizgiler ayrı koleksiyona: madde belgesi ince kalır, ajan okurken görmez
          yaz.gorseller=yaz.gorseller.map((g,i)=>{const {cizgiler,...kalan}=g;
            if(!id.startsWith('_')){const k='cizim/'+id+'-'+i,v=JSON.stringify(cizgiler||[]);
              if(cizimOnbellek.get(k)!==v){cizimOnbellek.set(k,v);db.doc(k).set({cizgiler:cizgiler||[]}).catch(()=>{})}}
            return kalan});
        }
        if(/^(UG-|SN-)/.test(id)){const bo=belgeOzeti(yaz);yaz.ozet=bo;yaz.islenmedi=!temizlenen.delete(id);if(state[id])state[id]=Object.assign({},state[id],{ozet:bo})}
        await db.doc('defter/'+id).set(yaz);
        if(!/^(_|UG-|SN-)/.test(id))await cevapYaz(id,d,oz);
        ozetYaz();
        if(bekleyenYaz.delete(id))bekleyenKaydet();
        
        basari=true;setStatus('kaydedildi','ok');const e2=document.querySelector(`[data-saved="${id}"]`)||el;if(e2)e2.textContent='kaydedildi'}catch(e){bekleyenYaz.add(id);bekleyenKaydet();setStatus('bağlantı yok; '+bekleyenYaz.size+' cevap bekliyor, bağlanınca gider','uyari');const e2=document.querySelector(`[data-saved="${id}"]`)||el;if(e2)e2.textContent='bekliyor'}
    if(!$('tuval').hidden&&tv.id===id)$('tuvalKayit').textContent=basari?'kaydedildi':'bekliyor';
    if(basari&&typeof durumIsaretleri==='function')durumIsaretleri();
    return basari;
  }
  // çevrimdışı: yazılamayan cevap tarayıcıda bekler, bağlantı gelince gider
  const bekleyenYaz=new Set((()=>{try{return JSON.parse(localStorage.getItem('kd-bekleyen-'+D.id)||'[]')}catch(e){return []}})());
  function bekleyenKaydet(){try{localStorage.setItem('kd-bekleyen-'+D.id,JSON.stringify([...bekleyenYaz]))}catch(e){}const b=$('baglanti');if(b&&bekleyenYaz.size){b.dataset.durum='yerel';b.title=bekleyenYaz.size+' cevap gönderilmeyi bekliyor'}}
  function bekleyenGonder(){if(!db||!bekleyenYaz.size||navigator.onLine===false)return;[...bekleyenYaz].forEach(id=>persist(id))}
  window.addEventListener('online',bekleyenGonder);setInterval(()=>{if(bekleyenYaz.size&&!document.hidden)bekleyenGonder()},20000);
  const sched=id=>{clearTimeout(timers.get(id));timers.set(id,setTimeout(()=>{timers.delete(id);persist(id)},700))};
  function bosalt(){[...timers.keys()].forEach(id=>{clearTimeout(timers.get(id));timers.delete(id);persist(id)})}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')bosalt()});
  window.addEventListener('pagehide',bosalt);
  // ── yardımcılar
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const kopyaSvg='<button type="button" class="kopyala" data-kopyala title="Kopyala" aria-label="Kopyala"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5"/><path d="M10.5 5.5V3.5a1.5 1.5 0 0 0-1.5-1.5H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2"/></svg></button>';
  async function kopyala(b){const h=b.previousElementSibling;const t=h?h.textContent:'';let ok=false;
    try{await navigator.clipboard.writeText(t);ok=true}catch(e){try{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove()}catch(_){}}
    b.classList.toggle('tamam',ok);setStatus(ok?'kopyalandı: '+(t.length>40?t.slice(0,40)+'…':t):'kopyalanamadı; elle seç','ok');setTimeout(()=>b.classList.remove('tamam'),1600)}
  // ```mesaj Site ajanına  -> gönderilecek mesaj kutusu (düz yazı, satır kaydırır, kopyala); ``` -> kod bloğu
  function kodBlok(satirlar,k){const ic=esc(satirlar.join('\n'));
    if(k&&k.tur==='mesaj')return '<div class="mesaj-bas">→ '+(k.hedef?inlTek(k.hedef):'Gönderilecek mesaj')+'</div><div class="kod-sar"><pre class="mesaj">'+ic+'</pre>'+kopyaSvg+'</div>';
    const etiket=k&&k.tur&&k.tur!=='kod'?k.tur:(KOMUT_RE.test(satirlar[0]||'')?'Komut':'Kod');
    return '<div class="komut-kutu"><div class="komut-bas"><span>'+esc(etiket)+'</span><button type="button" class="kopyala-yazi" data-kopyala-kutu title="Kopyala"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5"/><path d="M10.5 5.5V3.5a1.5 1.5 0 0 0-1.5-1.5H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2"/></svg>Kopyala</button></div><pre><code>'+ic+'</code></pre></div>'}
  // 52: komut ve yol tanıma: ajan özel sözdizimi yazmaz, sayfa kendisi tanır (token harcamaz)
  const KOMUT_ADLAR=['python3?','py','git','gh','claude','npm','npx','pnpm','yarn','node','pip3?','cd','ls','dir','mkdir','cp','mv','rm','code','docker','start','explorer'];   // indirme ve kabuk araçları bilerek yok: Dizin denetimi onları "indir ve çalıştır" sayıyor; o satırlar yine kutuda, "Kod" etiketiyle
  const KOMUT_RE0=new RegExp('^\\s*(\\$\\s*)?('+KOMUT_ADLAR.join('|')+')\\b','i'),KOMUT_PS=/^\s*\$[A-Za-z_]\w*\s*=|^\s*[A-Z][a-z]+-[A-Z][A-Za-z]+(\s|$)/,KOMUT_RE={test:s=>KOMUT_RE0.test(s)||KOMUT_PS.test(s)};   // PowerShell: $degisken = ..., Fiil-Ad
  // yol: sürücü harfiyle (C:\...) ya da ./ ~/ / ile başlar, / ile biter, uzantılı dosyayla biter ya da en az iki ayraç taşır ("ve/veya" yol sayılmaz)
  function yolMu(k){k=String(k).trim();if(!k||/^[a-z][a-z0-9+.-]*:\/\//i.test(k)||/[<>|*?"`]/.test(k))return false;
    if(/^[A-Za-z]:[\\\/]/.test(k))return true;
    if(/\s/.test(k)||!/[\/\\]/.test(k))return false;
    if(!/^(~[\/\\]|\.{1,2}[\/\\]|[\/\\])?[\w.\-@\u00c0-\u024f]+([\/\\][\w.\-@\u00c0-\u024f]*)+$/.test(k))return false;
    return /^(~|\.{1,2})?[\/\\]/.test(k)||/[\/\\]$/.test(k)||/\.[A-Za-z0-9]{1,6}$/.test(k)||(k.match(/[\/\\]/g)||[]).length>=2}
  const kokAnahtar=()=>'kd-yerel-kok-'+(D.repo||D.id);
  const yerelKok=()=>{try{return localStorage.getItem(kokAnahtar())||''}catch(e){return ''}};
  function winYol(k){if(/^[A-Za-z]:[\\\/]/.test(k))return k.replace(/\//g,'\\');const g=yolGoreli(k);
    if(/^(~|\/)/.test(g))return null;const kok=yerelKok().replace(/[\\\/]+$/,'');return kok?kok+'\\'+g.replace(/\//g,'\\').replace(/\\$/,''):''}
  async function metinKopyala(t,el){let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){try{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove()}catch(_){}}
    if(el){el.classList.toggle('tamam',ok);setTimeout(()=>el.classList.remove('tamam'),1600)}setStatus(ok?'kopyalandı: '+(t.length>40?t.slice(0,40)+'…':t):'kopyalanamadı; elle seç','ok');return ok}
  document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
    const kk=t.closest('[data-kopyala-kutu]');if(kk){e.preventDefault();const pre=kk.closest('.komut-kutu').querySelector('pre');metinKopyala(pre?pre.textContent:'',kk);return}
    const mr=t.closest('[data-madde-git]');if(mr){e.preventDefault();const sn=sekme==='s-senaryo'&&mobilMi()?snSecili:null;maddeyeGit(mr.dataset.maddeGit);donSn=odakKip?sn:null;return}
    const ki=t.closest('[data-kopyala-ic]');if(ki){e.preventDefault();metinKopyala(ki.textContent,ki);return}
    const ya=t.closest('[data-yol-ac]');if(ya){e.preventDefault();const m=ya.nextElementSibling,ac=m.hidden;yolKapat();m.hidden=!ac;ya.setAttribute('aria-expanded',ac);ya.closest('.yol').classList.toggle('acik',ac);if(ac){m.style.left='0';m.style.right='auto';const rc=m.getBoundingClientRect();if(rc.right>innerWidth-8){m.style.left='auto';m.style.right='0'}}return}
    const yi=t.closest('[data-yol-is]');if(yi){e.preventDefault();const d=yi.closest('.yol'),y=d.dataset.yol;yolKapat();
      if(yi.dataset.yolIs==='kopyala'){metinKopyala(y);yolKapat();return}
      const w=winYol(y);
      if(w===null){metinKopyala(y);setStatus('Bu yol ajanın sunucusunda; senin bilgisayarında yok. Yol kopyalandı.','uyari');yolKapat();return}
      if(!w){setStatus('Önce bu projenin bilgisayardaki klasörünü yaz','uyari');yolKapat();setTimeout(()=>{ayarAc(true);setTimeout(()=>{const i=$('yerelKok');if(i){i.closest('details').open=true;i.focus()}},120)},60);return}
      metinKopyala(w);let acti=false;try{const a=document.createElement('a');a.href='defter-ac:'+encodeURIComponent(w);a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();acti=true}catch(_){}
      setStatus(acti?'Gezgin açılıyor; açılmazsa köprü kurulu değil (yol kopyalandı)':'Yol kopyalandı; Gezgin köprüsü kurulu değil','ok');yolKapat();return}
    if(!t.closest('.yol'))yolKapat()});
  function yolKapat(){document.querySelectorAll('.yol.acik').forEach(x=>{x.classList.remove('acik');const m=x.querySelector('.yol-menu');if(m)m.hidden=true;const b=x.querySelector('[data-yol-ac]');if(b)b.setAttribute('aria-expanded','false')})}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.yol.acik'))yolKapat()});
  setTimeout(()=>{const i=$('yerelKok');if(!i)return;i.value=yerelKok();i.addEventListener('change',()=>{try{localStorage.setItem(kokAnahtar(),i.value.trim())}catch(e){}setStatus('bilgisayar klasörü kaydedildi','ok')})},0);
  function yolGoreli(k){let y=k.replace(/\\/g,'/');const rp=String(D.repo||'').split('/')[1];
    if(rp){const i=y.indexOf('/'+rp+'/');if(/^\//.test(y)&&i>=0)y=y.slice(i+rp.length+2)}
    return y.replace(/^\.\//,'')}
  const yolSvg='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 4.5a1 1 0 0 1 1-1h3.6l1.4 1.6h6a1 1 0 0 1 1 1v6.4a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/></svg>';
  const dosyaSvg='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5.5L13 5v9.5H4z"/><path d="M9.5 1.5V5H13"/></svg>';
  function yolHtml(k){const g=yolGoreli(k),win=/^[A-Za-z]:\\/.test(k),dosya=/\.[A-Za-z0-9]{1,6}$/.test(k);
    return '<span class="yol" data-yol="'+esc(k)+'"><button type="button" class="yol-cip" data-yol-ac aria-haspopup="menu" aria-expanded="false" title="Yol: tıkla, kopyala ya da aç">'+(dosya?dosyaSvg:yolSvg)+esc(k)+'</button><span class="yol-menu" role="menu" hidden>'
      +'<button type="button" role="menuitem" data-yol-is="kopyala">Yolu kopyala</button>'
      +(D.repo&&!win&&!/^(~|\/)/.test(g)?'<a role="menuitem" target="_blank" rel="noopener" href="https://github.com/'+esc(D.repo)+'/tree/'+esc(D.dal||'main')+'/'+g.split('/').map(encodeURIComponent).join('/')+'">GitHub\'da aç<small>'+esc(D.repo)+'</small></a>':'')
      +'<button type="button" role="menuitem" data-yol-is="gezgin">Gezgin\'de aç<small>Bilgisayarındaki klasörde</small></button></span></span>'}
  const inlTek=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  function md(t){ // hoşgörülü biçimleyici: paragraf, başlık (#..####), - * 1. listeler (iç içe), | tablo |, > alıntı, ---, **kalın**, *italik*, `kod`, [bağlantı](https://)
    const out=[];let p=[],liste=null,tablo=null,alinti=[],kod=null,kodTur={};
    const kapaP=()=>{if(p.length){out.push('<p>'+p.map(inl).join('<br>')+'</p>');p=[]}};
    const kapaL=()=>{if(liste){out.push(listeHtml(liste));liste=null}};
    const kapaT=()=>{if(tablo){out.push(tabloHtml(tablo));tablo=null}};
    const kapaA=()=>{if(alinti.length){out.push('<blockquote>'+alinti.map(inl).join('<br>')+'</blockquote>');alinti=[]}};
    const kapaHepsi=()=>{kapaP();kapaL();kapaT();kapaA()};
    String(t).replace(/\r/g,'').split('\n').forEach(ham=>{
      if(kod!==null){if(/^\s*```\s*$/.test(ham)){out.push(kodBlok(kod,kodTur));kod=null}else kod.push(ham);return}
      {const m=/^\s*```\s*(\S*)\s*(.*)$/.exec(ham);if(m){kapaHepsi();kod=[];kodTur={tur:m[1].toLowerCase(),hedef:m[2]};return}}
      const l=ham.replace(/\s+$/,'');
      if(!l.trim()){kapaHepsi();return}
      let m;
      if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)){kapaHepsi();out.push('<hr>');return}
      if((m=l.match(/^\s*(#{1,6})\s+(.*)$/))){kapaHepsi();out.push((m[1].length<=2?'<h4>':'<h5>')+inl(m[2].replace(/\s*#+\s*$/,''))+(m[1].length<=2?'</h4>':'</h5>'));return}
      if(/^\s*\|/.test(l)){kapaP();kapaL();kapaA();(tablo=tablo||[]).push(l);return}
      if((m=l.match(/^\s*>\s?(.*)$/))){kapaP();kapaL();kapaT();alinti.push(m[1]);return}
      if((m=l.match(/^(\s*)([-*+•]|\d+[.)])\s+(.*)$/))){kapaP();kapaT();kapaA();
        const derin=m[1].replace(/\t/g,'  ').length>=2?1:0,tur=/^[-*+•]$/.test(m[2])?'ul':'ol';
        if(liste&&!derin&&liste.tur!==tur)kapaL(); // madde türü değişti: yeni liste
        if(!liste)liste={tur,ic:[]};
        liste.ic.push({derin,tur,metin:m[3]});return}
      if(liste&&/^\s{2,}\S/.test(l)){liste.ic[liste.ic.length-1].metin+=' '+l.trim();return} // liste maddesinin devam satırı
      kapaL();kapaT();kapaA();p.push(l.trim());
    });
    kapaHepsi();if(kod!==null)out.push(kodBlok(kod,kodTur));
    return out.join('');
    function listeHtml(lst){
      let h='<'+lst.tur+'>',acik=null;
      lst.ic.forEach((x,k)=>{
        if(x.derin&&!acik){acik=x.tur;h=h.replace(/<\/li>$/,'')+'<'+acik+'>'}
        if(!x.derin&&acik){h+='</'+acik+'></li>';acik=null}
        h+='<li>'+inl(x.metin)+(x.derin||(lst.ic[k+1]&&lst.ic[k+1].derin)?'':'</li>');
        if(x.derin)h+='</li>';
      });
      if(acik)h+='</'+acik+'></li>';
      return h+'</'+lst.tur+'>';
    }
    function tabloHtml(lines){
      const sat=lines.map(l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim()));
      const ayrac=r=>r.length&&r.every(c=>/^:?-{2,}:?$/.test(c));
      let bas=null,govde=sat;
      if(sat.length>1&&ayrac(sat[1])){bas=sat[0];govde=sat.slice(2)}
      const tr=(r,et)=>'<tr>'+r.map(c=>'<'+et+'>'+inl(c)+'</'+et+'>').join('')+'</tr>';
      return '<div class="tablo-sar"><table>'+(bas?'<thead>'+tr(bas,'th')+'</thead>':'')+'<tbody>'+govde.map(r=>tr(r,'td')).join('')+'</tbody></table></div>';
    }
    function inl(x){const kodlar=[];
      // kodun içi biçimlenmez (alt çizgi, yıldız olduğu gibi kalır); 6 karakterden uzun koda kopyala düğmesi
      return esc(x).replace(/`([^`]+)`/g,(m,k)=>{kodlar.push(k);return '\u0000'+(kodlar.length-1)+'\u0000'})
      .replace(/!\[([^\]]*)\]\(([^\s)]+)\)/g,(m,a,u)=>/^(https?:\/\/|[\w.\/-]+\.(png|jpe?g|webp|gif|svg)$)/i.test(u)?'<img class="md-gorsel" src="'+u+'" alt="'+a+'" loading="lazy">':m)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\[([^\]]+)\]\(((?:ekler|ornek)\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener" download>$1</a>')
      .replace(/\[([A-Z]{1,3}\d{1,3})\]/g,(m,id)=>D.items.some(x=>x.id===id)?'<a href="#'+id+'" class="madde-ref" data-madde-git="'+id+'" title="Maddeye git">'+id+'</a>':m)
      .replace(/(^|[\s(])((?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|co|org|net|io|ai|app|dev|tr|edu|gov)(?:\/[^\s<)]*)?)(?=[\s.,;:!?)]|$)/gi,(m,o,u)=>o+'<a href="'+(/^https?:/i.test(u)?u:'https://'+u)+'" target="_blank" rel="noopener">'+u+'</a>')
      .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')
      .replace(/(^|[\s(])\*(?!\s)([^*\n]+?)\*(?=[\s.,;:!?)]|$)/g,'$1<em>$2</em>')
      .replace(/(^|[\s(])_(?!\s)([^_\n]+?)_(?=[\s.,;:!?)]|$)/g,'$1<em>$2</em>')
      .replace(/\u0000(\d+)\u0000/g,(m,i)=>{const k=kodlar[+i],ham=k.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');
        if(KOMUT_RE.test(ham))return '<code class="komut-ic" data-kopyala-ic title="Tıkla, kopyala">'+k+'</code>';
        if(yolMu(ham))return yolHtml(ham);
        return '<code>'+k+'</code>'+(k.length>=6?kopyaSvg:'')})}
  }
  const mdSatir=t=>md(t).replace(/^<p>([\s\S]*)<\/p>$/,'$1'); // tek paragraflık alanlar için sarmalayıcısız
  function editing(){const a=document.activeElement;if(!a)return false;if(a.isContentEditable||a.tagName==='TEXTAREA')return true;
    if(a.tagName==='INPUT')return !['radio','checkbox','button','file','submit'].includes(a.type);return false}
  let pendingRender=false;
  function renderSafe(){if(editing()||!$('tuval').hidden){pendingRender=true;return}pendingRender=false;render()}
  document.addEventListener('focusout',()=>{if(pendingRender)setTimeout(()=>{if(!editing()&&pendingRender)renderSafe()},50)});
  const sig=()=>JSON.stringify([((state._sira||{}).ids)||[],D.items.map(it=>{const s=state[it.id]||{};return [it.id,!!s.done,!!s.later,!!s.collapsed,s.updatedAt||'']})]);
  let ilkeDon=false, odak=-1, korumaSonu=0, varliklar=null, bekleyenId=null, sonIslem=null, seritSaat=null, hedefId=null;
  const acikRapor=new Set();
  // dene ayarları: JSON'daki varsayılan + kullanıcının seçtiği (state._ayar)
  const AYAR_VARSAYILAN={onerimAcik:true,ustSeritTek:true,tamamlaGit:'siradaki',raporKatla:true,sonaAt:true,dikte:true,takvim:true,kaydir:true,ikiSutun:true,sessiz:false}; // kullanıcı kararı D23-D28, 2026-09-18
  let ayar=Object.assign({},AYAR_VARSAYILAN);
  function ayarYukle(){ayar=Object.assign({},AYAR_VARSAYILAN,D.ayarlar||{},(state._ayar||{}).degerler||{});
    document.body.dataset.serit=ayar.ustSeritTek?'tek':'cok';document.body.dataset.sesYaz=ayar.dikte===false?'0':'1';document.body.dataset.takvimDugme=ayar.takvim===false?'0':'1';ayarPanelGuncelle()}
  function ayarPanelGuncelle(){document.querySelectorAll('#ayarPanel [data-ayar]').forEach(x=>{const k=x.dataset.ayar,v=ayar[k];x.checked=x.dataset.acik?v===x.dataset.acik:v!==false});if(typeof ayarEkCiz==='function')try{ayarEkCiz()}catch(_){}}
  function ayarDegis(k,v){const yeni=Object.assign({},(state._ayar||{}).degerler||{},{[k]:v});state._ayar=Object.assign({},state._ayar,{degerler:yeni});persist('_ayar');ayarYukle();render()}
  function ayarUygula(it,secim){
    if(!it.dene||!it.dene.ayar)return;
    const deger=(it.dene.deger||{})[secim];if(deger===undefined)return;
    const yeni=Object.assign({},(state._ayar||{}).degerler||{},{[it.dene.ayar]:deger});
    state._ayar=Object.assign({},state._ayar,{degerler:yeni});persist('_ayar');ayarYukle();render();
  }
  function ornekTohumla(){D.items.forEach(it=>{if(Array.isArray(it.gorseller)&&it.gorseller.length&&(state[it.id]||{}).gorseller===undefined){
    state[it.id]=Object.assign({},state[it.id],{gorseller:it.gorseller.map(g=>Object.assign({url:g.url,alt:g.alt||'',ornek:true,ham:{url:g.url},cizgiler:[]},g.tur?{tur:g.tur}:{},g.ad?{ad:g.ad}:{}))})}})}
  const cerceveModu=()=>document.documentElement.scrollHeight<=window.innerHeight+2&&window.innerHeight>screen.height+2;
  function geriSeritCiz(){
    const el=$('geriSerit');if(!sonIslem||Date.now()-sonIslem.t>6000){el.hidden=true;return}
    el.hidden=false;el.innerHTML=`<span>${esc(sonIslem.ne)}</span><button type="button" data-geri-al>Geri al</button>`;
    clearTimeout(seritSaat);seritSaat=setTimeout(()=>{sonIslem=null;el.hidden=true},6000);
  }
  // 76: iş bitince ya da yaprak kapanınca aynı yere düşen ikinci dokunuş yutulur; kişi görmediği şeye basmış olmaz
  let kilitT=0,sonTik=[0,0],parmak=false,basildi=false;const kilitle=()=>{kilitT=Date.now()+420};document.addEventListener('pointerdown',e=>{parmak=e.pointerType==='touch';basildi=true},true);
  document.addEventListener('click',e=>{if(!e.detail||!parmak||!basildi)return;basildi=false;const y=[e.clientX,e.clientY];if(Date.now()<kilitT&&Math.hypot(y[0]-sonTik[0],y[1]-sonTik[1])<36){e.preventDefault();e.stopPropagation();return}sonTik=y},true);
  const geriSil=()=>{sonIslem=null;$('geriSerit').hidden=true};   // başka ekrana geçince şerit peşinden gelmez
  document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('.tab,[data-bitti-ac],[data-kisa-ac],[data-sn-sec],[data-sn-kapat],[data-odak=cik],#haberBtn,#menuBtn,#ekleBtn'))return;$('status').classList.remove('goster');if(sonIslem&&!e.target.closest('[data-odak]'))geriSil()},true);
  function geriDuyur(ne){kilitle();sonIslem={ne,t:Date.now()};geriSeritCiz()}
  document.addEventListener('input',e=>{if(sonIslem&&e.target.closest('#open')){sonIslem=null;$('geriSerit').hidden=true}});
  function vurgula(id){if(ikiSutun||odakKip){if(ikiSutun)satiraKay();return}requestAnimationFrame(()=>{const el=document.querySelector(`#open .card[data-id="${id}"]`);if(!el)return;
    document.querySelectorAll('.card.kfocus').forEach(c=>c.classList.remove('kfocus'));el.classList.add('kfocus');
    korumaSonu=Date.now()+1200;el.scrollIntoView({block:'start',behavior:yumusak()})})}
  function ustOlc(){const t=document.querySelector('.top');if(t)document.documentElement.style.setProperty('--ust',Math.round(t.getBoundingClientRect().height)+'px');
    document.body.dataset.cerceve=cerceveModu()?'1':'0'}
  const yigin=[];
  const anlikAl=ids=>ids.concat(...ids.map(alanIdleri)).map(id=>[id,state[id]?JSON.parse(JSON.stringify(state[id])):null]),silinen=new Set();
  // silme de yazma kuyruğuna girer; silinen belgenin geç gelen yankısı cevabı geri getirmez
  function belgeSil(id){silinen.add(id);const is=(yazKuyruk.get(id)||Promise.resolve()).then(()=>silinen.has(id)?Promise.all(['defter/','cevap/'].map(k=>Promise.resolve(db.doc(k+id).delete()).catch(()=>{}))):0);
    yazKuyruk.set(id,is);is.then(()=>{if(yazKuyruk.get(id)===is)yazKuyruk.delete(id)})}
  function kaydet_geri(aciklama, ids){
    sonIslem=null;yigin.push({aciklama,anlik:anlikAl(ids)});
    if(yigin.length>25)yigin.shift();
  }
  function geriAl(){
    const a=yigin.pop();sonIslem=null;
    if(!a){setStatus('geri alınacak işlem yok','');return}
    a.anlik.forEach(([id,veri])=>{
      if(veri===null){clearTimeout(timers.get(id));timers.delete(id);delete state[id];saveLocal();if(db)belgeSil(id)}
      else{state[id]=veri;persist(id)}
    });
    {const g=a.anlik.map(([id])=>id).find(id=>D.items.some(x=>x.id===id)&&!(state[id]||{}).done);if(g){seciliId=akisId=g;akisSon=false}}
    render();
    setStatus('geri alındı','ok');
  }
  const yumusak=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  function ilkeGit(){
    const el=document.querySelector('#open .card')||document.querySelector('#open .empty')||document.querySelector('#panelOpen');
    if(!el)return;
    korumaSonu=Date.now()+1500;
    try{el.scrollIntoView({block:'start',behavior:yumusak()})}catch(e){el.scrollIntoView(true)}
  }
  const isDone=it=>(state[it.id]||{}).done;
  const mine=()=>Object.entries(state).filter(([k,v])=>k.startsWith('UG-')&&v&&v.title).map(([k,v])=>({id:k,priority:2,type:'design',title:v.title,why:v.body||'',_mine:true}));
  const fmtDue=d=>{const t=new Date(d);if(isNaN(t))return d;const days=Math.ceil((t-Date.now())/864e5);return t.toLocaleDateString('tr-TR',{day:'numeric',month:'short'})+(days<0?' · geçti':days<=3?' · '+days+' gün':'')};
  const isText=it=>!!it.body;
  const secimEtiket=(it,ch)=>(Array.isArray(ch)?ch:[ch]).filter(v=>v!==undefined&&v!==null&&v!=='').map(v=>(((it.options||[]).find(o=>o.v===v)||{}).t)||v).join(' · ');
  // ── çizim
  function stepHtml(it,st,i,checked){
    const box=`<input type="checkbox" data-step="${it.id}" data-i="${i}" aria-label="Adım ${i+1}" ${checked?'checked':''}>`;
    if(typeof st==='string')return `<li>${box}<span class="plain">${mdSatir(st)}</span></li>`;
    const lst=[['go','Git'],['do','Yap'],['see','Bak'],['keep','Kaydet']].filter(([k])=>st[k]).map(([k,l])=>`<div class="sl ${k}"><b>${l}</b><span>${mdSatir(st[k])}</span></div>`).join('');
    return `<li>${box}${lst}</li>`;
  }
  const riskAd={dis:['dışa dönük','Yayın, e-posta, ödeme gibi dışarıya giden iş; dikkat'],icerik:['içerik','Görünen metin ya da görsel'],geri:['geri alınır','Kolayca geri alınabilir'],donulmez:['geri dönülmez','Geri alması zor: baskı, sözleşme, yayın; önce buna bak']};
  const baslik=t=>String(t||'').replace(/^[✎⚙ⓘ▤☐]\s*/,'');
  const acildiT=it=>new Date(/T/.test(String(it.acildi))?it.acildi:it.acildi+'T00:00:00');
  const sessizMi=()=>{if(!ayar.sessiz)return false;const h=new Date().getHours();return h>=22||h<8};
  const yerineGecen=id=>D.items.find(x=>x.yerine===id&&x.id!==id);
  const riskli=it=>!!it&&(it.risk==='dis'||it.risk==='donulmez');
  // seçilen şık "nota yaz" diyorsa not beklenir
  let notSoruldu='';const notIster=(it,s)=>!!it&&!!s&&(it.options||[]).some(o=>(Array.isArray(s.choice)?s.choice.includes(o.v):s.choice===o.v)&&(o.not===true||/not(una|a) yaz/i.test(String(o.d||''))));
  const secimSart=it=>!!it&&(it.priority===1||riskli(it))&&(it.options||[]).length>0;
  // tamamlamadan önceki kapı: acil ya da riskli şıksız, "nota yaz" notsuz geçmez
  // önerisi olan ve acil ya da riskli olmayan madde tek dokunuşla kabul edilebilir; formda bütün alanların önerisi olmalı
  const oneriVar=it=>{const al=alanlarOf(it);return it.priority!==1&&!riskli(it)&&(al.length?al.every(a=>a.recv!==undefined&&a.recv!==null):!!it.recv&&!it.coklu&&(it.options||[]).length>0)};
  function eksikMi(id){const it=maddeBul(id),st=state[id]||{};const al=alanlarOf(it),bosA=al.filter(a=>{const c=(state[a.id]||{}).choice;return !c||(Array.isArray(c)&&!c.length)});if(bosA.length&&!(bosA.length===al.length&&oneriVar(it))&&!String(st.note||'').trim()){const f=document.querySelector(`.form-alan[data-alan="${window.CSS.escape(bosA[0].id)}"]`);if(f)f.scrollIntoView({block:'center',behavior:yumusak()});setStatus('boş kaldı: '+(bosA[0].soru||bosA[0].title||bosA[0].id),'uyari');return true}const bos=!st.choice||(Array.isArray(st.choice)&&!st.choice.length);if(secimSart(it)&&bos&&!st.note){setStatus((riskli(it)?'geri alınması zor bir iş':'bu acil')+'; önce bir şık seç ya da not yaz','uyari');return true}
        if(notIster(it,st)&&!String(st.note||'').trim()&&notSoruldu!==id){notSoruldu=id;const n=document.getElementById('note-'+id);if(n)n.focus();setStatus('neyin değişeceğini nota yaz; notsuz geçmek istersen bir daha bas','uyari');return true}return false}
  // 76: tek simge takımı (24 birim, 1.7 çizgi); HTML'de data-ik="ad", kodda ik('ad')
  const IK={design:'<path d="M5 5h14v11h-8l-4 4v-4H5z"/><path d="M10.2 9.200a1.900 1.900 0 1 1 2.700 1.700c-.6.3-.9.7-.9 1.200M12 13.900h.01"/>',tech:'<path d="M4 7.500h8M17 7.500h3M4 16.500h3M12 16.500h8"/><circle cx="14.500" cy="7.500" r="2.300"/><circle cx="9.500" cy="16.500" r="2.300"/>',info:'<circle cx="12" cy="12" r="8"/><path d="M12 11.500v4.500M12 8.200h.01"/>',report:'<path d="M7 4h7l4 4v12H7z"/><path d="M14 4v4h4M10 12.500h5M10 16h5"/>',task:'<rect x="5" y="5" width="14" height="14" rx="3.500"/>',
    arti:'<path d="M12 5.500v13M5.500 12h13"/>',ara:'<circle cx="10.800" cy="10.800" r="6"/><path d="M15.300 15.300l4.700 4.700"/>',menu:'<path d="M4.500 8h15M4.500 16h15"/>',hayir:'<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',tamam:'<path d="M5.500 12.500l4.200 4.200 8.800-9.400"/>',sol:'<path d="M14.500 6l-6 6 6 6"/>',sag:'<path d="M9.500 6l6 6-6 6"/>',yukari:'<path d="M12 19V5.500M6 11.500l6-6 6 6"/>',nokta3:'<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.600"/>',
    toplu:'<path d="M4 7l1.500 1.500L8.500 5.500M4 16l1.500 1.500 3-3M12 7.500h8M12 16.500h8"/>',acil:'<circle cx="12" cy="12" r="8"/><path d="M12 7.800v5M12 16h.01"/>',arsiv:'<path d="M4.500 5h15v4h-15zM6 9v10h12V9M10 13h4"/>',disa:'<path d="M12 15V4.500M8 8.500l4-4 4 4M5.500 14v5.500h13V14"/>',oturum:'<path d="M19 12a7 7 0 1 1-2.200-5.100M19 4.500v4h-4"/>',yardim:'<circle cx="12" cy="12" r="8"/><path d="M9.900 9.800a2.200 2.200 0 1 1 3.200 2c-.7.4-1.100.8-1.100 1.500M12 16.200h.01"/>',
    ek:'<path d="M8.500 12.500l5.800-5.800a3 3 0 0 1 4.200 4.200l-7.400 7.400a4.600 4.600 0 0 1-6.500-6.500l6.900-6.900"/>',mik:'<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',ampul:'<path d="M9.500 17.500h5M10.500 20.500h3M8.700 14.300a5.500 5.500 0 1 1 6.600 0c-.5.500-.8 1-.8 1.700h-5c0-.7-.3-1.200-.8-1.700z"/>',saat:'<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',kalem:'<path d="M5 19l1-4L15.500 5.500l3 3L9 18z"/>',yasak:'<circle cx="12" cy="12" r="8"/><path d="M6.500 6.500l11 11"/>',bag:'<path d="M10 14a4 4 0 0 0 5.700 0l2.600-2.600a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-2.600 2.600a4 4 0 0 0 5.700 5.700l1-1"/>',ses:'<path d="M5 10v4h3l4 3.500v-11L8 10zM15.500 9.200a4 4 0 0 1 0 5.600M18 7a7 7 0 0 1 0 10"/>',igne:'<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>',takvim:'<rect x="4.500" y="5.500" width="15" height="14" rx="2.500"/><path d="M4.500 10h15M9 3.500v4M15 3.500v4"/>'};
  IK.ayar=IK.tech;
  const ik=ad=>'<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">'+(IK[ad]||'')+'</svg>';
  document.querySelectorAll('[data-ik]').forEach(e=>e.insertAdjacentHTML('afterbegin',ik(e.dataset.ik)));
  const ikonMik=ik('mik'),ikonEk=ik('ek');
  const gorAnahtar='kd-gor-'+D.id;let gor={};try{gor=JSON.parse(localStorage.getItem(gorAnahtar)||'{}')}catch(_){}
  const ilkZiyaret=!Object.keys(gor).length;const gor0=Object.assign({},gor);
  // son açılıştaki metin: değişen cümle ve şık sarıyla işaretlenir (ajan "ne değişti" yazmak zorunda kalmaz)
  const gorMAnahtar=gorAnahtar+'-m';let gorM={};try{gorM=JSON.parse(localStorage.getItem(gorMAnahtar)||'{}')}catch(_){}const gorM0=Object.assign({},gorM);
  const normC=x=>String(x||'').replace(/[*_`>#|\[\]()]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
  const cumleler=t=>String(t||'').split(/\n|(?<=[.!?…:;])\s+/).map(normC).filter(x=>x.length>3);
  const maddeMetni=it=>({m:[it.why,it.body,it.rec].filter(Boolean).join('\n').slice(0,30000),o:(it.options||[]).map(o=>String(o.t||''))});
  const eskiSet=new Map();
  function eskiCumleler(it){if(!it||yeniMi(it)!=='degisti')return null;const g=gorM0[it.id];if(!g||typeof g!=='object')return null;let e=eskiSet.get(it.id);
    if(!e){e=new Set(cumleler(g.m).concat((g.o||[]).map(normC)));eskiSet.set(it.id,e)}return e}
  function degisenSik(it,o){const e=eskiCumleler(it);return !!e&&!e.has(normC(o.t))}
  function degisenIsaretle(it,t){const e=eskiCumleler(it);if(!e||!t)return t;let kod=false;
    const dengeli=x=>((x.match(/\*\*/g)||[]).length%2===0)&&((x.match(/`/g)||[]).length%2===0)&&((x.match(/\[/g)||[]).length===(x.match(/\]/g)||[]).length)&&!/https?:|[\\\/]/.test(x);
    const sar=x=>{const n=normC(x);return n.length>3&&!e.has(n)&&dengeli(x)?'\u0001'+x+'\u0002':x};
    return String(t).split('\n').map(l=>{
      if(/^\s*```/.test(l)){kod=!kod;return l}
      if(kod||!l.trim()||/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l))return l;
      if(/^\s*\|/.test(l)){if(/^[\s|:-]+$/.test(l))return l;return l.replace(/[^|]+/g,c=>{const m=/^(\s*)(.*?)(\s*)$/.exec(c);return m[2]?m[1]+sar(m[2])+m[3]:c})}
      const m=/^(\s*(?:(?:[-*+•]|\d+[.)])\s+|>\s?|#{1,6}\s+)?)(.*)$/.exec(l);const on=m[1],govde=m[2];
      const parca=govde.split(/(?<=[.!?…])\s+/);
      if(parca.length>1&&parca.every(dengeli))return on+parca.map(sar).join(' ');
      return on+sar(govde)}).join('\n')}
  const isaretAc=h=>String(h).replace(/\u0001/g,'<mark class="degisen">').replace(/\u0002/g,'</mark>');
  const maddeOzet=it=>{const t=JSON.stringify([it.title,it.why,it.body,it.options,it.steps,it.degisti,it.yanitlar]);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h};
  function yeniMi(it){if(ilkZiyaret||it._mine)return '';const g=gor0[it.id];if(g===undefined)return 'yeni';return g!==maddeOzet(it)?'degisti':''}
  setTimeout(()=>{let d=false;D.items.forEach(it=>{if(!it.resolved&&gor[it.id]===undefined){gor[it.id]=maddeOzet(it);d=true}});if(d)try{localStorage.setItem(gorAnahtar,JSON.stringify(gor))}catch(_){}},1500);
  function gorduIsaretle(id){const it=maddeBul(id);if(it&&gor0[id]===undefined)gor0[id]=maddeOzet(it);if(!it||(gor[id]===maddeOzet(it)&&gorM[id]))return;gor[id]=maddeOzet(it);gorM[id]=maddeMetni(it);try{localStorage.setItem(gorAnahtar,JSON.stringify(gor))}catch(_){}
    try{localStorage.setItem(gorMAnahtar,JSON.stringify(gorM))}catch(_){try{const az={};D.items.forEach(x=>{if(gorM[x.id])az[x.id]=gorM[x.id]});gorM=az;localStorage.setItem(gorMAnahtar,JSON.stringify(gorM))}catch(__){}}}
  // D210: menüdeki bir seçenek işini yapınca menü kapanır (Hayır'ın nedenleri açık kalır)
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.daha-menu [data-hz="soru"],.daha-menu [data-sohbet],.daha-menu [data-ret]');if(!b)return;const d=b.closest('details.daha');if(d)setTimeout(()=>{d.open=false},0)});
  // D211: neden satırı dokununca açılır, yeniden dokununca kapanır
  document.addEventListener('click',e=>{const w=e.target.closest&&e.target.closest('[data-why-ac]');if(!w||e.target.closest('a,button'))return;w.setAttribute('aria-expanded',w.classList.toggle('acik'))});
  document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const w=e.target.closest&&e.target.closest('[data-why-ac]');if(w&&e.target===w){e.preventDefault();e.stopPropagation();w.setAttribute('aria-expanded',w.classList.toggle('acik'))}},true);
  function hizliHtml(it){const mi=(ad,yazi,ek)=>`<button type="button" role="menuitem" ${ek}>${ik(ad)}<span>${yazi}</span></button>`;
    return `<div class="hizli" data-hizli="${it.id}" role="none">${it.type==='task'?mi('design','Takıldım','data-sohbet="takildim" aria-expanded="false"'):(ornek&&!it._mine?mi('design','Soru sor',`data-acikla="${it.id}"`):mi('design','Soru sor','data-hz="soru"'))}${(it.options||[]).length||isText(it)?'':mi('hayir','Hayır','data-hz="hayir"')}<span class="ret-neden" hidden>${['Pahalı','Beğenmedim','Erken','Başka öner','Başka'].map(x=>`<button type="button" role="menuitem" data-ret="${x}">${x}</button>`).join('')}</span></div>`}
  // 75: gönderilmemiş soru ve sohbet yazısı, liste yeniden çizilince kaybolmaz (yalnız bu sekmede durur)
  const taslaklar=new Map();
  document.addEventListener('input',e=>{const x=e.target.dataset||{};if(x.soruGir)taslaklar.set('soru:'+x.soruGir,{v:e.target.value});
    else if(x.sohbetGir)taslaklar.set('sohbet:'+x.sohbetGir,{v:e.target.value})});
  function taslakGeri(){taslaklar.forEach((x,ad)=>{if(!x.v.trim())return;const i=ad.indexOf(':'),soru=ad.slice(0,i)==='soru',g=document.querySelector(`#open [data-${soru?'soru':'sohbet'}-gir="${window.CSS.escape(ad.slice(i+1))}"]`);if(!g||g.value)return;
    g.value=x.v;g.closest('.soru-kutu,.sohbet-kutu').hidden=false})}
  function kutuAc(kart,sec){kart.querySelectorAll('.soru-kutu,.sohbet-kutu,.gerekce-sar').forEach(k=>{k.hidden=!k.matches(sec)&&!(k.matches('.gerekce-sar')&&k.querySelector('input').value)});if(sec!=='.acikla-kutu'&&aciklama.delete(kart.dataset.id)){const a=kart.querySelector('.acikla-kutu');if(a)a.remove()}
    const g=kart.querySelector(sec+' :is(textarea,input)');if(g){g.focus({preventScroll:true});if(!dokunur())g.scrollIntoView({block:'center'})}}
  document.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('[data-kutu-kapat]');if(!k)return;const q=k.closest('.soru-kutu,.sohbet-kutu'),g=q.querySelector('textarea,input');q.hidden=true;g.value='';taslaklar.delete((g.dataset.soruGir?'soru:':'sohbet:')+(g.dataset.soruGir||g.dataset.sohbetGir))});
  function soruKutuHtml(it){return `<div class="soru-kutu" hidden><textarea data-soru-gir="${it.id}" rows="2" placeholder="Sorun"></textarea><button type="button" class="btn ghost" data-soru-kaydet="${it.id}">Sor</button><button type="button" class="ikon-btn" data-kutu-kapat aria-label="Kapat">${ik('hayir')}</button></div>`+(it.type==='task'?sohbetKutuHtml(it):'')}
  function soruHtml(it,s){const y=it.yanitlar||[],q=(s.sorular||[]);if(!y.length&&!q.length)return '';
    const cevapli=new Set(y.map(x=>String(x.q).trim()));
    return `<div class="sorular">${y.map(x=>`<div class="soru-satir"><b>Sorun:</b> ${esc(x.q)}<div class="yanit"><b>Ajan:</b> ${mdSatir(String(x.a||''))}</div></div>`).join('')}${q.filter(x=>!cevapli.has(String(x.q).trim())).map(x=>`<div class="soru-satir bekliyor"><b>Sorun:</b> ${esc(x.q)} <span class="bekle">cevap bekliyor</span></div>`).join('')}</div>`}
  function sikListesi(it,s){
    const secili=v=>Array.isArray(s.choice)?s.choice.includes(v):s.choice===v,onerilen=v=>Array.isArray(it.recv)?it.recv.includes(v):it.recv===v;
    return (it.options||[]).map((o,oi)=>`<label data-n="${oi<9?oi+1:''}" class="${degisenSik(it,o)?'degisen':''}${o.yapma?' yapma':''}"><input type="${it.coklu?'checkbox':'radio'}" name="${it.id}" ${it.coklu?`data-coklu="${it.id}"`:''} value="${esc(o.v)}" ${secili(o.v)?'checked':''}><span class="ot">${esc(o.t)}${ayar.onerimAcik&&onerilen(o.v)?' <span class="oneri-rozet">önerim</span>':''}</span>${o.d||o.m?`<button type="button" class="oac" data-oac aria-expanded="false" aria-label="Açıkla" title="Açıkla">${ik('info')}</button><span class="odesc">${o.d?mdSatir(o.d):''}${o.m?` <span class="o-maliyet">Ajana maliyeti ${esc(o.m)}.</span>`:''}</span>`:''}</label>`).join('');}
  // D209: açık madde 15'i geçince kartlar tek satır başlık; dokununca açılır (açılan oturum boyunca açık kalır)
  // telefonda ve iPad'de liste her zaman satırdır; dokunulan madde tam ekranda açılır. Defterde "kisaEsik" yazılıysa o geçer
  const kisaEsik=()=>D.kisaEsik!==undefined?+D.kisaEsik:(mobilMi()?0:15);let kisaKip=false,yazdirTam=false;const acikKart=new Set();
  addEventListener('beforeprint',()=>{yazdirTam=true;render()});addEventListener('afterprint',()=>{yazdirTam=false;render()});
  // 75: satır; tür simgesi, başlık, altında tek bilgi (seçtiğin, önerim ya da süre)
  function satirAlt(it){const s=state[it.id]||{},sec=s.choice&&secimEtiket(it,s.choice);
    if(sec)return ['sec',sec];if(s.note)return ['sec','Notun var'];
    return it.recv&&(it.options||[]).length?['','Önerim: '+secimEtiket(it,it.recv)]:['','']}
  const satirGovde=it=>{const [k,m]=satirAlt(it),yn=yeniMi(it);return `<span class="satir-tur" aria-hidden="true">${ik(it._mine?'arti':(IK[it.type]?it.type:'design'))}</span><span class="satir-govde"><span class="kisa-baslik">${esc(baslik(it.title))}</span><span class="satir-alt ${k}">${esc(m)}</span></span><span class="satir-uc">${it.due?`<span class="satir-gun">${esc(fmtDue(it.due))}</span>`:''}${it.priority===1?'<i class="im-acil" title="Acil"><span class="gizli">Acil</span></i>':(yn?`<i class="im-yeni" title="${yn==='yeni'?'Yeni':'Değişti'}"><span class="gizli">${yn==='yeni'?'Yeni':'Değişti'}</span></i>`:'')}</span>`};
  const satirIc=(it,secili)=>`<button type="button" class="kisa-bas" data-kisa-ac="${it.id}" title="${it.id}" aria-expanded="${!!secili}"${secili?' aria-current="true"':''}>${satirGovde(it)}</button>`;
  function kisaKart(it){const toplu=document.body.classList.contains('toplu-kip');return `<article class="card kisa ${it._kume?'kume':''} ${it.priority===1?'urgent':''}" data-id="${it.id}">${toplu?`<label class="kisa-bas"><input type="checkbox" class="toplu-sec" data-toplu="${it.id}" ${topluSecili.has(it.id)?'checked':''}>${satirGovde(it)}</label>`:satirIc(it)+`<span class="drag" data-drag="${it.id}" title="Sürükleyip sırala">≡</span>`}</article>`}
  // 75: masaüstünde iki sütun; solda satırlar, sağda seçili kart (telefon ve iPad tek sütun kalır)
  let ikiSutun=false,seciliId=null;
  const ikiSutunMu=n=>n>=3&&ayar.ikiSutun!==false&&!odakKip&&!yazdirTam&&!document.body.classList.contains('toplu-kip')&&!mobilMi()&&matchMedia('(min-width:1100px)').matches;
  const seciliSatir=()=>document.querySelector('#open .satir-yer');
  const suzgecVar=()=>onlyUrgent||filter!=='all';
  function suzgecKaldir(){onlyUrgent=false;filter='all';$('onlyUrgent').setAttribute('aria-pressed',false);[...$('filters').children].forEach(c=>c.setAttribute('aria-pressed',c.dataset.f==='all'))}
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-suz-kaldir]')){suzgecKaldir();render()}});
  function satiraKay(){const y=seciliSatir();if(!y)return;korumaSonu=Date.now()+600;y.scrollIntoView({block:'nearest'});const k=document.activeElement;if(!k||k===document.body)y.firstElementChild.focus({preventScroll:true})}
  let listeY=0;const akistaAcilir=()=>mobilMi()&&D.kisaEsik===undefined;
  function kisaAc(id){if(Date.now()-kyZaman<400)return;if(akistaAcilir()&&!acikKart.has(id)){listeY=scrollY;akisId=id;odakIdx=0;odakSifirla(true);render();basaDon();return}if(ikiSutun){seciliId=id;render(true);const p=document.querySelector('#open .sag-pano .card');if(p)p.scrollTop=0;odak=kartlar().findIndex(c=>c.dataset.id===id);satiraKay();return}
    acikKart.add(id);render(true);
    requestAnimationFrame(()=>{const el=document.querySelector(`#open .card[data-id="${window.CSS.escape(id)}"]`);if(el){korumaSonu=Date.now()+800;el.scrollIntoView({block:'nearest',behavior:yumusak()});const f=el.querySelector('.opts input,textarea');if(f&&!matchMedia('(pointer:coarse)').matches)f.focus({preventScroll:true})}})}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-kisa-ac]');if(!b)return;e.preventDefault();kisaAc(b.dataset.kisaAc)});
  // seçim listeyi yeniden çizmez: seçili satırın alt bilgisi yerinde yenilenir
  const satirTazele=()=>{const y=seciliSatir(),it=y&&maddeBul(y.dataset.yer);if(it)y.firstElementChild.outerHTML=satirIc(it,true)};
  document.addEventListener('change',e=>{if(ikiSutun&&e.target.closest&&e.target.closest('.sag-pano'))setTimeout(satirTazele,0)});
  {let once=null,bek=0;addEventListener('resize',()=>{clearTimeout(bek);bek=setTimeout(()=>{const v=ikiSutunMu(prevOpen.length);if(once===null)once=ikiSutun;if(v!==ikiSutun)renderSafe()},150)})}
  // 75: gönder ekranı; cevaplar tek listede, değiştir ya da ajana yolla
  let akisSon=false,akisToplam=0,akisId=null,tekIs=null,tekOnce=null,donSn=null;   // tekIs: Bitti'den açılan tek madde, cevabı yerinde değişir
  // render sonundaki kaydırma geri yüklemesi başa dönüşü ezmesin
  const basaDon=()=>{korumaSonu=Date.now()+600;scrollTo({top:0})};
  function gonderHtml(bekleyen){const l=haberListesi(),gitti=l.length&&l.every(x=>gonMap[x.id]===x.oz);
    const bas=!l.length?(bekleyen?'Henüz cevap yok':'Cevaplanacak madde kalmadı'):(gitti?'Ajana gönderildi':l.length+' cevap hazır');
    const alt=gitti?'Ajan işleyince burası kendiliğinden yenilenir.':(l.length&&bekleyen?bekleyen+' madde bekliyor.':'');
    return `<section class="gonder empty" aria-label="Cevapların"><h2>${bas}</h2>${alt?`<p>${alt}</p>`:''}${l.length?`<ul>${l.map(x=>{const it=maddeBul(x.id)||{id:x.id,title:x.id},ust=(D.items.find(y=>alanIdleri(y.id).includes(x.id))||it).id;return `<li><span class="g-baslik">${esc(baslik(it.title||x.id))}</span><span class="g-cevap">${esc(x.t||(x.d==='okundu'?'okudun':'tamam'))}</span><button type="button" class="g-degistir" data-degistir="${esc(ust)}" ${(state[ust]||{}).done?`data-reopen="${esc(ust)}"`:''} aria-label="Değiştir: ${esc(baslik(it.title||x.id))}" title="Değiştir">${ik('kalem')}</button></li>`}).join('')}</ul>`:''}<div class="g-alt">${l.length&&!gitti?`<button type="button" class="btn" data-haber-ver>Gönder</button>`:''}${!bekleyen&&planKip()&&planBekleyen(snKaynakSira().flat()).length?`<button type="button" class="btn" data-sekme="s-senaryo">${planBekleyen(snKaynakSira().flat()).length} metin onay bekliyor</button>`:''}${bekleyen?`<button type="button" class="btn ghost" data-akis-bas>${akisSon?'Bekleyenlere dön':'Sırayla cevapla'}</button>`:''}${akisSon?'':''}</div></section>`}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-akis-bas],[data-haber-ver],[data-degistir]');if(!b)return;const d=b.dataset;
    if(d.haberVer!==undefined){$('haberBtn').click();return}
    if(d.akisBas!==undefined){if(suzgecVar()&&!prevOpen.length)suzgecKaldir();listeY=scrollY;setSekme('open');odakIdx=0;akisId=null;odakKur(true);return}
    setTimeout(()=>maddeyeGit(d.degistir),0)});
  function card(it,done){
    if(!done&&ikiSutun)return it.id===seciliId?`<div class="satir-yer ${it._kume?'kume':''}" data-yer="${it.id}">${satirIc(it,true)}<span class="drag" data-drag="${it.id}" title="Sürükleyip sırala">≡</span></div><div class="sag-pano">${tamKart(it,false)}</div>`:kisaKart(it);
    if(!done&&kisaKip&&(!acikKart.has(it.id)||document.body.classList.contains('toplu-kip')))return kisaKart(it);
    return tamKart(it,done)}
  function tamKart(it,done){
    const s=state[it.id]||{};
    const opts=sikListesi(it,s);
    const steps=(it.steps||[]).map((st,i)=>stepHtml(it,st,i,(s.steps||[])[i])).join('');
    const kararSatir=(s.choice&&secimEtiket(it,s.choice)?`<b>${esc(secimEtiket(it,s.choice))}</b>`:'')+(s.note?(s.choice?' · ':'')+`<span>${esc(s.note)}</span>`:'');
    const ans=done?`<div class="answer">${formHtml(it,true)}<div class="karar-kart">${kararSatir?`<div><span class="kk-e">Karar</span> ${kararSatir}</div>`:''}${it.sonuc?`<div><span class="kk-e">Sonuç</span> ${mdSatir(it.sonuc)}</div>`:''}${s.gerekce?`<div><span class="kk-e">Gerekçe</span> ${esc(s.gerekce)}</div>`:''}</div>${dosyaNotlari(it.id,s).length?`<div class="ek-notlar"><b>Dosya notları</b><ul>${dosyaNotlari(it.id,s).map(n=>`<li>${esc(n.ad)}: ${esc(n.not)}</li>`).join('')}</ul></div>`:''}${ !secimEtiket(it,s.choice||'')&&!s.note?'<i>'+(isText(it)?'okundu':(it.type==='tech'?'kabul edildi, itiraz yok':'cevapsız tamamlandı'))+'</i>':''}</div>`:'';
    const saat=done&&s.doneAt?(Date.now()-new Date(s.doneAt))/36e5:99,taslak=done&&!s.kesin&&saat<24,yg=done&&yerineGecen(it.id);
    const durumPill=!done?'':(yg?`<span class="pill durum-yerine" title="${esc(yg.id)} bunun yerine geçti">yerine geçti · ${esc(yg.id)}</span>`:(taslak?`<span class="pill durum-taslak" title="24 saat taslak: fikrin değişirse Geri aç; sonra kesinleşir">taslak · ${window.Math.max(1,Math.ceil(24-saat))} sa</span>`:'<span class="pill durum-kesin">kesin</span>'));
    const oneriyle=!done&&!s.done&&oneriVar(it)&&!s.choice&&!s.note&&!(s.gorseller||[]).length&&!alanIdleri(it.id).some(a=>[].concat((state[a]||{}).choice||[]).length);
    const text=isText(it); const pinned=pins[it.id]!==undefined?pins[it.id]:text;
    const katlanir=text&&!done&&ayar.raporKatla&&!odakKip;   // akışta rapor açık gelir
    const doneLabel=text?'Okudum':(it.type==='task'?'Yaptım':'Tamam');
    const ustPill=done?'':(it.priority===1?'<span class="pill p1">Acil</span>':'')+(riskli(it)?`<span class="pill risk r-${it.risk}" title="${riskAd[it.risk][1]}">${riskAd[it.risk][0]}</span>`:'')+(it.due?`<span class="pill due">${esc(fmtDue(it.due))}</span>`:'')+(s.yenidenAcildi&&s.yenidenAcildi===it.duzenlendi?'<span class="pill yeniden" title="Tamamlamıştın; ajan maddeyi değiştirdi">yeniden açıldı</span>':'')+(s.collapsed?'<span class="pill going">devam ediyor</span>':'')+durumIsaretHtml(it);
    const mi=(ad,yazi,ek)=>`<button type="button" role="menuitem" ${ek}>${ik(ad)}<span>${yazi}</span></button>`;
    const dahaHtml=done?'':`<details class="daha"><summary aria-label="Daha fazla" title="Daha fazla">${ik('nokta3')}</summary><div class="daha-menu" role="menu"><span class="daha-ad" role="none">${it.id}</span>${hizliHtml(it)}${s.done?mi('oturum','Geri aç',`data-reopen="${it.id}"`)+(riskli(it)&&!s.kesin?mi('tamam','Kesinleştir',`data-kesin="${it.id}"`):''):mi('saat','Sonra',`data-later="${it.id}"`)}${it.type==='design'&&!it._mine?mi('kalem','Gerekçe',`data-gerekce-ac="${it.id}"`):''}${mi('bag','Bağlantı',`data-bag="${it.id}"`)}${text&&window.speechSynthesis?mi('ses','Dinle',`class="dinle" data-dinle="${it.id}"`):''}${text&&!odakKip?mi('igne','Notu sabitle',`class="sabitle" data-pin="${it.id}" aria-pressed="${pinned}"`):''}${it.due?`<a role="menuitem" class="takvim" href="${takvimUrl(it)}" target="_blank" rel="noopener">${ik('takvim')}<span>Takvim</span></a>`:''}${ !db&&!it._mine?mi('yukari','Claude\'a',`data-gonder="${it.id}"`):''}${it._mine||s.done||!/^(design|tech|form)$/.test(it.type)?'':mi('yasak','Bunu sorma',`data-gereksiz="${it.id}" title="Ajan bu türü bir daha sormaz, kendisi karar verir"`)}</div></details>`;
    const ph=it.type==='tech'?'İtirazın varsa yaz':(it.type==='task'?'Sonucu yaz':'Not yaz');
    return `<article class="card ${it._kume&&!done?'kume':''} ${it.priority===1&&!done?'urgent':''} ${done?'done':''} ${done&&s.teyit?'teyitli':''} ${pinned&&!done?'pin':''} ${it._mine?'mine':''} ${s.collapsed&&!done&&!odakKip?'min':''}" data-id="${it.id}">
      <div class="head">${done?'':`<span class="ctl"><button class="min-btn" data-min="${it.id}" title="${s.collapsed?'Aç':'Küçült (devam ediyor)'}" aria-expanded="${ !s.collapsed}">${s.collapsed?'▸':'▾'}</button><span class="drag" data-drag="${it.id}" title="Sürükleyip sırala">≡</span></span>`}${done?`<span class="id">${it.id}</span>`:''}${ustPill?`<span class="ust-pill">${ustPill}</span>`:''}<h3 class="title">${esc(baslik(it.title))}</h3>${done?durumPill+durumIsaretHtml(it):''}${dahaHtml}</div>${ortakHtml(it,s)}
      ${it.daci?`<p class="daci">${ [['karar','Karar veren'],['danis','Danışılan'],['haber','Haber verilen']].filter(([k])=>it.daci[k]).map(([k,l])=>`${l}: <b>${esc(it.daci[k])}</b>`).join(' · ')}</p>`:''}${it.yerine?`<p class="zincir">Bu madde <b>${esc(it.yerine)}</b> kararının yerine geçer.</p>`:''}
      ${done&&(it.ekler||[]).length?`<div class="gorseller">${ekSerit(it)}</div>`:''}
      ${ (it.docs||[]).length?`<div class="docs">${it.docs.map(d=>`<span class="doc">${esc(d)}</span>`).join('')}</div>`:''}
      ${done?ans+((s.history||[]).length?`<div class="hist">Önceki cevap: ${esc((s.history.at(-1).choice?((it.options||[]).find(o=>o.v===s.history.at(-1).choice)?.t||s.history.at(-1).choice)+' ':'')+(s.history.at(-1).note||''))}</div>`:''):`
      ${done||it._kume?'':onceOkuHtml(it)}
      ${ayar.onerimAcik&&it.rec&&!done&&!recSikta(it)?`<div class="rec acik${window.String(it.rec).length>240?' uzun':''}" ${window.String(it.rec).length>240?'title="Devamı için dokun"':''}><b>Önerim:</b> ${isaretAc(mdSatir(degisenIsaretle(it,recMetin(it))))}</div>`:''}
      ${it.why?`<div class="why-satir why-in" data-why-ac role="button" aria-expanded="false" tabindex="0" title="Tamamı için dokun">${isaretAc(md(degisenIsaretle(it,it.why)))}</div>`:''}${it.rec&&!ayar.onerimAcik?`<div class="rec"><b>Önerim:</b> ${mdSatir(recMetin(it))}</div>`:''}
      ${it.dene&&!done?`<div class="dene"><span class="rozet">dene</span><span>Seçeneği işaretle; sayfa hemen o hâle geçer.</span></div>`:''}
      ${text?`<div class="body ${katlanir&&!acikRapor.has(it.id)?'katla':''}">${isaretAc(md(done?it.body:degisenIsaretle(it,it.body)))}</div>${katlanir?`<button class="devam" data-devam="${it.id}">${acikRapor.has(it.id)?'Daralt':'Devamını oku'}</button>`:''}`:''}
      ${ !done&&it.degisti&&yeniMi(it)==='degisti'?`<div class="degisti-satir"><b>Değişti:</b> ${mdSatir(it.degisti)}</div>`:''}
      ${window.Array.isArray(it.karsilastir)&&it.karsilastir.length===2?karsiHtml(it.karsilastir):''}
      ${steps?`<ol class="steps">${steps}</ol>`:''}${it.deliver?`<div class="deliver"><b>Bana getireceğin:</b> ${mdSatir(it.deliver)}</div>`:''}
      ${it.tablo?tabloHtml(it,s):''}${opts?`<div class="opts" role="radiogroup" aria-label="${esc(it.title)}">${opts}</div>`:''}${formHtml(it,false)}
      ${soruHtml(it,s)}${aciklama.has(it.id)?aciklaHtml(it):''}
      <div class="notewrap"><div class="not-sar">${hazirHtml(it)}<button type="button" class="ek-btn" data-gorsel-ekle="${it.id}" title="Dosya ekle" aria-label="Dosya ekle">${ikonEk}</button><textarea id="note-${it.id}" data-note="${it.id}" rows="1" aria-label="Not: ${esc(it.title)}" placeholder="${ph}">${esc(s.note||'')}</textarea><button type="button" class="dikte" data-dikte="note-${it.id}" title="Sesle yaz" aria-label="Sesle yaz">${ikonMik}</button>${yollaHtml(it,s)}</div>
      <div class="gerekce-sar" ${s.gerekce?'':'hidden'}><input data-gerekce="${it.id}" value="${esc(s.gerekce||'')}" placeholder="Neden böyle karar verdim" aria-label="Gerekçe"></div>
      <div class="gorseller">${hepsiIndirHtml(it)}${ekSerit(it)}${ (s.gorseller||[]).map((g,i)=>`<span class="gorsel-sar">${gorselKutu(it.id,g,i)}<button type="button" class="gorsel-sil" data-gorsel-sil="${it.id}" data-i="${i}" title="Kaldır" aria-label="Kaldır">✕</button></span>`).join('')}</div>`}
      ${(done||s.done)&&it.onay?`<div class="teyit-satir ${s.teyit?'tamam':''}"><span>${s.teyit?'Teyit edildi':'Teyit bekliyor'}: <b>${esc(it.onay)}</b>${s.teyit?' · '+esc(String(s.teyit).slice(0,10)):''}</span><button type="button" class="hz kucuk" data-teyit="${it.id}">${s.teyit?'Geri al':'Teyit edildi'}</button></div>`:''}
      <div class="foot">${done?(it.resolved?'':`<button class="btn ghost" data-reopen="${it.id}">Geri aç</button>${taslak?`<button class="btn ghost" data-kesin="${it.id}" title="Taslak beklemeden kesinleşsin">Kesinleştir</button>`:''}`):`<button class="btn" data-done="${it.id}" ${oneriyle?'data-oneriyle="1" title="Seçim yapmadın: ajanın önerisiyle tamamlanır"':''}>${oneriyle?'Öneriyle':doneLabel}</button>`}<span class="saved" data-saved="${it.id}">${s.updatedAt?'kaydedildi':''}</span></div>${done?'':soruKutuHtml(it)+'</div>'}
    </article>`;
  }
  // ── ekler ve medya listesi
  // 73 (Ar-Ge 4): ses, tablo, Word, kod ve veri, 3D defterin içinde açılır; tanınmayan "dosya" indir kartına düşer
  const UZ_TUR=[['pdf',/^pdf$/],['html',/^html?$/],['metin',/^(md|markdown|txt)$/],['kod',/^(json|ya?ml|xml|csv-schema|srt|vtt|fountain|py|js|mjs|ts|tsx|jsx|css|scss|sh|toml|ini|log|sql|tex|bib)$/],
    ['video',/^(mp4|webm|mov|m4v|ogv)$/],['ses',/^(mp3|wav|m4a|aac|ogg|oga|opus|flac|weba)$/],['tablo',/^(csv|tsv|xlsx|xls|ods)$/],['belge',/^docx$/],['3d',/^(glb|gltf)$/],
    ['resim',/^(jpe?g|png|gif|webp|avif|svg|bmp|heic|heif|tiff?|ico)$/]];
  const uzanti=u=>{const x=String(u||'').split(/[?#]/)[0].toLowerCase(),m=/\.([a-z0-9]{1,10})$/.exec(x);return m?m[1]:''};
  const medyaTuru=u=>{if(/^https?:\/\//i.test(String(u||'')))return'baglanti';const e=uzanti(u);if(!e)return'resim';const t=UZ_TUR.find(([,re])=>re.test(e));return t?t[0]:'dosya'};
  const turu=g=>(g&&g.tur)||medyaTuru(g&&g.url);
  const turAd={pdf:'PDF',html:'Sayfa',video:'Video',resim:'Görsel',metin:'Metin',kod:'Metin',ses:'Ses',tablo:'Tablo',belge:'Belge','3d':'3D model',baglanti:'Bağlantı',dosya:'Dosya',paket:'Paket'};
  const gorselAdi=(g,i)=>g.ad||g.alt||((turu(g)==='video'?'Video ':(turu(g)==='resim'?'Görsel ':turAd[turu(g)]+' '))+(i+1));
  const ekNotu=(id,j)=>(((state[id]||{}).ekNot)||{})[j]||'';
  const kapakAni=u=>{let h=0;for(const c of String(u))h=(h*31+c.charCodeAt(0))>>>0;return .15+(h%1000)/1000*.7};
  const dosyaAdi=u=>{try{return decodeURIComponent(String(u).split(/[?#]/)[0].split('/').pop())}catch(e){return String(u)}};
  const indirilir=m=>m.tur==='resim'||m.tur==='gorsel'||m.tur==='video'||m.tur==='ses';
  function hepsiIndirHtml(it){const n=medya(it.id).filter(indirilir).length;return n>=2?`<button type="button" class="hepsi-indir" data-hepsi-indir="${esc(it.id)}" title="${n} dosyayı tek zip olarak indir" aria-label="Hepsini indir (${n})"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 19h14"/></svg><span>${n}</span></button>`:''}
  document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-hepsi-indir]');if(!b)return;e.preventDefault();e.stopPropagation();
    const id=b.dataset.hepsiIndir,l=medya(id).filter(indirilir);if(!l.length)return;setStatus(l.length+' dosya hazırlanıyor…');
    try{const kul=new Set(),dos=[];
      for(const m of l){const r=await fetch(m.url,{credentials:'same-origin'});if(!r.ok)throw new Error(r.status);const bl=await r.blob();
        let ad=uzantiliAd(m,bl),k=2;const kok=ad.replace(/(\.[a-z0-9]+)$/i,''),uz=(ad.match(/\.[a-z0-9]+$/i)||[''])[0];while(kul.has(ad))ad=kok+'-'+(k++)+uz;kul.add(ad);
        dos.push({ad,veri:new Uint8Array(await bl.arrayBuffer())})}
      const zip=zipYap(dos),zad=(String(id)+'-dosyalar.zip');
      if(indirici){await indirici.save({filename:zad,data:zip});setStatus('indirildi','ok');return}
      throw new Error('indirme yetkisi yok')}
    catch(err){setStatus(err&&err.code==='declined'?'indirme iptal edildi':'indirilemedi','uyari')}});
  // 72: ajanın gönderdiği, henüz açılmamış görsel ve video "yeni" işaretlidir (ilk ziyarette hepsi görülmüş sayılır)
  const medyaGorAnahtar='kd-medya-gor-'+D.id;let medyaGor=(()=>{try{return JSON.parse(localStorage.getItem(medyaGorAnahtar)||'null')}catch(e){return null}})();
  const medyaIlk=medyaGor===null;if(medyaIlk){medyaGor={};(D.items||[]).forEach(it=>(it.ekler||[]).forEach(e=>{if(e&&e.url)medyaGor[e.url]=1}));
    ((D.senaryo||{}).bolumler||[]).forEach(b=>(b.sahneler||[]).forEach(sh=>(sh.kareler||[]).forEach(k=>{if(k&&k.url)medyaGor[k.url]=1})));setTimeout(()=>{try{localStorage.setItem(medyaGorAnahtar,JSON.stringify(medyaGor))}catch(_){}},1500)}
  function medyaGorIsaretle(url){if(!url||medyaGor[url])return;medyaGor[url]=1;try{localStorage.setItem(medyaGorAnahtar,JSON.stringify(medyaGor))}catch(_){}}
  const yeniMedya=u=>!medyaIlk&&!!u&&!medyaGor[u];
  const yeniIm=u=>yeniMedya(u)?'<span class="im yeni-im">yeni</span>':'';
  // 73: ses kartın içinde çalar; "zaman notu" o anki saniyeyi notuna yazar
  function sesKutu(id,url,ad,ac,nt){return `<span class="ses-ek${nt}"><span class="ses-bas"><span class="ses-ad" title="${esc(ad)}">${esc(ad)}</span><button type="button" class="ses-zaman" data-zaman-not="${esc(id)}" title="Şu anki saniyeyi notuna yaz">+ zaman notu</button><button type="button" class="ses-buyut" ${ac} title="Büyüt" aria-label="${esc(ad)}, büyüt">⤢</button></span><audio controls preload="metadata" src="${esc(url)}" aria-label="${esc(ad)}"></audio></span>`}
  const saniyeYaz=t=>{t=Math.max(0,Math.floor(t||0));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),sn=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(sn).padStart(2,'0')};
  function zamanNotu(hedef,medyaEl){if(!hedef||!medyaEl)return;const z='['+saniyeYaz(medyaEl.currentTime)+'] ',v=hedef.value;
    hedef.value=v+(v&&!/\s$/.test(v)?'\n':'')+z;hedef.dispatchEvent(new Event('input',{bubbles:true}));try{hedef.focus({preventScroll:true});hedef.setSelectionRange(hedef.value.length,hedef.value.length)}catch(_){}
    setStatus('zaman notu: '+z.trim(),'ok')}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-zaman-not]');if(!b)return;e.preventDefault();
    const a=b.closest('.ses-ek').querySelector('audio'),kap=b.closest('.card,.sn-sahne,.plan-satir,.sn-kare');
    const hedef=document.getElementById('note-'+b.dataset.zamanNot)||(kap&&kap.querySelector('textarea[data-note],textarea[data-sahne-not]'));
    if(!hedef){setStatus('not kutusu bulunamadı; zaman: '+saniyeYaz(a&&a.currentTime),'uyari');return}zamanNotu(hedef,a)});
  // küçük resim açılmazsa (HEIC, TIFF) kırık simge yerine türü ve adı yazar
  document.addEventListener('error',e=>{const im=e.target;if(!im||im.tagName!=='IMG')return;const b=im.closest('.gorsel');if(!b||b.classList.contains('acilmadi'))return;
    b.classList.add('acilmadi','ek');im.remove();b.insertAdjacentHTML('afterbegin','<b>Görsel</b><span>'+esc(b.title||'açılmıyor')+'</span>')},true);
  document.addEventListener('play',e=>{const t=e.target;if(!t||!/^(AUDIO|VIDEO)$/.test(t.tagName))return;document.querySelectorAll('audio,video').forEach(x=>{if(x!==t&&!x.paused&&!x.muted)x.pause()})},true);
  function ekSerit(it){return (it.ekler||[]).map((e,j)=>{const tr=turu(e),ad=e.ad||dosyaAdi(e.url),nt=ekNotu(it.id,j)?' notlu':'';
    if(tr==='baglanti')return `<button type="button" class="gorsel ek${nt}" data-ek-ac="${it.id}" data-j="${j}" title="${esc(ad)}" aria-label="Bağlantı: ${esc(ad)}, aç"><b>${turAd[tr]}</b><span>${esc(ad)}</span></button>`;
    if(tr==='resim')return `<button type="button" class="gorsel${nt}" data-ek-ac="${it.id}" data-j="${j}" title="${esc(ad)}" aria-label="${esc(ad)}, aç"><img src="${esc(e.url)}" alt="">${yeniIm(e.url)}</button>`;
    if(tr==='ses')return sesKutu(it.id,e.url,ad,`data-ek-ac="${it.id}" data-j="${j}"`,nt);
    if(tr==='video')return `<button type="button" class="gorsel${nt}" data-ek-ac="${it.id}" data-j="${j}" title="${esc(ad)}" aria-label="Video: ${esc(ad)}, aç"><video src="${esc(e.url)}" data-kapak muted preload="metadata" playsinline></video><span class="oynat">▶</span>${yeniIm(e.url)}</button>`;
    return `<button type="button" class="gorsel ek${nt}" data-ek-ac="${it.id}" data-j="${j}" title="${esc(ad)}" aria-label="${turAd[tr]}: ${esc(ad)}, aç"><b>${turAd[tr]}</b><span>${esc(ad)}</span></button>`}).join('')}
  function gorselKutu(id,g,i){const tr=turu(g),ad=gorselAdi(g,i),nt=g.not?' notlu':'';
    if(tr==='ses')return sesKutu(id,g.url,ad,`data-gorsel-ac="${id}" data-i="${i}"`,nt);
    if(tr==='video')return `<button type="button" class="gorsel${nt}" data-gorsel-ac="${id}" data-i="${i}" title="${esc(ad)}" aria-label="${esc(ad)}, aç"><video src="${esc(g.url)}" data-kapak muted preload="metadata" playsinline></video><span class="oynat">▶</span>${g.ornek?'<span class="im" style="background:var(--going);color:var(--going-ink)">örnek</span>':''}</button>`;
    if(tr!=='resim')return `<button type="button" class="gorsel ek${nt}" data-gorsel-ac="${id}" data-i="${i}" title="${esc(ad)}" aria-label="${esc(ad)}, aç"><b>${turAd[tr]}</b><span>${esc(ad)}</span></button>`;
    return `<button type="button" class="gorsel${nt}" data-gorsel-ac="${id}" data-i="${i}" title="${esc(ad)}: büyüt ve üzerine çiz" aria-label="${esc(ad)}, büyüt ve üzerine çiz"><img src="${esc(g.url)}" alt="">${g.cizili?'<span class="im">çizili</span>':(g.ornek?'<span class="im" style="background:var(--going);color:var(--going-ink)">örnek</span>':'')}</button>`}
  function dosyaNotlari(id,d){const it=maddeBul(id)||{};d=d||state[id]||{};const l=[];
    (it.ekler||[]).forEach((e,j)=>{const n=((d.ekNot||{})[j]||'').trim();if(n)l.push({ad:e.ad||dosyaAdi(e.url),tur:turu(e),not:n})});
    (Array.isArray(it.karsilastir)?it.karsilastir:[]).forEach((x,j)=>{const n=((d.karsiNot||{})[j]||'').trim();if(n)l.push({ad:'Karşılaştırma · '+(x.ad||(j?'Sonra':'Önce')),tur:'gorsel',not:n})});
    (d.gorseller||[]).forEach((g,i)=>{const n=(g.not||'').trim();if(n)l.push({ad:gorselAdi(g,i),tur:turu(g),not:n});
      (g.igneler||[]).forEach((p,k)=>{const t=(p.not||'').trim();if(t)l.push({ad:gorselAdi(g,i)+' · iğne '+(k+1),tur:'igne',not:t})})});return l}
  function maddeBul(id){return D.items.find(x=>x.id===id)||mine().find(x=>x.id===id)||(String(id).startsWith('SN-')&&D.senaryo?snMadde(String(id).slice(3)):null)||alanBul(id)}
  function medya(id){const it=maddeBul(id)||{};
    const ek=(it.ekler||[]).map((e,j)=>({k:'ek',j,url:e.url,uz:e.uz||uzanti(e.url)||uzanti(e.ad),ad:e.ad||dosyaAdi(e.url),tur:turu(e),not:ekNotu(id,j),dosyalar:e.dosyalar,klasor:e.klasor,zipAdi:e.zipAdi}));
    const g=((state[id]||{}).gorseller||[]).map((x,i)=>({k:'g',i,url:x.url,uz:x.uz||uzanti(x.url)||uzanti(x.ad),ad:gorselAdi(x,i),tur:turu(x),not:x.not||''}));
    const kg=(Array.isArray(it.karsilastir)&&it.karsilastir.length===2?it.karsilastir:[]).map((x,j)=>({k:'k',j,url:x.url,ad:x.ad||(j?'Sonra':'Önce'),tur:'resim',not:((state[id]||{}).karsiNot||{})[j]||''}));
    return ek.concat(g,kg)}
  function karsiHtml(k){const [a,b]=k;return `<div class="karsi-sar"><div class="karsi"><img src="${esc(b.url)}" alt="${esc(b.ad||'Sonra')}" decoding="async" loading="lazy"><div class="karsi-ust"><img src="${esc(a.url)}" alt="${esc(a.ad||'Önce')}" decoding="async" loading="lazy"></div><span class="karsi-cizgi"></span><span class="karsi-etiket sol">${esc(a.ad||'Önce')}</span><span class="karsi-etiket sag">${esc(b.ad||'Sonra')}</span><input type="range" class="karsi-sur" min="0" max="100" value="50" aria-label="${esc((a.ad||'Önce')+' / '+(b.ad||'Sonra'))}"></div></div>`}
  function takvimUrl(it){const g=String(it.due).replace(/-/g,'').slice(0,8),d=new Date;d.setDate(d.getDate()+1);
    const g2=d.toISOString().slice(0,10).replace(/-/g,'');const t=String(it.title).replace(/^[✎⚙ⓘ▤☐]\s*/,'');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(t)+'&dates='+g+'/'+g2+'&details='+encodeURIComponent('Karar Defteri: '+D.title+' ('+it.id+')')}
  let sekme=(()=>{const ilk=D.senaryo&&!D.items.some(it=>!it.resolved)?'s-senaryo':'open';try{return localStorage.getItem('kd-sekme-'+D.id)||ilk}catch(e){return ilk}})();
  function setSekme(v){if(v!=='s-senaryo'&&document.body.classList.contains('sn-tam'))document.body.classList.remove('sn-tam');if(v!=='open'&&v!=='done'&&!document.getElementById('panel-'+v))v='open';if(v!=='open'&&document.body.classList.contains('odak-kip')){odakSifirla(false);$('akisUst').hidden=true;setTimeout(renderSafe,0)}sekme=v;if(v!=='open'&&topluKip){topluKip=false;topluSecili.clear();document.body.classList.remove('toplu-kip');topluCiz();setTimeout(renderSafe,0)}try{localStorage.setItem('kd-sekme-'+D.id,v)}catch(e){}
    $('panelOpen').hidden=v!=='open';$('panelDone').hidden=v!=='done';
    $('tabOpen').setAttribute('aria-selected',v==='open');$('tabDone').setAttribute('aria-selected',v==='done');
    document.querySelectorAll('.sayfa-panel').forEach(x=>{x.hidden=x.id!=='panel-'+v});const kapaliP=!!(document.getElementById('panel-'+v)||{dataset:{}}).dataset.kapali;document.querySelectorAll('.tab[data-sayfa]').forEach(x=>x.setAttribute('aria-selected',x.dataset.sekme===v||(kapaliP&&x.dataset.sekme==='s-_diger')));
    document.body.dataset.sekme=v==='open'||v==='done'?v:'sayfa';if(v==='done')setTimeout(()=>bittiCiz(),0)}
  // ajan tamamlanmış maddeyi sonradan düzenlediyse madde Açık'a döner (yerel; yeniden Tamamla ile kaydedilir)
  // canliDegisen: canlı belgeyle o an değişen maddeler (cihaz saati ajanınkinden geride olsa da yakalanır); aynı düzenleme bir kez açar
  function canliDegisenGuvenli(){try{return canliDegisen}catch(e){return new Set()}}
  function yenidenAc(){D.items.forEach(it=>{const s=state[it.id];if(!s||!s.done||!it.duzenlendi||it.resolved||s.yenidenAcildi===it.duzenlendi)return;
    if(String(it.duzenlendi)>String(s.doneAt||'')||(canliDegisenGuvenli().has(it.id)))state[it.id]=Object.assign({},s,{done:false,yenidenAcildi:it.duzenlendi})})}
  // ── konu grupları (Atölye D149-D152): görevler üstte ve kapalı başlar; konular ince ayırıcıyla; grup içinde önce okunacaklar
  const KONU_SVG={genel:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/>',
    donanim:'<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
    kod:'<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
    yayin:'<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 15v4h14v-4"/>',
    test:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 15h9"/>',
    tasarim:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    belge:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    para:'<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/>',
    arastirma:'<path d="M4 5c3-1 6-1 8 1v14c-2-2-5-2-8-1z"/><path d="M20 5c-3-1-6-1-8 1v14c2-2 5-2 8-1z"/>',
    takvim:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    film:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    hukuk:'<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
    gorev:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>'};
  const ikonSvg=k=>'<svg class="grup-ikon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(KONU_SVG[k]||KONU_SVG.genel)+'</svg>';
  function grupDurum(){try{return JSON.parse(localStorage.getItem('kd-grup-'+D.id)||'{}')||{}}catch(e){return {}}}
  function grupYaz(d){try{localStorage.setItem('kd-grup-'+D.id,JSON.stringify(d))}catch(e){}}
  const grupKapali=(d,id)=>id in d?!!d[id]:id==='_gorev';
  const gorevMi=it=>it.type==='task'&&!it._mine;
  function grupAc(it){if(!it)return;const d=grupDurum();if(gorevMi(it))d._gorev=false;d[it.konu||'_diger']=false;grupYaz(d)}
  // 72 (D189): sayfa sıralar, ajan sıra yazmaz: öncelik, termin, başlanmış, (görevde) bağımlı sona, kısa önce, eski önce
  const dueT=it=>{const t=it.due?Date.parse(it.due):NaN;return isNaN(t)?Infinity:t};
  const adimBasladi=it=>((state[it.id]||{}).steps||[]).some(Boolean)?1:0;
  const bagliAcik=it=>(Array.isArray(it.once)?it.once:[]).some(x=>{const o=D.items.find(y=>y.id===String(x));return o&&!o.resolved&&!isDone(o)})?1:0;
  const akilli=(x,y)=>x.priority-y.priority||dueT(x)-dueT(y)||adimBasladi(y)-adimBasladi(x)||(gorevMi(x)&&gorevMi(y)?bagliAcik(x)-bagliAcik(y)||tahminDk(x)-tahminDk(y):0)||x._i-y._i;
  // D192: rapora bağlı kararlar raporun hemen ardına (tek küme); görevler konuya göre
  function kumele(a){const ids=new Set(a.map(x=>x.id)),bagli=new Map(),kok=new Map();
    a.forEach(it=>{if(gorevMi(it)||(state[it.id]||{}).later)return;const r=(Array.isArray(it.once)?it.once:[]).map(String).find(x=>ids.has(x)&&x!==it.id);if(r){if(!bagli.has(r))bagli.set(r,[]);bagli.get(r).push(it);kok.set(it.id,r)}});
    const kokBul=id=>{let k=id,n=0;while(kok.has(k)&&n++<20)k=kok.get(k);return k},byId=new Map(a.map(x=>[x.id,x])),out=[],var_=new Set();
    const ekle=(it,ust)=>{if(!it||var_.has(it.id))return;var_.add(it.id);if(ust)it._kume=ust;out.push(it);(bagli.get(it.id)||[]).forEach(k=>ekle(k,it.id))};
    a.forEach(it=>ekle(byId.get(kokBul(it.id))));a.forEach(it=>ekle(it));return out}
  function konuyaGore(a){if(!a.some(x=>x.konu))return a;const sira=[],g=new Map();a.forEach(it=>{const k=it.konu||'';if(!g.has(k)){g.set(k,[]);sira.push(k)}g.get(k).push(it)});return [].concat(...sira.map(k=>g.get(k)))}
  const konuAd=k=>{const x=(Array.isArray(D.konular)?D.konular:[]).find(y=>y&&y.id===k);return x?(x.ad||x.id):''};
  function grupla(list,rank){const kl=(Array.isArray(D.konular)?D.konular:[]).filter(k=>k&&k.id);
    const konuVar=kl.filter(k=>list.some(it=>!gorevMi(it)&&it.konu===k.id)).length>=2;
    const gor=list.filter(gorevMi),dig=list.filter(it=>!gorevMi(it));
    if(!konuVar&&!(gor.length&&dig.length))return null;
    const onceSet=new Set();list.forEach(it=>(Array.isArray(it.once)?it.once:[]).forEach(x=>onceSet.add(String(x))));
    const okuSira=it=>it.type==='report'||onceSet.has(it.id)?0:(it.type==='info'?2:1);
    const sirala=a=>a.slice().sort((x,y)=>{const rx=rank(x.id),ry=rank(y.id);if(rx!==ry)return rx-ry;
      return ((state[x.id]||{}).later?1:0)-((state[y.id]||{}).later?1:0)||okuSira(x)-okuSira(y)||akilli(x,y)});
    const elle=list.some(it=>rank(it.id)!==Infinity),duzen=a=>elle?sirala(a):kumele(sirala(a));
    const gr=[];if(gor.length)gr.push({id:'_gorev',ad:'Görevler',ikon:'gorev',say:String(gor.length),buyuk:true,items:elle?sirala(gor):konuyaGore(sirala(gor))});
    if(konuVar){kl.forEach(k=>{const a=dig.filter(it=>it.konu===k.id);if(a.length)gr.push({id:k.id,ad:k.ad||k.id,ikon:k.ikon||'genel',say:String(a.length),items:duzen(a)})});
      const kid=new Set(kl.map(k=>k.id)),d=dig.filter(it=>!kid.has(it.konu));if(d.length)gr.push({id:'_diger',ad:'Diğer',ikon:'genel',say:String(d.length),items:duzen(d)})}
    else if(dig.length)gr.push({id:'_diger',ad:'',items:duzen(dig)});
    const d=grupDurum();let html='',sira=[];
    gr.forEach(g=>{const azGorev=g.id==='_gorev'&&g.items.length<=3,kapali=g.ad&&!azGorev&&!yazdirTam&&!document.body.classList.contains('toplu-kip')?grupKapali(d,g.id):false;
      if(azGorev)html+=`<div class="grup-ayirici"><span class="grup-ad">${esc(g.ad)}</span><span class="grup-say">${esc(g.say)}</span></div>`;
      else if(g.ad)html+=`<button type="button" class="grup-ayirici${g.buyuk?' buyuk':''}" data-grup="${esc(g.id)}" aria-expanded="${ !kapali}" >${g.buyuk?'':ikonSvg(g.ikon)}<span class="grup-ad">${esc(g.ad)}</span><span class="grup-say">${esc(g.say)}</span><span class="grup-ok" aria-hidden="true">${ik('sag')}</span></button>`;
      if(kapali&&g.id==='_gorev'){const ilk=g.items.slice(0,3),kalan=g.items.length-3;html+=ilk.map(it=>ikiSutun||acikKart.has(it.id)?card(it,false):kisaKart(it)).join('')+(kalan>0?`<button type="button" class="daha-satir" data-grup="_gorev">${kalan} görev daha</button>`:'');sira=sira.concat(ilk)}
      if(!kapali){const kn=g.id==='_gorev'&&new Set(g.items.map(x=>x.konu||'')).size>1;let son=null;
        html+=g.items.map(it=>{let ek='';if(kn&&(it.konu||'')!==son){son=it.konu||'';ek=`<div class="alt-baslik">${esc(konuAd(son)||'Diğer')}</div>`}return ek+card(it,false)}).join('');sira=sira.concat(g.items)}});
    return {html,sira}}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-grup]');if(!b)return;const d=grupDurum(),id=b.dataset.grup;d[id]=!grupKapali(d,id);grupYaz(d);render(true)});
  function onceOkuHtml(it){const l=(Array.isArray(it.once)?it.once:[]).map(x=>D.items.find(y=>y.id===String(x))).filter(o=>o&&!o.resolved&&!isDone(o));
    return l.length?`<div class="once-oku">Önce oku: ${l.map(o=>`<a href="#${esc(o.id)}" class="madde-ref" data-madde-git="${esc(o.id)}" title="Maddeye git">${esc(o.id)}</a> ${esc(baslik(o.title))}`).join(' · ')}</div>`:''}
  // 72: sabit not kutusu yalnız kartın başı ekranın üst yarısına gelince yapışır; kart altta yarım görünürken başlığı ve metni örtmez
  (()=>{let bek=false;const bak=()=>{bek=false;const yar=innerHeight*.45;document.querySelectorAll('#open .card.pin').forEach(c=>c.classList.toggle('yapis',c.getBoundingClientRect().top<yar))};
    const iste=()=>{if(!bek){bek=true;requestAnimationFrame(bak)}};addEventListener('scroll',iste,{passive:true});addEventListener('resize',iste);new MutationObserver(iste).observe(document.body,{childList:true,subtree:true})})();
  // 72.1: iPad ve altı mobil düzen (CSS ile aynı sorgu)
  function mobilMi(){return matchMedia('(max-width:1024px),(pointer:coarse) and (max-width:1366px)').matches}
  // D195: önerili karar iki ve üstüyse listenin üstünde ince şerit; açınca her kararın seçilecek şıkkı görünür
  let oneriGor=new Map();const oneriSec=it=>(state[it.id]||{}).choice||it.recv;
  const oneriliKararlar=open=>open.filter(it=>!it._mine&&it.priority>1&&it.recv&&!it.coklu&&(it.options||[]).length&&!riskli(it)&&!secimSart(it)&&!(state[it.id]||{}).note&&!((state[it.id]||{}).sorular||[]).length&&!notIster(it,{choice:oneriSec(it)}));
  function oneriSeritHtml(open){const l=oneriliKararlar(open);if(l.length<2)return '';
    return `<div class="oneri-serit"><button type="button" class="os-ac" data-oneri-serit>Önerilerle bitir <span class="os-say">${l.length}</span>${ik('sag')}</button></div>`}
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-oneri-serit],[data-oneri-onay]');if(!t)return;e.preventDefault();
    const l=oneriliKararlar(D.items.filter(it=>!it.resolved&&kosulTutar(it)&&!isDone(it))).filter(it=>t.dataset.oneriSerit!==undefined||oneriGor.has(it.id));
    const degisti=t.dataset.oneriSerit===undefined&&l.some(it=>oneriGor.get(it.id)!==JSON.stringify(oneriSec(it)));if(degisti)setStatus('ajan bir öneriyi değiştirdi; listeye yeniden bak','uyari');
    if(degisti||t.dataset.oneriSerit!==undefined){oneriGor=new Map(l.map(it=>[it.id,JSON.stringify(oneriSec(it))]));$('oneriListe').innerHTML=l.map(it=>`<li><span>${esc(baslik(it.title))}</span><b>${esc(secimEtiket(it,oneriSec(it)))}</b></li>`).join('');$('oneriOnay').textContent=l.length+' öneriyi kabul et';if(!degisti)yaprakAc('oneriOrtu');return}
    yaprakKapat(false);if(!l.length)return;
    kaydet_geri('önerilerle bitir',l.map(it=>it.id));
    l.forEach(it=>{const secim=oneriSec(it);state[it.id]=Object.assign({},state[it.id],{choice:secim,done:true,doneAt:new Date().toISOString(),later:false});persist(it.id)});
    ilkeDon=true;render();geriDuyur(l.length+' öneri kabul edildi')});
  function render(koru){
    yenidenAc();if(tekIs&&(!maddeBul(tekIs)||maddeBul(tekIs).resolved)){odakSifirla(false);setSekme('done')}
    const items=D.items.filter(it=>!it.resolved&&kosulTutar(it)).concat(mine()).map((it,i)=>Object.assign({_i:i},it));
    const vis=it=>(filter==='all'||it.type===filter)&&(!onlyUrgent||it.priority===1);
    const manual=(state._sira&&state._sira.ids)||[];
    const rank=id=>{const i=manual.indexOf(id);return i<0?Infinity:i};
    const open=items.filter(it=>!isDone(it)).sort((a,b)=>rank(a.id)-rank(b.id)||((state[a.id]||{}).later?1:0)-((state[b.id]||{}).later?1:0)||akilli(a,b));
    open.forEach((it,i)=>{it._first=i===0;it._last=i===open.length-1});
    lastOpen=open.map(it=>it.id);
    const prevIdx=new Map(prevOpen.map((id,i)=>[id,i]));
    const y=window.scrollY;
    const done=items.filter(isDone).sort((a,b)=>((state[b.id]||{}).doneAt||'').localeCompare((state[a.id]||{}).doneAt||''));
    const minis=open.filter(it=>(state[it.id]||{}).collapsed);const shown=open.filter(it=>!(state[it.id]||{}).collapsed);
    $('strip').hidden=!minis.length;
    $('strip').innerHTML=minis.map((it,i)=>`<div class="row" data-id="${it.id}"><button class="min-btn" data-min="${it.id}" title="Aç" aria-expanded="false">▸</button><span class="n">${i+1}</span><span class="id">${it.id}</span><span class="t">${esc(it.title)}</span><span class="pill going">devam ediyor</span></div>`).join('');
    let gosterilen=tekIs?items.filter(it=>it.id===tekIs):(odakKip?open.filter(it=>!it._mine||it.id===akisId):shown).filter(vis);
    if(odakKip&&!tekIs&&!gosterilen.length&&suzgecVar()&&open.length){suzgecKaldir();akisSon=true;return render(koru)}
    const benim=odakKip?[]:gosterilen.filter(it=>it._mine);if(benim.length)gosterilen=gosterilen.filter(it=>!it._mine);
    ikiSutun=ikiSutunMu(gosterilen.length);document.body.classList.toggle('iki-sutun',ikiSutun);
    kisaKip=ikiSutun||(!odakKip&&!yazdirTam&&(document.body.classList.contains('toplu-kip')||gosterilen.length>kisaEsik()));
    // akışta gruplar açılmaz: önce okunacak ve karar verilecekler, dış dünyada iş isteyen görevler sonda
    const diz=()=>odakKip?null:grupla(gosterilen,rank),akisSira=()=>{const l=manual.length?gosterilen:kumele(gosterilen);const g=x=>gorevMi(x)&&x.priority>1;return l.filter(x=>gorevMi(x)&&!g(x)).concat(l.filter(x=>!gorevMi(x)),l.filter(g))};
    let gr=diz(),gorunen=gr?gr.sira:(odakKip?akisSira():(manual.length?gosterilen:kumele(gosterilen)));
    gorunen=gorunen.concat(benim);if(ikiSutun&&!gorunen.some(x=>x.id===seciliId)){seciliId=(gorunen[0]||{}).id||null;gr=diz()}
    const kararlarHtml=(gr?gr.html:gorunen.filter(x=>!benim.includes(x)).map(it=>card(it,false)).join(''))||(suzgecVar()&&open.length?'':gonderHtml(0)),benimHtml=benim.length?`<div class="grup-ayirici"><span class="grup-ad">Ajana yazdıkların</span><span class="grup-say">${benim.length}</span></div>`+benim.map(it=>card(it,false)).join(''):'';
    const sinirN=+D.sinir||20,pn=document.querySelector('#open .sag-pano .card'),pnYer=pn&&pn.scrollTop?[pn.dataset.id,pn.scrollTop]:null;
    kutuyaYaz($('open'),odakKip&&akisSon&&gosterilen.length?gonderHtml(gosterilen.length):(suzgecVar()&&!odakKip&&open.length?`<button type="button" class="suz-serit" data-suz-kaldir aria-label="Süzgeci kaldır">${onlyUrgent?'Yalnız acil':FT[filter]}${gosterilen.length?'':': madde yok'}${ik('hayir')}</button>`:'')+kararlarHtml+benimHtml,koru);
    if(pnYer){const y=document.querySelector('#open .sag-pano .card');if(y&&y.dataset.id===pnYer[0])y.scrollTop=pnYer[1]}
    taslakGeri();
    const nowIds=gorunen.map(it=>it.id);
    if(prevOpen.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){nowIds.forEach((id,i)=>{const pi=prevIdx.get(id);if(pi===undefined||pi>i){const el=document.querySelector(`#open .card[data-id="${id}"]`);if(el){el.classList.add('enter');if(i===0)el.classList.add('first')}}})}
    prevOpen=nowIds;
    odakUygula(nowIds);haberSay();topluCiz();ciktiKutulari();kisiAdlari();rozetCiz();if(D.senaryo)senaryoCiz();
    if(mobilMi())requestAnimationFrame(notYerOlc);
    requestAnimationFrame(()=>{
      if(ilkeDon){ilkeDon=false;const h=hedefId&&document.querySelector(`#open .card[data-id="${hedefId}"]`);hedefId=null;if(h){korumaSonu=Date.now()+1500;h.scrollIntoView({block:'start',behavior:yumusak()})}else ilkeGit()}
      else if(Date.now()>korumaSonu&&window.scrollY!==y&&document.documentElement.scrollHeight>window.innerHeight+2)window.scrollTo(0,y);
    });
    bittiCiz(done.filter(vis));
    const acikN=open.filter(x=>!x._mine).length,gor=shown.concat(minis).filter(x=>!x._mine&&vis(x)).length;$('openCount').textContent=(gor!==acikN?gor+' / ':'')+acikN; $('doneCount').textContent=done.length+gunlukSay()||'';
    const n=done.length,tot=items.length;
{const na=open.filter(x=>x.priority===1).length;$('mAcil').textContent=onlyUrgent?'açık':(na||'');document.title=(na&&!sessizMi()?'('+na+') ':'')+D.title}$('boyBtn').hidden=!(open.length>sinirN&&!state._boyUyari);$('cevaplaBtn').hidden=!open.some(x=>!x._mine);
    $('barfill').style.width=Math.round(100*n/Math.max(1,tot))+'%';
    $('quick').innerHTML=oneriSeritHtml(open);
    geriSeritCiz();
  }
  // 76: Bitti, karar günlüğü. Üstte ajanın henüz işlemediği cevapların, altında ay ay eski kararlar.
  // Eski kararlar ayrı dosyada (D.kararDosya) durur, sekme açılınca iner; ondan sonra kapananlar canlı belgeyle gelir.
  const BITTI_ILK=40;let gunluk=Array.isArray(D.kararGunluk)?D.kararGunluk:null,gunlukHal='',bittiSon=[],bittiKonu='',bittiHepsi=false,gunlukHedef='';const bittiAcik=new Set();
  function gunlukListe(){const m=new Map();(gunluk||[]).concat((canli&&Array.isArray(canli.kararlar)?canli.kararlar:[])).forEach(k=>{if(k&&k.id)m.set(String(k.id),k)});
    const acik=new Set(D.items.filter(x=>!x.resolved).flatMap(x=>[x.id].concat(alanIdleri(x.id))).concat(mine().map(x=>x.id))),zm=k=>{const z=Date.parse(k.at);return isNaN(z)?-Infinity:z};
    return [...m.values()].filter(k=>!acik.has(String(k.id))).map(k=>[zm(k),k]).sort((x,y)=>x[0]===y[0]?0:(y[0]>x[0]?1:-1)).map(x=>x[1])}
  function gunlukSay(){return gunluk?gunlukListe().length:Math.max(+D.kararSay||0,gunlukListe().length)}
  const gunlukIstendi=()=>mine().some(x=>/^Eski kararlar Bitti'de görünsün/.test(x.title));
  function gunlukAl(){if(gunluk||gunlukHal||!D.kararDosya)return;gunlukHal='iniyor';
    fetch(D.kararDosya).then(x=>x.ok?x.json():Promise.reject(new Error(x.status))).then(j=>{gunluk=Array.isArray(j)?j:[];gunlukHal='';renderSafe();bittiCiz();if(!$('paletOrtu').hidden)paletCiz()}).catch(()=>{gunlukHal='hata';bittiCiz()})}
  const bittiGun=at=>{const d=new Date(at);return isNaN(d)?'':d.toLocaleDateString('tr-TR',{day:'numeric',month:'short'})},bittiAy=at=>{const d=new Date(at);return isNaN(d)?'Tarihsiz':d.toLocaleDateString('tr-TR',{month:'long',year:'numeric'})};
  const bittiSatir=(tip,ad,cevap,gun,id,durum)=>`<span class="satir-tur" aria-hidden="true">${ik(IK[tip]?tip:'design')}</span><span class="g-ad">${esc(baslik(ad))}</span><span class="g-cvp">${esc(cevap)}</span><span class="g-gun">${durum||''}${esc(gun)}</span><span class="id">${esc(id)}</span>`;
  function bittiCiz(liste){if(liste)bittiSon=liste;const kap=$('done'),ara=(($('bittiAra')||{}).value||'').trim().toLocaleLowerCase('tr'),uy=(...x)=>!ara||x.join(' ').toLocaleLowerCase('tr').includes(ara);
    if(sekme==='done')gunlukAl();const gl=gunlukListe(),konular=[...new Set(bittiSon.map(it=>konuAd(it.konu)).concat(gl.map(k=>k.k)).filter(Boolean))].sort((x,y)=>x.localeCompare(y,'tr'));
    if(bittiKonu&&!konular.includes(bittiKonu))bittiKonu='';
    $('bittiKonu').innerHTML=konular.length>1?[''].concat(konular).map(k=>`<button type="button" class="chip" data-bitti-konu="${esc(k)}" aria-pressed="${k===bittiKonu}">${esc(k||'Bütün konular')}</button>`).join(''):'';
    const yeni=bittiSon.filter(it=>{const s=state[it.id]||{};return uy(it.id,it.title,it.why,it.body,s.note,s.label,secimEtiket(it,s.choice))&&(!bittiKonu||konuAd(it.konu)===bittiKonu)});
    const eski=gl.filter(k=>uy(k.id,k.t,k.l,k.y,k.k)&&(!bittiKonu||k.k===bittiKonu)),goster=yazdirTam?(sekme==='done'?eski:[]):(bittiHepsi||ara||bittiKonu?eski:eski.slice(0,BITTI_ILK));
    let html=yeni.length?`<h3 class="g-bas">Ajanın işlemesini bekleyen</h3>`+yeni.map(it=>{if(yazdirTam)return tamKart(it,true);
      const s=state[it.id]||{};return `<article class="card done kisa" data-id="${esc(it.id)}"><button type="button" class="g-satir" data-bitti-ac="${esc(it.id)}">${bittiSatir(it.type,it.title,secimEtiket(it,s.choice)||s.note||(isText(it)?'okundu':'tamamlandı'),bittiGun(s.doneAt),it.id,durumIsaretHtml(it))}</button></article>`}).join(''):'';
    let ay='';goster.forEach(k=>{const a=bittiAy(k.at);if(a!==ay){ay=a;html+=`<h3 class="g-bas">${esc(a)}</h3>`}
      html+=`<details class="g-kayit${k.g?' gereksiz':''}" data-gunluk="${esc(k.id)}"${yazdirTam||bittiAcik.has('g:'+k.id)?' open':''}><summary class="g-satir">${bittiSatir(k.tip||(k.y==='okundu'?'report':''),k.t||k.id,k.g?'gerek kalmadı':((k.l&&k.l!=='tamam'?k.l:k.y)||'tamam'),bittiGun(k.at),k.id)}</summary><div class="g-ic">${k.l?`<p><b>Cevabın:</b> ${esc(k.l)}</p>`:''}${k.y?`<p><b>Ajan:</b> ${mdSatir(k.y)}</p>`:''}<button type="button" class="hz kucuk" data-yeniden-konus="${esc(k.id)}">Yeniden konuşalım</button></div></details>`});
    if(eski.length>goster.length&&!yazdirTam)html+=`<button type="button" class="btn ghost g-hepsi" data-bitti-hepsi>Daha eski ${eski.length-goster.length} kararı göster</button>`;
    if(gunlukHal==='iniyor')html+='<p class="small">Eski kararlar iniyor…</p>';else if(gunlukHal==='hata')html+='<p class="small">Eski kararlar inmedi. <button type="button" class="hz kucuk" data-gunluk-yeniden>Yeniden dene</button></p>';
    // odak ve çalan ses yeniden çizimde yerinde kalır
    if(+D.kararKapali>0&&!ara&&!bittiKonu&&!yazdirTam)html+=`<p class="g-kapali">${+D.kararKapali} eski karar kapalı. ${gunlukIstendi()?'İstedin; ajan açacak.':'<button type="button" class="duz" data-gunluk-iste>Ajandan iste</button>'}</p>`;
    $('bittiAra').hidden=!ara&&bittiSon.length+gl.length<8;
    const ak=document.activeElement,od=ak&&kap.contains(ak)?(ak.dataset.bittiAc?`[data-bitti-ac="${window.CSS.escape(ak.dataset.bittiAc)}"]`:(ak.matches('summary.g-satir')?`[data-gunluk="${window.CSS.escape(ak.parentNode.dataset.gunluk)}"]>summary`:'')):'';
    kutuyaYaz(kap,html||`<div class="empty">${ara||bittiKonu?'Eşleşen karar yok.':'Henüz tamamlanan yok.'}</div>`,true);
    if(od){const y=kap.querySelector(od);if(y)y.focus({preventScroll:true})}
    if(gunlukHedef&&gunlukHal!=='iniyor'){const y=kap.querySelector(`[data-gunluk="${window.CSS.escape(gunlukHedef)}"]`);gunlukHedef='';if(y){korumaSonu=Date.now()+1500;y.scrollIntoView({block:'center',behavior:yumusak()});y.firstElementChild.focus({preventScroll:true})}}}
  document.addEventListener('toggle',e=>{const x=e.target;if(!x.dataset||!x.dataset.gunluk||yazdirTam||!x.isConnected)return;bittiAcik[x.open?'add':'delete']('g:'+x.dataset.gunluk)},true);
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bitti-ac],[data-bitti-konu],[data-bitti-hepsi],[data-gunluk-yeniden],[data-yeniden-konus],[data-gunluk-iste]');if(!b)return;const d=b.dataset;
    if(d.gunlukIste!==undefined){const id='UG-'+Date.now().toString(36);state[id]={title:"Eski kararlar Bitti'de görünsün",body:'Karar günlüğünü bu defterde aç (kararGunlugu=true) ve yeniden yayınla.',from:'kullanici',createdAt:new Date().toISOString()};persist(id);render();setStatus('istek eklendi; Gönder ile bildir','ok');return}
    if(d.bittiAc){tekAc(d.bittiAc);return}
    if(d.bittiKonu!==undefined){bittiKonu=d.bittiKonu;bittiCiz();const y=document.querySelector(`#bittiKonu [data-bitti-konu="${window.CSS.escape(bittiKonu)}"]`);if(y)y.focus({preventScroll:true});return}
    if(d.bittiHepsi!==undefined){bittiHepsi=true;bittiCiz();return}
    if(d.gunlukYeniden!==undefined){gunlukHal='';bittiCiz();return}
    const k=gunlukListe().find(x=>String(x.id)===d.yenidenKonus);if(!k)return;const t=$('addTitle'),m=k.id+' kararını yeniden konuşalım: '+baslik(k.t||'')+'\n';if(!t.value.includes(m.trim()))t.value=t.value.trim()?t.value.trimEnd()+'\n'+m:m;yaprakAc('ekleOrtu');t.setSelectionRange(t.value.length,t.value.length)});
  function hepsiBitti(){const acik=D.items.filter(it=>!it.resolved&&kosulTutar(it)&&!(state[it.id]||{}).done).length;if(!acik&&!sessizMi()&&!$('haberBtn').hidden&&!$('haberBtn').disabled)$('haberBtn').classList.add('nabiz')}
  // once: düğme seçim ya da not yazmadan önceki hâl; Geri al oraya döner
  function complete(id,once){setTimeout(hepsiBitti,300);kaydet_geri('tamamlama',[id]);if(once)yigin[yigin.length-1].anlik=once;kilitle();if(tekIs===id&&tekOnce)yigin[yigin.length-1].anlik=tekOnce;sonIslem={id,ne:'Tamamlandı',t:Date.now()};
    if(ayar.tamamlaGit==='siradaki'){const sira=[...document.querySelectorAll('#open .card')].map(c=>c.dataset.id);const i=sira.indexOf(id);hedefId=sira[i+1]||sira[i-1]||null}clearTimeout(timers.get(id));timers.delete(id);state[id]=Object.assign({},state[id],{done:true,doneAt:new Date().toISOString(),later:false});persist(id);formTamamla(id,state[id].doneAt);ilkeDon=ayar.tamamlaGit!=='yerinde';
    if(tekIs===id){odakKur(false);return}
    if(odakKip){const n=prevOpen.indexOf(id);if(id===akisId){if(n>=prevOpen.length-1)akisSon=true;akisId=prevOpen[n+1]||prevOpen[n-1]||null}ilkeDon=false;render();basaDon();return}
    if(ikiSutun){const n=prevOpen.indexOf(id);if(id===seciliId)seciliId=prevOpen[n+1]||prevOpen[n-1]||null;hedefId=null;ilkeDon=false;render();satiraKay();return}
    render()}
  document.addEventListener('input',e=>{const t=e.target;
    if(t.dataset&&t.dataset.sahneNot){const id='SN-'+t.dataset.sahneNot;state[id]=Object.assign({},state[id],{not:t.value.trim()});sched(id);return}
    if(t.dataset&&t.dataset.sahneSure){const id='SN-'+t.dataset.sahneSure,v=t.value.trim();state[id]=Object.assign({},state[id]);if(v==='')delete state[id].sure;else state[id].sure=window.Math.max(0,window.Math.round(+v));sched(id);snZamanCiz();return}
    if(t.dataset&&t.dataset.cikti){const id=t.dataset.cikti,n=t.dataset.n;const kk=t.closest('.cikti')&&t.closest('.cikti').previousElementSibling;const pre=kk&&kk.querySelector('pre');
      state[id]=Object.assign({},state[id]);const c=Object.assign({},state[id].ciktilar);if(t.value.trim())c[n]={k:pre?pre.textContent.split('\n')[0].slice(0,80):'',m:t.value.slice(-8000)};else delete c[n];state[id].ciktilar=c;sched(id);return}
    if(t.dataset&&t.dataset.tuvalnot){if(!tv.id)return;const id=tv.id;const m=medya(id)[tv.n];if(!m)return;
      state[id]=Object.assign({},state[id]);const v=t.value.trim();
      if(m.k==='g'){const l=(state[id].gorseller||[]).slice();if(l[m.i])l[m.i]=Object.assign({},l[m.i],{not:v});state[id].gorseller=l}
      else if(m.k==='k')state[id].karsiNot=Object.assign({},state[id].karsiNot,{[m.j]:v});
      else state[id].ekNot=Object.assign({},state[id].ekNot,{[m.j]:v});
      $('tuvalKayit').textContent='yazılıyor…';sched(id);return}
    if(t.dataset.gerekce){const id=t.dataset.gerekce;state[id]=Object.assign({},state[id],{gerekce:t.value.trim()});sched(id);return}
    if(t.dataset.note&&!CSS.supports('field-sizing','content')){t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,innerHeight*.4)+'px'}
    if(t.dataset.step){const id=t.dataset.step;state[id]=state[id]||{};const a=(state[id].steps||[]).slice();a[+t.dataset.i]=t.checked;state[id].steps=a;sched(id);return}
    const id=t.dataset.note||t.name;if(!id)return;state[id]=state[id]||{};if(t.dataset.note)state[id].note=t.value.trim();if(t.dataset.coklu){state[id].choice=[...document.querySelectorAll(`input[data-coklu="${window.CSS.escape(id)}"]:checked`)].map(x=>x.value);sched(id);return}if(t.type==='radio'){state[id].choice=t.value;const it=D.items.find(x=>x.id===id);if(it&&it.dene){sched(id);ayarUygula(it,t.value);return}}const s=document.querySelector(`[data-saved="${id}"]`);if(s)s.textContent='';sched(id)});
  const notlar=()=>[...document.querySelectorAll('#panelOpen textarea[data-note]')];
  const kartlar=()=>[...document.querySelectorAll('#panelOpen .card')];
  function odakla(i){const k=kartlar();if(!k.length)return;
    if(ikiSutun){const once=Math.max(0,k.findIndex(c=>c.dataset.id===seciliId)),yon=document.body.classList.contains('klavye')?Math.sign(i-odak):0;document.body.classList.add('klavye');kisaAc(k[Math.max(0,Math.min(k.length-1,once+yon))].dataset.id);const c=document.querySelector('#open .sag-pano .card');if(c)c.classList.add('kfocus');return}
    odak=Math.max(0,Math.min(k.length-1,i));document.body.classList.add('klavye');
    k.forEach(c=>c.classList.remove('kfocus'));const c=k[odak];c.classList.add('kfocus');
    korumaSonu=Date.now()+1200;c.scrollIntoView({block:'start',behavior:yumusak()})}
  document.addEventListener('keydown',e=>{
    const t=e.target;
    if(t.dataset&&t.dataset.note){
      if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();state[t.dataset.note]=Object.assign({},state[t.dataset.note],{note:t.value.trim()});const dn=t.closest('.card')&&t.closest('.card').querySelector('[data-done]');if(dn)dn.click();else complete(t.dataset.note);return}
      if(e.altKey&&(e.key==='ArrowDown'||e.key==='ArrowUp')){const l=notlar(),i=l.indexOf(t),n=l[i+(e.key==='ArrowUp'?-1:1)];
        if(i>=0&&n){e.preventDefault();n.focus();korumaSonu=Date.now()+1200;n.closest('.card').scrollIntoView({block:'start',behavior:yumusak()})}}
      return;
    }
    if(!$('tuval').hidden&&(e.ctrlKey||e.metaKey)&&!e.altKey){
      if(e.key==='+'||e.key==='='||e.code==='NumpadAdd'){e.preventDefault();yakinlas(1.25);return}
      if(e.key==='-'||e.code==='NumpadSubtract'){e.preventDefault();yakinlas(1/1.25);return}
      if(e.key==='0'||e.code==='Numpad0'){e.preventDefault();yakinlas(0);return}}
    if((e.ctrlKey||e.metaKey)&&(e.key==='z'||e.key==='Z')&&!e.shiftKey){
      if(!$('tuval').hidden){e.preventDefault();
        if($('tuval').dataset.kip==='resim')cizgiGeriAl();
        return}
      if(t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&!['radio','checkbox'].includes(t.type)))return;
      e.preventDefault();geriAl();return}
    if(e.key==='Escape'){if(!$('tuval').hidden)tuvalKapatSor();return}
    if(t&&/^(AUDIO|VIDEO)$/.test(t.tagName)&&/^(Enter| |ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/.test(e.key))return; // oynatıcının tuşları
    if(!$('tuval').hidden&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
      if(t.tagName==='TEXTAREA'||t.tagName==='INPUT')return;
      e.preventDefault();medyaGec(e.key==='ArrowRight'?1:-1);return}
    if(t.dataset&&t.dataset.aciklaSoru){if(e.key==='Enter'){e.preventDefault();aciklaSor(t.dataset.aciklaSoru)}return}
    if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&t.tagName!=='BUTTON'&&t.tagName!=='A'&&t.tagName!=='SUMMARY'&&t.tagName!=='TEXTAREA'&&!(t.tagName==='INPUT'&&t.type==='checkbox')){
      const kart=t.closest&&t.closest('#panelOpen .card');
      if(kart){e.preventDefault();const b=kart.querySelector('[data-done]');if(b)b.click();else complete(kart.dataset.id);return}
    }
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==='k'||e.key==='K')){e.preventDefault();paletAc();return}
    if(editing()||e.ctrlKey||e.metaKey||e.altKey||yaprak||!$('paletOrtu').hidden||!$('ozetOrtu').hidden)return;
    if(e.key==='?'){e.preventDefault();yaprakAc('kilavuz');document.querySelector('.klavye-yardim').open=true;return}
    if(e.key==='/'){e.preventDefault();paletAc();return}
    if(e.key==='f'&&sekme==='open'){e.preventDefault();odakKur(!odakKip);return}
    if(odakKip&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&$('tuval').hidden){e.preventDefault();odakGec(e.key==='ArrowRight'?1:-1);return}
    const bu=odakKip&&document.querySelector('#open .card.odak-bu');if(odakKip&&(!bu||e.key==='j'||e.key==='k')){if(bu)odakGec(e.key==='j'?1:-1);return}
    const k=kartlar();if(!k.length)return;
    if(e.key==='j'||e.key==='ArrowDown'&&e.shiftKey){e.preventDefault();odakla(odak+1);return}
    if(e.key==='k'||e.key==='ArrowUp'&&e.shiftKey){e.preventDefault();odakla(odak-1);return}
    if(e.key==='Enter'&&/^(BUTTON|A|SUMMARY|INPUT|SELECT|TEXTAREA|LABEL)$/.test(t.tagName))return; // düğmede Enter düğmenindir
    if(!bu&&(odak<0||!k[odak])){if(e.key==='Enter'||/^[1-9]$/.test(e.key)){odakla(0)}else return}
    const kart=bu||k[odak];if(!kart)return;const id=kart.dataset.id;
    if(kart.classList.contains('kisa')&&(e.key==='Enter'||e.key==='n'||e.key==='c'||/^[1-9]$/.test(e.key))){e.preventDefault();if(ikiSutun){kisaAc(id);return}acikKart.add(id);render(true);setTimeout(()=>odakla(odak),60);return}
    if(e.key==='n'){e.preventDefault();const n=kart.querySelector('textarea[data-note]');if(n)n.focus();return}
    if(e.key==='c'){e.preventDefault();const mb=kart.querySelector('.min-btn');if(mb)mb.click();return}
    if(e.key==='Enter'){e.preventDefault();const b=kart.querySelector('[data-done]');if(b)b.click();else complete(id);if(!bu)setTimeout(()=>odakla(odak),60);return}
    if(/^[1-9]$/.test(e.key)){const r=kart.querySelectorAll('.opts input')[+e.key-1];
      if(r){e.preventDefault();r.checked=r.type==='checkbox'?!r.checked:true;r.dispatchEvent(new Event('input',{bubbles:true}))}}
  });
  document.addEventListener('click',e=>{
    const kp=e.target.closest('[data-kopyala]');if(kp){e.preventDefault();e.stopPropagation();kopyala(kp);return}
    const kl=e.target.closest('a[href="#kilavuz"]');if(kl){e.preventDefault();yaprakAc('kilavuz');return}
    const satir=e.target.closest('#strip .row');
    if(satir&&!e.target.closest('button')){const id=satir.dataset.id;kaydet_geri('açma',[id]);state[id]=Object.assign({},state[id],{collapsed:false});persist(id);render();vurgula(id);return}
    const ekAc=e.target.closest('[data-ek-ac]');
    if(ekAc){medyaAc(ekAc.dataset.ekAc,+ekAc.dataset.j);return}
    const ac=e.target.closest('[data-gorsel-ac]');
    if(ac&&!e.target.closest('.gorsel-sil')){const id=ac.dataset.gorselAc;medyaAc(id,((maddeBul(id)||{}).ekler||[]).length+(+ac.dataset.i));return}
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.min){const id=b.dataset.min;kaydet_geri('küçültme',[id]);const kapaniyor=!(state[id]||{}).collapsed;state[id]=Object.assign({},state[id],{collapsed:kapaniyor});persist(id);ilkeDon=kapaniyor;render();return}
    if(b.dataset.done){const id=b.dataset.done;const k=document.querySelector(`textarea[data-note="${id}"]`);if(k)state[id]=Object.assign({},state[id],{note:k.value.trim()});const once=anlikAl([id]);
      if(b.dataset.oneriyle){const it=maddeBul(id);if(it&&it.recv&&!state[id].choice&&!state[id].note&&!(state[id].gorseller||[]).length)state[id]=Object.assign({},state[id],{choice:it.recv})}
      if(eksikMi(id))return;
      complete(id,once);return}
    if(b.dataset.kesin){const id=b.dataset.kesin;state[id]=Object.assign({},state[id],{kesin:new Date().toISOString()});persist(id);render();setStatus('kesinleşti','ok');return}
    if(b.dataset.gerekceAc){const id=b.dataset.gerekceAc;const c=b.closest('.card');b.closest('details').open=false;kutuAc(c,'.gerekce-sar');return}
    if(b.dataset.gereksiz){const id=b.dataset.gereksiz;b.closest('details').open=false;const once=anlikAl([id]);state[id]=Object.assign({},state[id],{gereksiz:true,note:'Bu soru gereksizdi; bu türde sen karar ver, ⚙ olarak bildir'});complete(id,once);setStatus('ajan bu tür soruları artık kendisi karara bağlar','ok');return}
    if(b.dataset.bag){const id=b.dataset.bag;b.closest('details').open=false;let u=D.url||'';if(!u)try{u=(window.top===window?location.href:document.referrer||location.href).split('#')[0]}catch(e){u=location.href.split('#')[0]}
      navigator.clipboard.writeText(u+'#'+id).then(()=>setStatus('bağlantı kopyalandı','ok'),()=>setStatus('kopyalanamadı','uyari'));return}
    if(b.dataset.reopen){const id=b.dataset.reopen;kaydet_geri('geri açma',[id]);const cur=state[id]||{};const h=(cur.history||[]).concat([{choice:cur.choice,note:cur.note,doneAt:cur.doneAt}]).slice(-5);state[id]=Object.assign({},cur,{done:false,history:h});persist(id);alanIdleri(id).forEach(a=>{if((state[a]||{}).done){state[a]=Object.assign({},state[a],{done:false});persist(a)}});seciliId=akisId=id;akisSon=false;if(tekIs)odakSifirla(false);setSekme('open');render();vurgula(id);setStatus('yeniden açıldı','ok')}
    if(b.dataset.geriAl!==undefined){sonIslem=null;geriAl();return}
    if(b.dataset.devam){const id=b.dataset.devam;if(acikRapor.has(id))acikRapor.delete(id);else acikRapor.add(id);render();if(!acikRapor.has(id))vurgula(id);return}
    if(b.id==='suzBtn'){const t=document.querySelector('.tools');t.classList.toggle('acik');b.setAttribute('aria-expanded',t.classList.contains('acik'));return}
    if(b.dataset.gorselEkle){bekleyenId=b.dataset.gorselEkle;$('dosya').click();return}
    if(b.dataset.gorselSil){const id=b.dataset.gorselSil,i=+b.dataset.i;
      const liste=((state[id]||{}).gorseller||[]).slice();if(!liste[i])return;
      kaydet_geri('görsel silme',[id]);liste.splice(i,1);
      state[id]=Object.assign({},state[id],{gorseller:liste});persist(id);render();geriDuyur('Görsel kaldırıldı');return}
    if(b.dataset.sekme){setSekme(b.dataset.sekme);return}
    if(b.dataset.later){const id=b.dataset.later;if(odakKip&&id===akisId){const n=prevOpen.indexOf(id);if(prevOpen[n+1])akisId=prevOpen[n+1];else akisSon=true}kaydet_geri('sonraya atma',[id]);state[id]=Object.assign({},state[id],{later:true});persist(id);render();geriDuyur('Sonraya atıldı')}
    if(b.dataset.pin){const id=b.dataset.pin;pins[id]=!(pins[id]!==undefined?pins[id]:true);const c=b.closest('.card');c.classList.toggle('pin',pins[id]);b.setAttribute('aria-pressed',pins[id])}
  });
  // ── sürükle-bırak sıralama (pointer: fare + dokunma)
  let drag=null, dragOnce=null;const siraOku=()=>[...document.querySelectorAll('#open .card,#open .satir-yer')].filter(c=>!c.closest('.sag-pano')).map(c=>c.dataset.id||c.dataset.yer);
  document.addEventListener('pointerdown',e=>{const h=e.target.closest('.drag');if(!h)return;if(filter!=='all'||onlyUrgent){setStatus('sıralamak için süzgeci kapat','');return}
    const card=h.closest('.card,.satir-yer');drag={id:h.dataset.drag,card};dragOnce=siraOku();card.classList.add('dragging');h.setPointerCapture(e.pointerId);e.preventDefault()});
  document.addEventListener('pointermove',e=>{if(!drag)return;if(!cerceveModu()){if(e.clientY<90)window.scrollBy(0,-14);else if(e.clientY>window.innerHeight-90)window.scrollBy(0,14)}
    const el=document.elementFromPoint(e.clientX,e.clientY);const over=el&&!el.closest('.sag-pano')&&el.closest('#open .card,#open .satir-yer');
    document.querySelectorAll('#open .card,#open .satir-yer').forEach(c=>c.classList.remove('drop-before','drop-after'));
    if(!over||over===drag.card)return;const r=over.getBoundingClientRect();const before=e.clientY<r.top+r.height/2;
    over.classList.add(before?'drop-before':'drop-after');over.parentNode.insertBefore(drag.card,before?over:over.nextSibling)});
  const endDrag=()=>{if(!drag)return;drag.card.classList.remove('dragging');document.querySelectorAll('#open .card,#open .satir-yer').forEach(c=>c.classList.remove('drop-before','drop-after'));
    const ids=siraOku();drag=null;
    if(JSON.stringify(ids)===JSON.stringify(dragOnce))return;kaydet_geri('sıra değişikliği',['_sira']);state._sira={ids};persist('_sira');render()};
  document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
  $('addBtn').addEventListener('click',()=>{const x=$('addTitle').value.trim();if(!x){$('addTitle').focus();return}const i=x.indexOf('\n'),ilk=i<0?x:x.slice(0,i).trim(),uzun=ilk.length>140;
    const id='UG-'+Date.now().toString(36);state[id]={title:uzun?ilk.slice(0,120).replace(/\s+\S*$/,'')+'…':ilk,body:uzun?x:(i<0?'':x.slice(i+1).trim()),from:'kullanici',createdAt:new Date().toISOString()};$('addTitle').value='';persist(id);yaprakKapat();render();setStatus('eklendi; ajan bir sonraki okumada görür','ok')});
  function kararMetni(){
    const ad=o=>o?o.t:'';
    const sat=D.items.filter(it=>!it.resolved).map(it=>{
      const st=state[it.id]||{};
      if(!st.done&&!st.choice&&!st.note&&!dosyaNotlari(it.id).length)return null;
      const taslak=st.done?'':' (taslak, tamamlanmadı)';
      const sec=st.choice&&secimEtiket(it,st.choice)?secimEtiket(it,st.choice):(st.done?'tamamlandı':'');
      return it.id+' '+it.title+' → '+sec+taslak+(st.note?'\n   not: '+st.note.replace(/\n/g,' '):'')+dosyaNotlari(it.id).map(n=>'\n   '+n.ad+': '+n.not.replace(/\n/g,' ')).join('');
    }).filter(Boolean);
    const bos=D.items.filter(it=>!it.resolved&&!(state[it.id]||{}).done).map(it=>it.id);
    return [D.title+' ('+D.id+')',''].concat(sat).concat(bos.length?['','Cevapsız: '+bos.join(', ')]:[]).join('\n');
  }
  $('copy').addEventListener('click',async()=>{const txt=kararMetni();try{await navigator.clipboard.writeText(txt);setStatus('kararlar kopyalandı','ok')}catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();setStatus('kararlar kopyalandı','ok')}});
  // ── en üste çık
  const kendiKayar=()=>document.documentElement.scrollHeight>window.innerHeight+2;
  function tepeGoster(){$('tepeBtn').hidden=!kendiKayar()||window.scrollY<1600||odakKip}
  $('tepeBtn').addEventListener('click',()=>{korumaSonu=Date.now()+1200;$('tepe').scrollIntoView({block:'start',behavior:yumusak()})});
  window.addEventListener('scroll',tepeGoster,{passive:true});
  window.addEventListener('resize',tepeGoster);
  setTimeout(tepeGoster,400);

  // ── görseller
  function kucult(dosya){
    return new Promise((coz,hata)=>{
      const fr=new FileReader();
      fr.onload=()=>{const im=new Image();
        im.onload=()=>{const en=1600,o=Math.min(1,en/Math.max(im.width,im.height));
          const c=document.createElement('canvas');c.width=Math.round(im.width*o);c.height=Math.round(im.height*o);
          c.getContext('2d').drawImage(im,0,0,c.width,c.height);
          c.toBlob(b=>b?coz({blob:b,veri:c.toDataURL('image/jpeg',.86),w:c.width,h:c.height}):hata(new Error('görsel dönüştürülemedi')),'image/jpeg',.86)};
        im.onerror=()=>hata(new Error('görsel okunamadı'));im.src=fr.result};
      fr.onerror=()=>hata(new Error('dosya okunamadı'));fr.readAsDataURL(dosya);
    });
  }
  const AZAMI_MB=20;
  // 73: yüklenen dosyanın türü MIME'den, yoksa uzantıdan; tanınmayan (zip, pptx) eklenmez
  function yukTuru(f){const e=uzanti(f.name||''),t=f.type||'';if(t==='application/pdf'||e==='pdf')return'pdf';if(t.startsWith('video/'))return'video';if(t.startsWith('audio/'))return'ses';if(t.startsWith('image/'))return'resim';
    const m=e?medyaTuru('x.'+e):'dosya';return ['ses','video','tablo','belge','kod','metin','3d','resim'].includes(m)?m:null}
  async function gorselEkle(id,dosyalar){
    const tumu=[...dosyalar].filter(Boolean);
    const liste=tumu.filter(f=>yukTuru(f));
    if(!liste.length){if(tumu.length)setStatus('bu dosya türü eklenmez; görsel, video, ses, PDF, tablo, Word, metin ya da 3D model','uyari');return}
    setStatus('yükleniyor…');
    const eski=(state[id]&&state[id].gorseller)?state[id].gorseller.slice():[];
    for(const f of liste){
      try{
        let kayit;
        if(f.type.startsWith('image/')&&f.type!=='image/gif'){
          const k=await kucult(f);
          if(varliklar){const v=await varliklar.upload(k.blob);kayit={id:v.id,url:v.url,w:k.w,h:k.h}}
          else kayit={url:k.veri,w:k.w,h:k.h,yerel:true};
          kayit.ad=(f.name&&!/^image\.(png|jpe?g|webp)$/i.test(f.name))?f.name.replace(/\.[^.]+$/,''):'Ekran görüntüsü '+(eski.length+1);
        } else {
          const tr=yukTuru(f);
          if(f.size>AZAMI_MB*1048576){setStatus(f.name+' '+Math.round(f.size/1048576)+' MB; sınır '+AZAMI_MB+' MB, kısaltıp ya da sıkıştırıp ekle','uyari');continue}
          if(!varliklar){setStatus(turAd[tr]+' yalnız bağlantılı defterde eklenir; bu tarayıcıda yalnız görsel','uyari');continue}
          const v=await varliklar.upload(f);kayit={id:v.id,url:v.url,tur:tr,uz:uzanti(f.name),ad:(f.name||turAd[tr]).replace(/\.[^.]+$/,'')};
        }
        eski.push(kayit);
      }catch(e){setStatus('eklenemedi: '+(e&&(e.code||e.message)||''),'uyari');return}
    }
    if(eski.length===((state[id]&&state[id].gorseller)||[]).length)return;
    kaydet_geri('görsel ekleme',[id]);
    state[id]=Object.assign({},state[id],{gorseller:eski});
    await persist(id);render();
    setStatus(varliklar?'eklendi':'eklendi (yalnız bu tarayıcıda)','ok');
  }
  $('dosya').addEventListener('change',e=>{const id=bekleyenId;bekleyenId=null;if(id&&e.target.files.length)gorselEkle(id,e.target.files);e.target.value=''});
  document.addEventListener('paste',e=>{
    const t=e.target;if(!t.dataset||!t.dataset.note)return;
    const d=[...(e.clipboardData&&e.clipboardData.items||[])].filter(i=>i.kind==='file'&&(i.type.startsWith('image/')||i.type.startsWith('video/')||i.type==='application/pdf')).map(i=>i.getAsFile());
    if(d.length){e.preventDefault();gorselEkle(t.dataset.note,d)}
  });

  // karta dosya sürükle bırak
  let birakKart=null;
  const dosyaVar=e=>e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files');
  document.addEventListener('dragover',e=>{if(!dosyaVar(e))return;const k=e.target.closest&&e.target.closest('#panelOpen .card');
    if(birakKart&&birakKart!==k){birakKart.classList.remove('birak');birakKart=null}
    if(k){e.preventDefault();e.dataTransfer.dropEffect='copy';k.classList.add('birak');birakKart=k}});
  document.addEventListener('dragleave',e=>{if(birakKart&&!birakKart.contains(e.relatedTarget)){birakKart.classList.remove('birak');birakKart=null}});
  document.addEventListener('drop',e=>{if(!dosyaVar(e))return;const k=e.target.closest&&e.target.closest('#panelOpen .card');
    if(birakKart){birakKart.classList.remove('birak');birakKart=null}
    if(!k)return;e.preventDefault();gorselEkle(k.dataset.id,e.dataTransfer.files)});

  // ── tam ekran görsel ve çizim
  // Çizgiler veri olarak saklanır; ham görsel hiç bozulmaz, kayıtta ham + çizgiler birleştirilir.
  let tv={id:null,i:-1,im:null,cizgiler:[],renk:'#FF453A',kalin:5,aktif:null};
  const KALINLIK=[{ad:'ince',v:3},{ad:'orta',v:5},{ad:'kalın',v:9}];let kalinIdx=1;
  // 72.1 (D202): kalem; şeritte son kullanılan üç renk, "+" ile süzülen panel: 12 renk, kalınlık, fosforlu
  const KALEM=[['Kırmızı','#FF453A'],['Turuncu','#FF9F0A'],['Sarı','#FFD60A'],['Yeşil','#32D74B'],['Turkuaz','#2DE2C6'],['Gök','#64D2FF'],['Mavi','#2F7BFF'],['Mor','#BF5AF2'],['Pembe','#FF2D92'],['Beyaz','#FFFFFF'],['Gri','#8E8E93'],['Siyah','#111111']];
  const renkAd=h=>(KALEM.find(k=>k[1]===h)||['Renk'])[0];
  let kalemSon=(()=>{try{const v=JSON.parse(localStorage.getItem('kd-kalem')||'null');if(Array.isArray(v)&&v.length&&v.every(h=>KALEM.some(k=>k[1]===h)))return v.slice(0,3)}catch(e){}return ['#FF453A','#FFD60A','#64D2FF']})();
  function renkHizliCiz(){$('renkHizli').innerHTML=kalemSon.map(h=>`<button type="button" class="renk" data-renk="${h}" aria-pressed="${h===tv.renk}" style="background:${h}" aria-label="${renkAd(h)}" title="${renkAd(h)}"></button>`).join('')}
  function kalemCiz(){$('rpRenkler').innerHTML=KALEM.map(([ad,h])=>`<button type="button" class="renk" data-renk="${h}" aria-pressed="${h===tv.renk}" style="background:${h}" aria-label="${ad}" title="${ad}"></button>`).join('');
    $('rpKalin').innerHTML=KALINLIK.map((k,i)=>`<button type="button" data-kalin-sec="${i}" aria-pressed="${i===kalinIdx}" aria-label="Kalınlık: ${k.ad}" title="${k.ad}"><span style="width:${k.v+3}px;height:${k.v+3}px"></span></button>`).join('');
    document.querySelector('[data-fosfor]').setAttribute('aria-pressed',String(!!tv.fosfor))}
  function renkSec(h){tv.renk=h;kalemSon=[h].concat(kalemSon.filter(x=>x!==h)).slice(0,3);try{localStorage.setItem('kd-kalem',JSON.stringify(kalemSon))}catch(_){}renkHizliCiz();kalemCiz()}
  function kalemAc(ac){const p=$('renkPaneli'),b=$('paletBtn');if(ac===undefined)ac=p.hidden;p.hidden=!ac;b.setAttribute('aria-expanded',String(ac));if(!ac)return;kalemCiz();
    const t=$('tuval').getBoundingClientRect(),g=b.getBoundingClientRect();p.style.top=Math.round(g.bottom-t.top+6)+'px';p.style.left=Math.round(Math.max(8,Math.min(g.left-t.left,t.width-p.offsetWidth-8)))+'px'}
  let cizimZaman=null, cizimKaydediyor=false;

  function gorselYukle(url){
    return new Promise((coz,hata)=>{
      (async()=>{
        let src=url;
        if(!/^data:/.test(url)){
          // aynı kaynaktan blob olarak al: tuval kirlenmez, kayıt engellenmez
          const r=await fetch(url,{credentials:'same-origin'});
          if(!r.ok)throw new Error('görsel indirilemedi ('+r.status+')');
          src=URL.createObjectURL(await r.blob());
        }
        const im=new Image();
        im.onload=()=>{if(src!==url)URL.revokeObjectURL(src);coz(im)};
        im.onerror=()=>hata(new Error('görsel açılamadı'));
        im.src=src;
      })().catch(hata);
    });
  }
  function cizgileriCiz(x,gen,yuk,olcek){
    x.lineCap='round';x.lineJoin='round';
    tv.cizgiler.forEach(c=>{
      x.strokeStyle=c.renk;x.lineWidth=Math.max(1.5,c.kalin*olcek);
      x.beginPath();
      c.n.forEach((n,i)=>i?x.lineTo(n[0]*gen,n[1]*yuk):x.moveTo(n[0]*gen,n[1]*yuk));
      if(c.n.length===1)x.lineTo(c.n[0][0]*gen+.1,c.n[0][1]*yuk);
      x.stroke();
    });
  }
  function igneleriCiz(x,gen,yuk,olcek){(tv.igneler||[]).forEach((g,k)=>{const r=Math.max(10,15*olcek*(gen/1200));
    x.beginPath();x.arc(g.x*gen,g.y*yuk,r,0,Math.PI*2);x.fillStyle='#E23E2C';x.fill();x.lineWidth=Math.max(2,r/6);x.strokeStyle='#fff';x.stroke();
    x.fillStyle='#fff';x.font='700 '+Math.round(r*1.1)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(k+1),g.x*gen,g.y*yuk+1)})}
  function tuvalCiz(){
    if(!tv.im)return;
    const c=$('tuvalKanvas'),x=c.getContext('2d');
    x.clearRect(0,0,c.width,c.height);x.drawImage(tv.im,0,0,c.width,c.height);
    cizgileriCiz(x,c.width,c.height,c.width/tv.im.naturalWidth);
    igneleriCiz(x,c.width,c.height,1);
  }
  function igneListesi(){const l=$('igneListe');const ig=tv.igneler||[];const goster=$('tuval').dataset.kip==='resim'&&ig.length;
    l.hidden=!goster;if(!goster){l.innerHTML='';return}
    l.innerHTML=ig.map((g,k)=>`<div class="igne-satir"><span class="igne-no">${k+1}</span><input data-igne="${k}" value="${esc(g.not||'')}" placeholder="${k+1} numaralı noktaya not" aria-label="İğne ${k+1} notu"><button type="button" class="igne-sil" data-igne-sil="${k}" aria-label="İğneyi kaldır">✕</button></div>`).join('')}
  function igneKaydet(){const id=tv.id,i=tv.i;const l=((state[id]||{}).gorseller||[]).slice();if(!l[i])return;
    l[i]=Object.assign({},l[i],{igneler:(tv.igneler||[]).map(g=>({x:+g.x.toFixed(4),y:+g.y.toFixed(4),not:g.not||''}))});
    state[id]=Object.assign({},state[id],{gorseller:l});sched(id)}
  $('igneListe').addEventListener('input',e=>{const k=e.target.dataset.igne;if(k===undefined)return;tv.igneler[+k].not=e.target.value;igneKaydet()});
  $('igneListe').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.igne!==undefined){e.preventDefault();e.target.blur()}});
  $('igneListe').addEventListener('click',e=>{const k=e.target.dataset.igneSil;if(k===undefined)return;tv.igneler.splice(+k,1);igneKaydet();tuvalCiz();igneListesi();cizimPlanla()});
  // ── tam ekran görüntüleyici: aynı maddenin ekleri ve görselleri arasında ← →
  let gosterimNo=0;
  function tuvalBaslik(id){
    const m=medya(id)[tv.n]||{};
    $('tuvalSoru').textContent='Not: '+(m.ad||'dosya');
    $('tuvalNot').value=m.not||'';
    $('tuvalKayit').textContent='';
  }
  function tuvalGoster(id,kip){
    if(!$('renkHizli').childElementCount){tv.renk=kalemSon[0];renkHizliCiz()}
    const t=$('tuval'),ilk=t.hidden;t.dataset.kip=kip;tuvalBaslik(id);zoomUygula();
    if(ilk){
      if(cerceveModu()){const kart=document.querySelector(`.card[data-id="${id}"] .gorseller`);if(kart){t.classList.add('yerinde');kart.insertAdjacentElement('afterend',t)}}}
    const l=medya(id),n=tv.n;
    $('medyaSayac').textContent=l.length>1?(n+1)+' / '+l.length:'';
    const adOz=l[n]&&l[n].k==='g';const gir=$('medyaAdGir');gir.hidden=!adOz;if(adOz)gir.value=l[n].ad;
    $('medyaAd').textContent=adOz?(l[n].tur!=='resim'?turAd[l[n].tur]+':':''):((l[n]&&l[n].tur!=='resim'?turAd[l[n].tur]+': ':'')+((l[n]&&l[n].ad)||''));
    document.querySelectorAll('.medya-ok').forEach(b=>b.hidden=l.length<2);
    const m=l[n]||{};
    $('kareBtn').hidden=!(kip==='video'||kip==='pdf'||kip==='gorsel');
    {const ka=kip==='pdf'?'Bu sayfaya çiz':(kip==='video'?'Bu kareyi çiz':'Kopyasına çiz');$('kareBtn').title=ka;$('kareBtn').setAttribute('aria-label',ka)}
    $('indirBtn').hidden=kip==='dosya'||m.tur==='baglanti'||/^https?:/i.test(String(m.url||''))&&m.tur!=='resim'&&m.tur!=='video';
    const ayri=$('medyaAyri');ayri.hidden=kip==='resim';if(!ayri.hidden){try{ayri.href=new URL(m.url,location.href).href}catch(e){ayri.removeAttribute('href')}}
    $('tuvalIpucu').textContent=(l.length>1?'← → geçer · ':'')+'Esc kapatır';
    t.hidden=false;if(!t.classList.contains('yerinde'))document.documentElement.classList.add('tuval-acik');
    if(ilk||(document.activeElement&&document.activeElement.tagName==='IFRAME'))try{t.focus({preventScroll:true})}catch(_){}
    if(ilk&&t.classList.contains('yerinde')){korumaSonu=Date.now()+1200;t.scrollIntoView({block:'start',behavior:yumusak()})}
  }
  function medyaTemizle(){const k=$('medyaKutu');k.querySelectorAll('video').forEach(v=>{try{v.pause();v.removeAttribute('src');v.load()}catch(e){}});
    if(tv.pdf){try{tv.pdf.destroy()}catch(e){}tv.pdf=null}k.innerHTML=''}
  const zHafiza=new Map();const zAnahtar=(id,m)=>id+'|'+(m.k==='k'?'karsilastir':m.url);
  function zKaydet(){const m=medya(tv.id)[tv.n],kap=kaydirKap();if(!m)return;if((tv.z||1)===1||!kap){zHafiza.delete(zAnahtar(tv.id,m));return}
    zHafiza.set(zAnahtar(tv.id,m),{z:tv.z,fx:(kap.scrollLeft+kap.clientWidth/2)/Math.max(1,kap.scrollWidth),fy:(kap.scrollTop+kap.clientHeight/2)/Math.max(1,kap.scrollHeight)})}
  async function zYukle(){const m=medya(tv.id)[tv.n];if(!m)return;const h=zHafiza.get(zAnahtar(tv.id,m));if(!h)return;
    const im=$('medyaKutu').querySelector('img');if(im&&!im.complete)await new Promise(r=>{im.addEventListener('load',r,{once:true});im.addEventListener('error',r,{once:true})});
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));yakinlas(h.z/(tv.z||1));const kap=kaydirKap();
    if(kap){kap.scrollLeft=h.fx*kap.scrollWidth-kap.clientWidth/2;kap.scrollTop=h.fy*kap.scrollHeight-kap.clientHeight/2}}
  async function medyaGec(yon){const l=medya(tv.id);if(l.length<2)return;const notta=document.activeElement===$('tuvalNot');
    zKaydet();await medyaAc(tv.id,(tv.n+yon+l.length)%l.length);await zYukle();
    if(notta)$('tuvalNot').focus({preventScroll:true});else if(!$('tuval').contains(document.activeElement))try{$('tuval').focus({preventScroll:true})}catch(_){}}
  async function medyaAc(id,n){
    const l=medya(id);if(!l.length)return;n=((n%l.length)+l.length)%l.length;const m=l[n];if(m.k!=='g')medyaGorIsaretle(m.url);
    if(!$('tuval').hidden){clearTimeout(cizimZaman);if(bekleyenCizim)await cizimKaydet()}
    const no=++gosterimNo;medyaTemizle();if(!$('tuval').hidden)$('tuvalKayit').textContent='';
    tv=Object.assign({},tv,{id,n,im:null,aktif:null,z:1,el:false,taban:null,igneler:[]});zoomUygula();igneListesi();
    if(m.tur==='resim'&&m.k==='g')return tuvalAc(id,m.i,no);
    const k=$('medyaKutu');
    if(m.tur==='resim'){const im=new Image();im.alt=m.ad||'';im.onerror=()=>{if(no!==gosterimNo)return;k.innerHTML='<div class="dosya-kart"><p><b>'+esc(m.ad||'Görsel')+'</b></p><p>Bu görsel biçimi bu tarayıcıda açılmıyor'+(/^(heic|heif|tiff?)$/.test(m.uz||'')?' ('+esc(m.uz.toUpperCase())+'; Safari açar, Chrome açmaz)':'')+'. İndirip aç ya da JPEG, PNG olarak ekle.</p><p><button type="button" class="btn" data-ciz="indir">İndir</button></p></div>'};im.src=m.url;k.appendChild(im);tuvalGoster(id,'gorsel');setStatus('');return}
    if(m.tur==='ses'){const d=document.createElement('div');d.className='ses-sahne';d.innerHTML='<p class="ses-sahne-ad">'+esc(m.ad||'Ses')+'</p><audio controls preload="metadata" src="'+esc(m.url)+'"></audio>'+oynatBar();k.appendChild(d);tuvalGoster(id,'ses');setStatus('');return}
    if(m.tur==='tablo'){tuvalGoster(id,'tablo');setStatus('tablo açılıyor…');
      try{const sayfalar=await tabloOku(m);if(no!==gosterimNo)return;k.appendChild(tabloGorunum(sayfalar));setStatus('')}
      catch(e){if(no===gosterimNo){k.innerHTML='<p class="medya-not">Tablo burada açılamadı ('+esc(e&&e.message||'')+'). İndirip aç.</p>';setStatus('tablo açılamadı','')}}
      return}
    if(m.tur==='belge'){tuvalGoster(id,'metin');setStatus('belge açılıyor…');
      try{const M=await betikYukle('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js','mammoth');const r=await fetch(m.url,{credentials:'same-origin'});if(!r.ok)throw new Error(r.status);
        const sonuc=await M.convertToHtml({arrayBuffer:await r.arrayBuffer()});if(no!==gosterimNo)return;const d=document.createElement('div');d.className='md-okuma body';d.innerHTML=temizHtml(sonuc.value);k.appendChild(d);setStatus('')}
      catch(e){if(no===gosterimNo){k.innerHTML='<p class="medya-not">Belge burada açılamadı ('+esc(e&&e.message||'')+'). İndirip aç.</p>';setStatus('belge açılamadı','')}}
      return}
    if(m.tur==='3d'){tuvalGoster(id,'3d');setStatus('model açılıyor…');
      try{await import('https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js');if(no!==gosterimNo)return;const mv=document.createElement('model-viewer');
        mv.setAttribute('src',m.url);mv.setAttribute('camera-controls','');mv.setAttribute('touch-action','none');mv.setAttribute('shadow-intensity','1');mv.setAttribute('alt',m.ad||'3D model');mv.className='model-sahne';k.appendChild(mv);setStatus('model: sürükle döndür, iki parmakla yakınlaş','ok')}
      catch(e){if(no===gosterimNo){k.innerHTML='<p class="medya-not">Model burada açılamadı. İndirip aç.</p>';setStatus('model açılamadı','')}}
      return}
    if(m.tur==='dosya'||m.tur==='paket'){const d=document.createElement('div');d.className='dosya-kart';d.innerHTML='<p><b>'+esc(m.ad)+'</b></p><p>'+(m.tur==='paket'?esc((m.dosyalar||[]).length+' dosya; İndir deyince tek zip olarak gelir.'):'Bu dosya defterde gösterilemez; bilgisayarına indir.')+'</p><p><button type="button" class="btn" data-ciz="indir">İndir</button></p><p class="small">İndirme açılmazsa üstteki "Ayrı sekmede aç".</p>';k.appendChild(d);tuvalGoster(id,'dosya');setStatus('');return}
    if(m.tur==='baglanti'){const d=document.createElement('div');d.className='baglanti-kart';d.innerHTML='<p><b>'+esc(m.ad)+'</b></p><p>Bu ek bir bağlantı; defterin içinde açılmaz.</p><p><a class="btn" href="'+esc(m.url)+'" target="_blank" rel="noopener">Bağlantıyı aç</a></p><p class="small"><a href="'+esc(m.url)+'" target="_blank" rel="noopener">'+esc(m.url)+'</a></p><p class="small">Notunu aşağıya yaz; bu bağlantıya kaydedilir.</p>';k.appendChild(d);tuvalGoster(id,'baglanti');setStatus('');return}
    if(m.tur==='video'){const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.src=m.url;k.appendChild(v);k.insertAdjacentHTML('beforeend',oynatBar());tuvalGoster(id,'video');setStatus('');return}
    if(m.tur==='html'){tuvalGoster(id,'html');setStatus('sayfa açılıyor…');
      try{const r=await fetch(m.url,{credentials:'same-origin'});if(!r.ok)throw new Error(r.status);let h=await r.text();if(no!==gosterimNo)return;
        const taban=new URL(m.url,location.href).href.replace(/[^/]*$/,'');
        const bas='<base href="'+taban+'">'+KOPRU;
        h=/<head[^>]*>/i.test(h)?h.replace(/<head[^>]*>/i,x=>x+bas):bas+h;
        const sahne=document.createElement('div');sahne.className='html-sahne';const boy=document.createElement('div');boy.className='html-boy';
        const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts allow-popups allow-forms allow-modals');f.title=m.ad||'sayfa';f.srcdoc=h;
        const kapak=document.createElement('div');kapak.className='el-kapak';boy.appendChild(f);boy.appendChild(kapak);sahne.appendChild(boy);k.appendChild(sahne);htmlBoyutla();setStatus('')}
      catch(e){if(no===gosterimNo){k.innerHTML='<p class="medya-not">Sayfa burada açılamadı. "Ayrı sekmede aç" ile dene.</p>';setStatus('sayfa açılamadı','')}}
      return}
    if(m.tur==='metin'||m.tur==='kod'){tuvalGoster(id,'metin');setStatus('metin açılıyor…');
      try{const r=await fetch(m.url,{credentials:'same-origin'});if(!r.ok)throw new Error(r.status);const x=await r.text();if(no!==gosterimNo)return;
        const d=document.createElement('div');d.className='md-okuma body';d.innerHTML=m.tur==='kod'||/^txt$/.test(m.uz||'')?'<pre class="kod-okuma">'+esc(x)+'</pre>':md(x);k.appendChild(d);setStatus('')}
      catch(e){if(no===gosterimNo){k.innerHTML='<p class="medya-not">Metin burada açılamadı. "Ayrı sekmede aç" ile dene.</p>';setStatus('metin açılamadı','')}}
      return}
    if(m.tur==='pdf'){tuvalGoster(id,'pdf');setStatus('PDF açılıyor…');
      try{await pdfGoster(m.url,k,no)}catch(e){if(no===gosterimNo){k.innerHTML='<p class="medya-not">PDF burada açılamadı ('+esc(e&&e.message||'')+'). "Ayrı sekmede aç" ile dene.</p>';setStatus('PDF açılamadı','')}}
      return}
  }
  // 73: oynatıcı çubuğu (hız, zaman notu), dış kütüphane yükleme, tablo okuma, güvenli HTML
  function oynatBar(){return '<div class="oynat-bar" role="group" aria-label="Oynatma">'+[0.75,1,1.25,1.5].map(h=>'<button type="button" class="hz kucuk" data-hiz="'+h+'" aria-pressed="'+(h===1)+'">'+String(h).replace('.',',')+'×</button>').join('')+'<button type="button" class="hz kucuk" data-tuval-zaman title="Şu anki saniyeyi dosya notuna yaz">+ zaman notu</button></div>'}
  const betikSoz=new Map();
  function betikYukle(url,ad){if(window[ad])return Promise.resolve(window[ad]);if(!betikSoz.has(url))betikSoz.set(url,new Promise((ok,ret)=>{const b=document.createElement('script');b.src=url;b.async=true;b.onload=()=>window[ad]?ok(window[ad]):ret(new Error('yüklenemedi'));b.onerror=()=>{betikSoz.delete(url);ret(new Error('kütüphane inmedi'))};document.head.appendChild(b)}));return betikSoz.get(url)}
  function temizHtml(h){const d=new DOMParser().parseFromString('<div>'+h+'</div>','text/html'),k=d.body.firstChild;k.querySelectorAll('script,style,iframe,object,embed,link,meta').forEach(x=>x.remove());
    k.querySelectorAll('base,form').forEach(x=>x.remove());
    k.querySelectorAll('*').forEach(x=>[...x.attributes].forEach(a=>{if(/^on/i.test(a.name)){x.removeAttribute(a.name);return}if(!/^(href|src|xlink:href|action|formaction|srcset)$/i.test(a.name))return;
      const v=a.value.replace(/[\x00-\x20]/g,'');if(!(/^(https?:|mailto:|#)/i.test(v)||(x.tagName==='IMG'&&a.name.toLowerCase()==='src'&&/^data:image\//i.test(v))))x.removeAttribute(a.name)}));k.querySelectorAll('a[href]').forEach(a=>{a.target='_blank';a.rel='noopener'});return k.innerHTML}
  function csvCoz(x,ayr){x=String(x).replace(/^\ufeff/,'');if(!ayr){const ilk=x.split(/\r?\n/,1)[0];const say=c=>ilk.split(c).length;ayr=say('\t')>say(';')&&say('\t')>say(',')?'\t':(say(';')>say(',')?';':',')}
    const out=[];let sat=[],h='',tirnak=false;for(let i=0;i<x.length;i++){const c=x[i];
      if(tirnak){if(c==='"'){if(x[i+1]==='"'){h+='"';i++}else tirnak=false}else h+=c;continue}
      if(c==='"'&&h==='')tirnak=true;else if(c===ayr){sat.push(h);h=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&x[i+1]==='\n')i++;sat.push(h);out.push(sat);sat=[];h=''}else h+=c}
    if(h!==''||sat.length){sat.push(h);out.push(sat)}return out}
  async function tabloOku(m){const r=await fetch(m.url,{credentials:'same-origin'});if(!r.ok)throw new Error(r.status);const e=m.uz||'',ham=new Uint8Array(await r.arrayBuffer());
    const ikili=(ham[0]===0x50&&ham[1]===0x4b&&ham[2]===3&&ham[3]===4)||(ham[0]===0xd0&&ham[1]===0xcf&&ham[2]===0x11&&ham[3]===0xe0);   // zip (xlsx, ods) ya da eski xls
    if(ikili||/^(xlsx|xls|ods)$/.test(e)){const X=await betikYukle('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','XLSX');const wb=X.read(ham,{type:'array'});
      return wb.SheetNames.map(n=>({ad:n,satirlar:X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''})}))}
    return [{ad:'',satirlar:csvCoz(new TextDecoder().decode(ham),e==='tsv'?'\t':null)}]}
  const TABLO_AZAMI=1000;
  function tabloGorunum(sayfalar){const kap=document.createElement('div');kap.className='tablo-gor';
    const ciz=i=>{const s=sayfalar[i],sat=s.satirlar.filter(x=>x.some(h=>String(h).trim()!=='')),nc=Math.max(0,...sat.map(x=>x.length)),bas=Array.from({length:nc},(_,j)=>(sat[0]||[])[j]==null?'':sat[0][j]),gov=sat.slice(1,TABLO_AZAMI+1);
      kap.querySelector('.tg-ic').innerHTML='<table><thead><tr>'+bas.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+gov.map(r=>'<tr>'+bas.map((_,j)=>'<td>'+esc(r[j]==null?'':r[j])+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(sat.length-1>TABLO_AZAMI?'<p class="small">İlk '+TABLO_AZAMI+' satır gösteriliyor; tamamı için indir.</p>':'');
      kap.querySelectorAll('[data-tg]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tg===i)))};
    kap.innerHTML=(sayfalar.length>1?'<div class="tg-sekme" role="group" aria-label="Sayfalar">'+sayfalar.map((s,i)=>'<button type="button" class="hz kucuk" data-tg="'+i+'">'+esc(s.ad||('Sayfa '+(i+1)))+'</button>').join('')+'</div>':'')+'<div class="tg-ic"></div>';
    kap.addEventListener('click',e=>{const b=e.target.closest('[data-tg]');if(b)ciz(+b.dataset.tg)});ciz(0);return kap}
  let pdfjsSoz=null;
  function pdfjs(){const kok='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/';
    if(!pdfjsSoz)pdfjsSoz=import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=kok+'pdf.worker.min.mjs';return m}).catch(e=>{pdfjsSoz=null;throw e});
    return pdfjsSoz}
  const PDF_AZAMI=40;
  async function pdfGoster(url,k,no){
    const lib=await pdfjs();
    const r=await fetch(url,{credentials:'same-origin'});if(!r.ok)throw new Error('indirilemedi '+r.status);
    const veri=new Uint8Array(await r.arrayBuffer());if(no!==gosterimNo)return;
    const doc=await lib.getDocument({data:veri,isEvalSupported:false}).promise;
    if(no!==gosterimNo){doc.destroy();return}
    tv.pdf=doc;tv.pdfSayfa=[];
    const kap=document.createElement('div');kap.className='pdf-sayfalar';k.appendChild(kap);
    const gen=Math.max(320,Math.min(1100,(k.clientWidth||900)-24)),dpr=Math.min(2,window.devicePixelRatio||1);
    const say=Math.min(doc.numPages,PDF_AZAMI);
    $('medyaAd').textContent='PDF: '+((medya(tv.id)[tv.n]||{}).ad||'')+' · '+doc.numPages+' sayfa';
    for(let p=1;p<=say;p++){
      const sayfa=await doc.getPage(p);if(no!==gosterimNo)return;
      const v1=sayfa.getViewport({scale:1}),vp=sayfa.getViewport({scale:gen/v1.width*dpr});
      const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.dataset.taban=Math.round(vp.width/dpr);c.style.width=Math.round(vp.width/dpr*(tv.z||1))+'px';c.dataset.sayfa=p;c.setAttribute('aria-label','Sayfa '+p);
      kap.appendChild(c);tv.pdfSayfa.push({sayfa,c,w1:v1.width,olcek:vp.width/v1.width});await sayfa.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
      if(p===1)setStatus('');
    }
    if(doc.numPages>say){const n=document.createElement('p');n.className='medya-not';n.textContent='İlk '+say+' sayfa gösterildi; tamamı için "Ayrı sekmede aç".';kap.appendChild(n)}
  }
  // PDF sayfasını, video karesini ya da ek görseli maddenin görsellerine kopyala ve çizime aç
  function gorunenPdfSayfasi(){const c=[...document.querySelectorAll('#medyaKutu .pdf-sayfalar canvas')];if(!c.length)return null;
    const alan=document.querySelector('#medyaKutu .pdf-sayfalar').getBoundingClientRect();let en=c[0],enA=-1;
    c.forEach(x=>{const r=x.getBoundingClientRect();const a=Math.max(0,Math.min(r.bottom,alan.bottom)-Math.max(r.top,alan.top));if(a>enA){enA=a;en=x}});return en}
  function kanvasBlob(c){return new Promise((coz,hata)=>{try{c.toBlob(b=>b?coz(b):hata(new Error('kare alınamadı')),'image/jpeg',.92)}catch(e){hata(e)}})}
  async function videoKaresi(v,url){
    const ciz=vv=>{const c=document.createElement('canvas');c.width=vv.videoWidth;c.height=vv.videoHeight;c.getContext('2d').drawImage(vv,0,0);return c};
    try{return await kanvasBlob(ciz(v))}catch(e){
      // kaynak başka adresteyse kirlenir: dosyayı blob olarak alıp aynı anı yeniden çiz
      const r=await fetch(url,{credentials:'same-origin'});if(!r.ok)throw new Error('video indirilemedi');
      const u=URL.createObjectURL(await r.blob()),w=document.createElement('video');w.muted=true;w.preload='auto';w.src=u;
      await new Promise((coz,hata)=>{w.onloadeddata=coz;w.onerror=()=>hata(new Error('video açılamadı'))});
      await new Promise(coz=>{w.onseeked=coz;w.currentTime=v.currentTime||0});
      try{return await kanvasBlob(ciz(w))}finally{URL.revokeObjectURL(u)}}}
  let cizIste=false;
  async function kareAl(){
    const id=tv.id,l=medya(id),m=l[tv.n];if(!m)return;const kip=$('tuval').dataset.kip;
    setStatus('kopya hazırlanıyor…');
    try{
      let blob,ad;
      if(kip==='pdf'){const c=gorunenPdfSayfasi();if(!c)throw new Error('sayfa yok');blob=await kanvasBlob(c);ad=(m.ad||'PDF')+' · sayfa '+c.dataset.sayfa}
      else if(kip==='video'){const v=document.querySelector('#medyaKutu video');if(!v||!v.videoWidth)throw new Error('video henüz yüklenmedi');v.pause();blob=await videoKaresi(v,m.url);ad=(m.ad||'video')+' · '+(v.currentTime||0).toFixed(1)+' sn'}
      else {const im=await gorselYukle(m.url);const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);blob=await kanvasBlob(c);ad=m.ad||'görsel'}
      const k=await kucult(new File([blob],'kare.jpg',{type:'image/jpeg'}));
      let kayit;
      if(varliklar){const v=await varliklar.upload(k.blob);kayit={id:v.id,url:v.url,w:k.w,h:k.h,ad}}else kayit={url:k.veri,w:k.w,h:k.h,yerel:true,ad};
      kaydet_geri('kare ekleme',[id]);
      const liste=((state[id]||{}).gorseller||[]).slice();liste.push(kayit);
      state[id]=Object.assign({},state[id],{gorseller:liste});await persist(id);renderSafe();
      cizIste=true;await medyaAc(id,((maddeBul(id)||{}).ekler||[]).length+liste.length-1);
      setStatus('kopya görsellere eklendi; üzerine çizebilirsin','ok');
    }catch(e){setStatus('kopya alınamadı: '+(e&&e.message||''),'')}
  }
  // ── tam ekran tuşları önce burada: odak videoda, tam ekran düğmesinde ya da başka bir düğmede olsa da ← → yandakine geçer;
  // yalnız yazı yazarken oklar metinde kalır. Dosya notunda Enter notu kaydedip sonrakine geçer (Shift+Enter alt satır).
  function notuKaydetGec(){const id=tv.id;if(!id)return;clearTimeout(timers.get(id));timers.delete(id);persist(id);
    const l=medya(id);if(l.length>1){medyaGec(1);setStatus('not kaydedildi; sıradaki dosya','ok')}else setStatus('not kaydedildi','ok')}
  window.addEventListener('keydown',e=>{
    if($('tuval').hidden)return;
    const t=e.target,yazi=t&&(t.tagName==='TEXTAREA'||t.isContentEditable||/^(AUDIO|VIDEO)$/.test(t.tagName)||(t.tagName==='INPUT'&&!['radio','checkbox','button','range'].includes(t.type)));
    if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!yazi){
      e.preventDefault();e.stopPropagation();
      if(document.fullscreenElement){try{document.exitFullscreen()}catch(_){}}
      medyaGec(e.key==='ArrowRight'?1:-1);return}
    if(e.key==='Enter'&&t&&t.id==='tuvalNot'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopPropagation();notuKaydetGec()}
  },true);
  // ── yakınlaştırma ve el ile kaydırma
  const KOPRU='<style>html,body{overscroll-behavior:contain}</style><script>(function(){var P=parent;function y(t){return t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))}addEventListener("keydown",function(e){var c=e.ctrlKey||e.metaKey;if(e.key==="Escape"||((e.key==="ArrowLeft"||e.key==="ArrowRight")&&!y(e.target)&&!c&&!e.altKey&&!e.shiftKey)||(c&&/^[+=0-]$/.test(e.key))){e.preventDefault();P.postMessage({kdKopru:1,key:e.key,ctrl:c},"*")}},true);addEventListener("wheel",function(e){if(e.ctrlKey||e.metaKey){e.preventDefault();P.postMessage({kdKopru:1,wheel:e.deltaY,x:e.clientX,y:e.clientY},"*")}},{passive:false,capture:true})})();<\/script>';
  const kip=()=>$('tuval').dataset.kip;
  function kaydirKap(){const k=kip();if(k==='resim')return document.querySelector('#tuval .alan');if(k==='pdf')return document.querySelector('#medyaKutu .pdf-sayfalar');if(k==='metin')return document.querySelector('#medyaKutu .md-okuma');if(k==='html')return document.querySelector('#medyaKutu .html-sahne');return $('medyaKutu')}
  function htmlBoyutla(){const s=document.querySelector('#medyaKutu .html-sahne');if(!s)return;const z=tv.z||1,w=s.clientWidth,h=s.clientHeight,b=s.querySelector('.html-boy'),f=s.querySelector('iframe'),k=s.querySelector('.el-kapak');
    b.style.width=Math.round(w*z)+'px';b.style.height=Math.round(h*z)+'px';b.style.position='relative';f.style.width=w+'px';f.style.height=h+'px';f.style.transform='scale('+z+')';k.style.width=Math.round(w*z)+'px';k.style.height=Math.round(h*z)+'px'}
  function zoomUygula(){const t=$('tuval'),z=tv.z||1,k=kip();
    const tabanAl=el=>{if(!tv.taban&&el){const r=el.getBoundingClientRect();tv.taban={w:r.width/(tv.zEski||1),h:r.height/(tv.zEski||1)}}return tv.taban};
    const boyut=el=>{if(!el)return;if(z===1){el.style.width='';el.style.height=''}else{const b=tabanAl(el);if(b&&b.w){el.style.width=Math.round(b.w*z)+'px';el.style.height=Math.round(b.h*z)+'px'}}};
    if(k==='resim')boyut($('tuvalKanvas'));
    else if(k==='gorsel'||k==='video')boyut($('medyaKutu').firstElementChild);
    else if(k==='pdf')document.querySelectorAll('#medyaKutu .pdf-sayfalar canvas').forEach(c=>{c.style.width=Math.round((+c.dataset.taban||c.width)*z)+'px'});
    else if(k==='metin'){const m=document.querySelector('#medyaKutu .md-okuma');if(m){m.style.fontSize=z===1?'':(z*100)+'%';m.style.maxWidth=z===1?'':Math.round(780*z)+'px'}}
    else if(k==='html')htmlBoyutla();
    t.classList.toggle('zoomlu',z!==1);
    const elOlur=z>1&&['resim','html','video'].includes(k),elHep=z>1&&['pdf','gorsel','metin'].includes(k);
    t.classList.toggle('el-modu',elHep||(elOlur&&tv.el));
    $('zoomDeger').textContent=Math.round(z*100)+'%';
    const b=$('elBtn');b.hidden=!elOlur;b.textContent=tv.el?(k==='resim'?'✎ Çiz':(k==='html'?'Sayfayı kullan':'Oynatıcıyı kullan')):'Kaydır';
    b.setAttribute('aria-pressed',!!tv.el)}
  let netZaman=null;
  function pdfNetlestir(){clearTimeout(netZaman);netZaman=setTimeout(async()=>{const kap=document.querySelector('#medyaKutu .pdf-sayfalar');if(!kap||!tv.pdfSayfa)return;
    const r=kap.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),no=gosterimNo;
    for(const x of tv.pdfSayfa){const cr=x.c.getBoundingClientRect();if(cr.bottom<r.top-200||cr.top>r.bottom+200)continue;
      const hedef=Math.min(5000,(+x.c.dataset.taban)*(tv.z||1)*dpr)/x.w1;if(Math.abs(hedef-x.olcek)/x.olcek<.15)continue;
      const vp=x.sayfa.getViewport({scale:hedef});const yeni=document.createElement('canvas');yeni.width=Math.round(vp.width);yeni.height=Math.round(vp.height);
      await x.sayfa.render({canvasContext:yeni.getContext('2d'),viewport:vp}).promise;if(no!==gosterimNo)return;
      x.c.width=yeni.width;x.c.height=yeni.height;x.c.getContext('2d').drawImage(yeni,0,0);x.olcek=hedef}},350)}
  function yakinlas(kat,cx,cy){if($('tuval').hidden)return;const eski=tv.z||1,yeni=Math.max(.5,Math.min(5,kat===0?1:eski*kat));if(Math.abs(yeni-eski)<.002)return;
    const kap=kaydirKap();let px,py,r;if(kap){r=kap.getBoundingClientRect();if(cx===undefined){cx=r.left+r.width/2;cy=r.top+r.height/2}px=(kap.scrollLeft+cx-r.left)/eski;py=(kap.scrollTop+cy-r.top)/eski}
    if(eski===1)tv.taban=null;tv.zEski=eski;tv.z=yeni;if(yeni>1&&eski<=1)tv.el=true;if(yeni<=1)tv.el=false;zoomUygula();tv.zEski=null;
    if(kap&&px!==undefined){kap.scrollLeft=px*yeni-(cx-r.left);kap.scrollTop=py*yeni-(cy-r.top)}
    if(kip()==='pdf')pdfNetlestir()}
  // tekerlek: Ctrl ile yakınlaştırır; yoksa yalnız tam ekranın içi kayar, arkadaki defter kaymaz
  // dokunmatik yakınlaştırma: iki parmak görseli büyütür, sayfa değil (iOS gesture olayları da durdurulur)
  (()=>{const t=$('tuval');let iki=0;const ara=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    t.addEventListener('touchstart',e=>{if(e.touches.length===2){e.preventDefault();iki=ara(e.touches[0],e.touches[1])}},{passive:false});
    t.addEventListener('touchmove',e=>{if(e.touches.length<2||!iki)return;e.preventDefault();const a=e.touches[0],b=e.touches[1],d=ara(a,b);if(d>0){yakinlas(d/iki,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);iki=d}},{passive:false});
    t.addEventListener('touchend',e=>{if(e.touches.length<2)iki=0},{passive:true});
    ['gesturestart','gesturechange','gestureend'].forEach(n=>t.addEventListener(n,e=>e.preventDefault()))})();
  $('tuval').addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey){e.preventDefault();yakinlas(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY);return}
    let el=e.target;const dy=e.deltaY,dx=e.deltaX;
    while(el&&el!==$('tuval')){const st=getComputedStyle(el);
      if(/(auto|scroll)/.test(st.overflowY+' '+st.overflowX)&&((dy>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1)||(dy<0&&el.scrollTop>0)||(dx>0&&el.scrollLeft+el.clientWidth<el.scrollWidth-1)||(dx<0&&el.scrollLeft>0)))return;
      el=el.parentElement}
    e.preventDefault()},{passive:false});
  // el: yakınken tutup sürükle
  let surukle=null;
  $('tuval').addEventListener('pointerdown',e=>{const t=$('tuval');if(!t.classList.contains('el-modu')||e.button>0)return;
    if(e.target.closest('.arac,.tuval-alt,.medya-ok,button,a,textarea,input'))return;
    const kap=kaydirKap();if(!kap||!kap.contains(e.target))return;
    e.preventDefault();e.stopPropagation();surukle={x:e.clientX,y:e.clientY,l:kap.scrollLeft,t:kap.scrollTop,kap,oynadi:false};t.classList.add('tutuyor');
    try{t.setPointerCapture(e.pointerId)}catch(_){}},true);
  let surukleSonu=0;
  $('tuval').addEventListener('pointermove',e=>{if(!surukle)return;if(Math.abs(e.clientX-surukle.x)+Math.abs(e.clientY-surukle.y)>4)surukle.oynadi=true;surukle.kap.scrollLeft=surukle.l-(e.clientX-surukle.x);surukle.kap.scrollTop=surukle.t-(e.clientY-surukle.y)});
  const birak=()=>{if(!surukle)return;if(surukle.oynadi)surukleSonu=Date.now();surukle=null;$('tuval').classList.remove('tutuyor');if(kip()==='pdf')pdfNetlestir()};
  $('tuval').addEventListener('pointerup',birak);$('tuval').addEventListener('pointercancel',birak);
  // HTML ekinden gelen tuşlar ve Ctrl+tekerlek
  window.addEventListener('message',e=>{const f=document.querySelector('#medyaKutu iframe');if(!f||e.source!==f.contentWindow||!e.data||!e.data.kdKopru)return;
    if(e.data.wheel!==undefined){const r=f.getBoundingClientRect(),z=tv.z||1;yakinlas(Math.exp(-e.data.wheel*.0018),r.left+e.data.x*z,r.top+e.data.y*z);return}
    const k=e.data.key;
    if(e.data.ctrl){if(k==='0')yakinlas(0);else yakinlas(k==='-'?1/1.25:1.25);return}
    if(k==='Escape'){tuvalKapatSor();return}
    if(k==='ArrowRight'||k==='ArrowLeft'){$('tuval').focus({preventScroll:true});medyaGec(k==='ArrowRight'?1:-1)}});
  window.addEventListener('resize',()=>{if(!$('tuval').hidden&&kip()==='html')htmlBoyutla()});
  // dosya adı (yalnız senin eklediklerin ve görseller)
  $('medyaAdGir').addEventListener('change',e=>{const id=tv.id,m=medya(id)[tv.n];if(!m||m.k!=='g')return;const v=e.target.value.trim();
    const l=((state[id]||{}).gorseller||[]).slice();if(!l[m.i])return;l[m.i]=Object.assign({},l[m.i],{ad:v||undefined});if(!v)delete l[m.i].ad;
    state[id]=Object.assign({},state[id],{gorseller:l});persist(id);tuvalBaslik(id);renderSafe();setStatus('ad kaydedildi','ok')});
  $('medyaAdGir').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}});
  // video kutucuklarına rastgele (ama her seferinde aynı) bir kare
  document.addEventListener('loadedmetadata',e=>{const v=e.target;if(!v||v.tagName!=='VIDEO'||!v.hasAttribute('data-kapak')||v.dataset.kapakOk)return;v.dataset.kapakOk=1;
    try{v.currentTime=isFinite(v.duration)&&v.duration>0?v.duration*kapakAni(v.currentSrc||v.src):.1}catch(_){}},true);

  async function tuvalAc(id,i,no){
    const g=((state[id]||{}).gorseller||[])[i];if(!g)return;
    if(no===undefined){no=++gosterimNo;tv=Object.assign({},tv,{id,n:((maddeBul(id)||{}).ekler||[]).length+i,z:1,el:false,taban:null})}
    setStatus('görsel açılıyor…');
    try{
      let cizgiler=g.cizgiler;
      if(!cizgiler&&db){try{const c=await db.doc('cizim/'+id+'-'+i).get();cizgiler=(c&&c.exists!==false&&(c.data?c.data():c)||{}).cizgiler||[]}catch(e){cizgiler=[]}
        const l=((state[id]||{}).gorseller||[]).slice();if(l[i]){l[i]=Object.assign({},l[i],{cizgiler});state[id]=Object.assign({},state[id],{gorseller:l})}}
      const im=await gorselYukle((g.ham&&g.ham.url)||g.url);
      if(no!==gosterimNo)return;
      tv=Object.assign({},tv,{id,i,im,cizgiler:(cizgiler||[]).map(c=>({renk:c.renk,kalin:c.kalin,n:c.n.slice()})),igneler:(g.igneler||[]).map(x=>Object.assign({},x)),aktif:null,silinen:null,z:1,el:false,taban:null});
      const c=$('tuvalKanvas');
      const enB=Math.min(im.naturalWidth,Math.max(1200,Math.round(window.innerWidth*1.5))),o=enB/im.naturalWidth;
      c.width=Math.round(im.naturalWidth*o);c.height=Math.round(im.naturalHeight*o);
      tuvalGoster(id,'resim');tuvalCiz();igneListesi();cizKip(cizIste);cizIste=false;setStatus(cizilir()?'çizebilirsin; kendiliğinden kaydedilir':'','ok');
    }catch(e){setStatus('görsel açılamadı: '+(e.message||''),'')}
  }
  function kucukResmiGuncelle(id,i,url,cizili){const b=document.querySelector(`.gorsel[data-gorsel-ac="${id}"][data-i="${i}"]`);if(!b)return;
    const im=b.querySelector('img');if(im)im.src=url;let r=b.querySelector('.im');if(cizili&&!r){r=document.createElement('span');r.className='im';r.textContent='çizili';b.appendChild(r)}else if(!cizili&&r)r.remove()}
  function tuvalKapat(){try{zKaydet()}catch(_){}tv.igne=false;$('tuval').classList.remove('igne-modu');$('igneBtn').setAttribute('aria-pressed','false');cizKip(false);tv.silgi=false;tv.siliyor=false;tv.yigin=[];tv.silParti=null;$('renkPaneli').hidden=true;$('paletBtn').setAttribute('aria-expanded','false');$('tuval').classList.remove('silgi-modu');$('silgiBtn').setAttribute('aria-pressed','false');clearTimeout(cizimZaman);gosterimNo++;medyaTemizle();tv.z=1;tv.el=false;tv.taban=null;zoomUygula();document.documentElement.classList.remove('tuval-acik');const t=$('tuval');t.hidden=true;tv.im=null;tv.aktif=null;
    if(t.classList.contains('yerinde')){t.classList.remove('yerinde');document.body.appendChild(t);}
    if(pendingRender)setTimeout(()=>{if(!editing())renderSafe()},60);
    const kutu=document.querySelector(`textarea[data-note="${tv.id}"]`);
    if(kutu&&kutu.value!==((state[tv.id]||{}).note||''))kutu.value=((state[tv.id]||{}).note||'');}
  async function tuvalKapatSor(){clearTimeout(cizimZaman);if(bekleyenCizim){await cizimKaydet()}tuvalKapat()}

  let bekleyenCizim=false;
  function cizimPlanla(){bekleyenCizim=true;$('tuvalKayit').textContent='çizim kaydedilecek…';clearTimeout(cizimZaman);cizimZaman=setTimeout(()=>cizimKaydet(),1200)}
  function tuvalBlob(c){return new Promise(coz=>c.toBlob(b=>coz(b),'image/jpeg',.92))}

  async function cizimKaydet(){
    if(cizimKaydediyor||!tv.im||tv.id===null)return;
    cizimKaydediyor=true;clearTimeout(cizimZaman);
    const id=tv.id,i=tv.i;
    const liste=((state[id]||{}).gorseller||[]).slice();
    if(!liste[i]){cizimKaydediyor=false;bekleyenCizim=false;return}
    setStatus('çizim kaydediliyor…');$('tuvalKayit').textContent='çizim kaydediliyor…';
    const cizgiler=tv.cizgiler.map(ç=>({renk:ç.renk,kalin:ç.kalin,n:ç.n.map(n=>[+n[0].toFixed(4),+n[1].toFixed(4)])}));
    try{
      if(!cizgiler.length&&!(tv.igneler||[]).length){
        const ham=liste[i].ham||{id:liste[i].id,url:liste[i].url};const oncekiDuz=liste[i].duzId;
        liste[i]=Object.assign({},liste[i],{id:ham.id,url:ham.url,ham,cizili:false,cizgiler:[]});delete liste[i].duzId;
        state[id]=Object.assign({},state[id],{gorseller:liste});await persist(id);bekleyenCizim=false;
        if(varliklar&&oncekiDuz&&oncekiDuz!==ham.id){try{await varliklar.delete(oncekiDuz)}catch(e){}}
        kucukResmiGuncelle(id,i,ham.url,false);$('tuvalKayit').textContent='çizim yok, ham görsel';cizimKaydediyor=false;return;
      }
      const c=document.createElement('canvas');
      c.width=tv.im.naturalWidth;c.height=tv.im.naturalHeight;
      const x=c.getContext('2d');x.drawImage(tv.im,0,0);
      const yedek=tv.cizgiler;tv.cizgiler=cizgiler;cizgileriCiz(x,c.width,c.height,1);tv.cizgiler=yedek;igneleriCiz(x,c.width,c.height,1);
      const ham=liste[i].ham||{id:liste[i].id,url:liste[i].url};
      let yeni;
      if(varliklar){
        const blob=await tuvalBlob(c);
        if(!blob)throw new Error('görsel oluşturulamadı');
        const v=await varliklar.upload(blob);
        yeni={id:v.id,url:v.url};
      } else yeni={url:c.toDataURL('image/jpeg',.92)};
      const oncekiDuz=liste[i].duzId;
      liste[i]=Object.assign({},liste[i],yeni,{ham,cizili:true,cizgiler,duzId:yeni.id});
      state[id]=Object.assign({},state[id],{gorseller:liste});
      await persist(id);
      bekleyenCizim=false;
      if(varliklar&&oncekiDuz&&oncekiDuz!==yeni.id&&oncekiDuz!==ham.id){try{await varliklar.delete(oncekiDuz)}catch(e){}}
      kucukResmiGuncelle(id,i,yeni.url,true);
      setStatus('çizim kaydedildi','ok');$('tuvalKayit').textContent='çizim kaydedildi';
      if(JSON.stringify(cizgiler)!==JSON.stringify(tv.cizgiler.map(ç=>({renk:ç.renk,kalin:ç.kalin,n:ç.n.map(n=>[+n[0].toFixed(4),+n[1].toFixed(4)])}))))cizimPlanla();
    }catch(e){setStatus('çizim kaydedilemedi: '+(e&&e.message||''),'');$('tuvalKayit').textContent='çizim kaydedilemedi: '+(e&&e.message||'')}
    cizimKaydediyor=false;
  }

  const nokta=e=>{const c=$('tuvalKanvas'),r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  // iki parmak çizim değil yakınlaştırmadır: ikinci dokunuş başlayan çizgiyi siler
  const dokunan=new Set();const dokunmaBitti=e=>dokunan.delete(e.pointerId);
  // 76: telefonda görsel bakmak için açılır; kalem düğmesine basılmadan parmak çizmez
  const cizilir=()=>!dokunur()||$('tuval').classList.contains('cizer');
  function cizKip(v){$('tuval').classList.toggle('cizer',!!v);$('kalemBtn').setAttribute('aria-pressed',!!v);if(!v)$('renkPaneli').hidden=true}
  $('kalemBtn').addEventListener('click',e=>{e.stopPropagation();cizKip(!$('tuval').classList.contains('cizer'))});
  $('tuvalKanvas').addEventListener('pointerdown',e=>{if(!tv.im||!cizilir())return;e.preventDefault();
    if(e.pointerType==='touch'){dokunan.add(e.pointerId);if(dokunan.size>1){tv.siliyor=false;if(tv.aktif){const i=tv.cizgiler.indexOf(tv.aktif);if(i>=0)tv.cizgiler.splice(i,1);tv.aktif=null;tuvalCiz()}return}}
    if(tv.silgi){tv.siliyor=true;$('tuvalKanvas').setPointerCapture(e.pointerId);cizgiSil(nokta(e));return}
    if(tv.igne){const n=nokta(e);tv.igneler=(tv.igneler||[]).concat([{x:n[0],y:n[1],not:''}]);tuvalCiz();igneListesi();igneKaydet();cizimPlanla();
      const inp=document.querySelector(`#igneListe input[data-igne="${tv.igneler.length-1}"]`);if(inp)inp.focus();yaziBas=dokunur();return}
    $('tuvalKanvas').setPointerCapture(e.pointerId);
    tv.silinen=null;tv.aktif={renk:tv.fosfor?tv.renk+'66':tv.renk,kalin:tv.fosfor?tv.kalin*3:tv.kalin,n:[nokta(e)]};tv.cizgiler.push(tv.aktif);tuvalCiz()});
  // silgi çizgiyi bütün olarak siler: çizgiler veri, ham görsel bozulmaz
  function cizgiSil(n){const c=$('tuvalKanvas'),en=c.getBoundingClientRect(),oran=en.height/Math.max(1,en.width),esik=.025;
    const once=tv.cizgiler.length,eski=tv.cizgiler;const ara=(a,b)=>{const x=b[0]-a[0],y=(b[1]-a[1])*oran,px=n[0]-a[0],py=(n[1]-a[1])*oran,u=Math.max(0,Math.min(1,(px*x+py*y)/(x*x+y*y||1)));return Math.hypot(px-u*x,py-u*y)};   // hızlı çizilen çizginin noktaları seyrektir: aradaki doğruya bakılır
    tv.cizgiler=tv.cizgiler.filter(ç=>!ç.n.some((p,k)=>ara(ç.n[Math.max(0,k-1)],p)<esik));
    if(tv.cizgiler.length!==once){(tv.silParti=tv.silParti||[]).push(...eski.filter(ç=>!tv.cizgiler.includes(ç)));tuvalCiz()}}
  $('tuvalKanvas').addEventListener('pointermove',e=>{if(tv.siliyor){cizgiSil(nokta(e));return}if(!tv.aktif)return;
    const n=nokta(e),son=tv.aktif.n[tv.aktif.n.length-1];
    if(Math.abs(n[0]-son[0])+Math.abs(n[1]-son[1])<.004)return;
    tv.aktif.n.push(n);tuvalCiz()});
  const cizBitir=()=>{if(tv.siliyor){tv.siliyor=false;if(tv.silParti&&tv.silParti.length){(tv.yigin=tv.yigin||[]).push({sil:tv.silParti});tv.silParti=null;cizimPlanla()}return}if(!tv.aktif)return;tv.aktif=null;(tv.yigin=tv.yigin||[]).push('c');cizimPlanla()};
  $('tuvalKanvas').addEventListener('pointerup',e=>{dokunmaBitti(e);cizBitir()});
  $('tuvalKanvas').addEventListener('pointercancel',e=>{dokunmaBitti(e);cizBitir()});

  function cizgiGeriAl(){
    const son=(tv.yigin||[]).pop();if(son&&son.sil){tv.cizgiler=tv.cizgiler.concat(son.sil);tuvalCiz();cizimPlanla();$('tuvalKayit').textContent='silme geri alındı';return}
    if(!tv.cizgiler.length){if(tv.silinen&&tv.silinen.length){tv.cizgiler=tv.silinen;tv.silinen=null;tuvalCiz();cizimPlanla();$('tuvalKayit').textContent='temizleme geri alındı';return}
      $('tuvalKayit').textContent='geri alınacak çizgi yok';return}
    tv.cizgiler.pop();tuvalCiz();cizimPlanla();
  }

  $('tuval').addEventListener('click',async e=>{
    if(Date.now()-surukleSonu<300&&!e.target.closest('button,a')){e.stopPropagation();return} // sürükleme bitti: tıklama sayılmaz, pencere kapanmaz
    const r=e.target.closest('[data-renk]');
    if(r){const pn=!!r.closest('#renkPaneli');renkSec(r.dataset.renk);if(pn)kalemAc(false);return}
    const ks=e.target.closest('[data-kalin-sec]');if(ks){kalinIdx=+ks.dataset.kalinSec;tv.kalin=KALINLIK[kalinIdx].v;kalemCiz();return}
    if(e.target.closest('[data-fosfor]')){tv.fosfor=!tv.fosfor;kalemCiz();setStatus(tv.fosfor?'fosforlu kalem':'normal kalem','ok');return}
    if(!e.target.closest('#renkPaneli,#paletBtn')&&!$('renkPaneli').hidden)kalemAc(false);
    const hz=e.target.closest('[data-hiz]');if(hz){const me=$('medyaKutu').querySelector('audio,video');if(me){me.playbackRate=+hz.dataset.hiz;hz.parentElement.querySelectorAll('[data-hiz]').forEach(x=>x.setAttribute('aria-pressed',String(x===hz)))}return}
    if(e.target.closest('[data-tuval-zaman]')){zamanNotu($('tuvalNot'),$('medyaKutu').querySelector('audio,video'));return}
    const b=e.target.closest('[data-ciz]');
    if(!b){if(e.target.classList.contains('alan')||e.target.classList.contains('sahne')||e.target.classList.contains('medya')||e.target.id==='tuval')tuvalKapatSor();return}
    const ne=b.dataset.ciz;
    if(ne==='kapat'){tuvalKapatSor();return}
    if(ne==='onceki'||ne==='sonraki'){medyaGec(ne==='sonraki'?1:-1);return}
    if(ne==='zoom+'){yakinlas(1.25);return}
    if(ne==='indir'){if(bekleyenCizim)await cizimKaydet();await dosyaIndir(medya(tv.id)[tv.n]);return}
    if(ne==='igne'){tv.igne=!tv.igne;if(tv.igne&&tv.silgi){tv.silgi=false;$('tuval').classList.remove('silgi-modu');$('silgiBtn').setAttribute('aria-pressed','false')}$('tuval').classList.toggle('igne-modu',tv.igne);b.setAttribute('aria-pressed',tv.igne);setStatus(tv.igne?'görsele dokun: iğne konur':'iğne kapalı','ok');return}
    if(ne==='zoom-'){yakinlas(1/1.25);return}
    if(ne==='zoom0'){yakinlas(0);return}
    if(ne==='el'){tv.el=!tv.el;zoomUygula();return}
    if(ne==='kare'){await kareAl();return}
    if(ne==='geri'){cizgiGeriAl();return}
    if(ne==='temizle'){if(tv.cizgiler.length){tv.silinen=tv.cizgiler;tv.cizgiler=[];tuvalCiz();cizimPlanla();$('tuvalKayit').textContent='temizlendi; Ctrl+Z geri alır'}return}
    if(ne==='kalinlik'){kalinIdx=(kalinIdx+1)%KALINLIK.length;tv.kalin=KALINLIK[kalinIdx].v;b.dataset.kalin=kalinIdx;b.title='Kalınlık: '+KALINLIK[kalinIdx].ad;b.setAttribute('aria-label',b.title);setStatus(b.title,'ok');return}
    if(ne==='palet'){kalemAc();return}
    if(ne==='silgi'){tv.silgi=!tv.silgi;if(tv.silgi&&tv.igne){tv.igne=false;$('tuval').classList.remove('igne-modu');$('igneBtn').setAttribute('aria-pressed','false')}b.setAttribute('aria-pressed',tv.silgi);$('tuval').classList.toggle('silgi-modu',tv.silgi);setStatus(tv.silgi?'silgi: dokunduğun çizgi silinir':'silgi kapalı','ok');return}
    if(ne==='kaydet'){await cizimKaydet();return}
  });

  // ── ajana haber ver (yorum, oturumu uyandırır)
  let yorum=null;
  async function haberDurumu(){const b=$('haberBtn');let d='off';if(yorum){try{d=await yorum.canSendToClaude()}catch(e){d='off'}}
    claudeHazir=d==='available';b.hidden=false;gonderYaz()}
  // 76: hiçbir düğme sormadan sohbete mesaj atmaz. Mesajı hangi sohbetin karşılayacağını Claude seçer, sayfa bilemez; bu yüzden her seferinde iki yol sunulur
  function gonderYaz(){$('gonderClaude').hidden=$('gonderUyari').hidden=!claudeHazir;if(!haberMesgul){$('gonderClaude').disabled=false;$('gonderClaude').textContent="Claude'a gönder"}}
  $('haberBtn').addEventListener('click',()=>{yaprakAc('gonderOrtu');yazmalariBekle().catch(()=>{});haberDurumu()});
  $('gonderKopyala').addEventListener('click',e=>{const b=e.currentTarget;cevaplariKopyala(b).then(ok=>{if(ok)yaprakKapat()})});
  $('gonderClaude').addEventListener('click',async()=>{const b=$('gonderClaude');if(haberMesgul||!yorum||!claudeHazir)return;
    haberMesgul=true;b.disabled=true;b.textContent='Kaydediliyor…';const t0=Date.now();
    const bitir=()=>{haberMesgul=false;gonderYaz()};
    let tamam=false;try{tamam=await yazmalariBekle()}catch(e){tamam=false}
    if(!tamam){bitir();setStatus('cevapların kaydedilemedi; gönderilmedi. Bağlantını denetle, yeniden bas','uyari');return}
    // bekleme uzun sürdüyse tarayıcı basışı unutmuş olabilir: ikinci basış gönderir
    if(Date.now()-t0>4000){bitir();setStatus('cevaplar kaydedildi; göndermek için yeniden bas','ok');return}
    const l=haberListesi(),metin=haberMetni(l);b.textContent='Gönderiliyor…';
    try{const a=await yorum.anchorFor(document.getElementById('title')||b);await yorum.sendToClaude({anchor:a,text:metin});gonderildiIsaretle(l);yaprakKapat();setStatus('gönderildi','ok');$('haberBtn').classList.remove('nabiz')}
    catch(e){setStatus(e&&e.code==='claude_unavailable'?'şu an gönderilemiyor; Kopyala ile sohbetine yapıştır':'gönderilemedi: '+(e&&e.code||''),'uyari')}
    bitir();setTimeout(haberDurumu,1500)});
  // ── dikte: tarayıcının ses tanıması varsa onu, yoksa sistemin diktesini kullan
  const SesTanima=window.SpeechRecognition||window.webkitSpeechRecognition;let dinleyen=null;
  const sistemDikte=()=>/Win/i.test(navigator.platform||navigator.userAgent)?"Windows+H'ye bas":(/Mac/i.test(navigator.platform||'')?'Fn tuşuna iki kez bas':'klavyedeki mikrofona bas');
  // claude.ai sayfayı mikrofon izni olmayan bir çerçevede açar; o zaman sistem diktesine yönlendir (ipucu düğmenin yanında)
  const mikIzin=(()=>{try{const p=document.permissionsPolicy||document.featurePolicy;return p&&p.allowsFeature?p.allowsFeature('microphone'):true}catch(e){return true}})();
  function dikteIpucu(b,ek){const sar=b.parentElement;sar.querySelectorAll('.dikte-ipucu').forEach(x=>x.remove());const d=document.createElement('div');d.className='dikte-ipucu';d.setAttribute('role','status');
    d.textContent=(ek?ek+' ':'')+'Sesle yazmak için kutu seçiliyken '+sistemDikte()+', konuş; yazı bu kutuya gelir.';sar.appendChild(d);setTimeout(()=>d.remove(),7000)}
  function dikte(b){const t=$(b.dataset.dikte);if(!t)return;t.focus();
    if(dinleyen){dinleyen.stop();return}
    if(!SesTanima||!mikIzin){dikteIpucu(b,mikIzin?'':'Bu görünümde mikrofon kapalı.');return}
    const r=new SesTanima();r.lang='tr-TR';r.interimResults=false;r.continuous=true;dinleyen=r;b.classList.add('dinliyor');
    const bas=t.value;let ek='';
    r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)ek+=(ek||bas?' ':'')+e.results[i][0].transcript.trim();t.value=(bas+ek).trim();t.dispatchEvent(new Event('input',{bubbles:true}))};
    r.onerror=e=>{dikteIpucu(b,e.error==='not-allowed'||e.error==='service-not-allowed'?'Bu görünümde mikrofon kapalı.':(e.error==='no-speech'?'Ses duyulmadı.':'Ses tanıma durdu.'))};
    r.onend=()=>{dinleyen=null;b.classList.remove('dinliyor')};
    try{r.start();setStatus('dinliyorum; bitince 🎙 ye bas','ok')}catch(e){dinleyen=null;b.classList.remove('dinliyor');dikteIpucu(b,'')}}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-dikte]');if(b){e.preventDefault();e.stopPropagation();dikte(b)}},true);
  // ── indirme
  let indirici=null;
  // paket eki: dosyalar ayrı yayınlanır, zip burada kurulur (sunucu zip barındırmaz)
  function crc32(b){let crc=-1;for(let i=0;i<b.length;i++){let c=(crc^b[i])&255;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xEDB88320:c>>>1;crc=(crc>>>8)^c}return (crc^-1)>>>0}
  function zipYap(dosyalar){const enc=new TextEncoder(),bas=[],mer=[];let ofs=0;
    for(const d of dosyalar){const ad=enc.encode(d.ad),crc=crc32(d.veri),n=d.veri.length;
      const h=new DataView(new ArrayBuffer(30));[[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[12,0x21,2],[14,crc,4],[18,n,4],[22,n,4],[26,ad.length,2]].forEach(([o,v,s])=>s===4?h.setUint32(o,v,true):h.setUint16(o,v,true));
      bas.push(new Uint8Array(h.buffer),ad,d.veri);
      const m=new DataView(new ArrayBuffer(46));[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[14,0x21,2],[16,crc,4],[20,n,4],[24,n,4],[28,ad.length,2],[42,ofs,4]].forEach(([o,v,s])=>s===4?m.setUint32(o,v,true):m.setUint16(o,v,true));
      mer.push(new Uint8Array(m.buffer),ad);ofs+=30+ad.length+n}
    const mb=mer.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,dosyalar.length,true);e.setUint16(10,dosyalar.length,true);e.setUint32(12,mb,true);e.setUint32(16,ofs,true);
    return new Blob([...bas,...mer,new Uint8Array(e.buffer)],{type:'application/zip'})}
  const UZANTI={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','image/svg+xml':'svg','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','audio/mpeg':'mp3','audio/wav':'wav','audio/x-wav':'wav','audio/ogg':'ogg','audio/mp4':'m4a','text/csv':'csv','application/json':'json','application/pdf':'pdf'};
  // yüklenen görselin adresi uzantısız olabilir: uzantı dosyanın türünden gelir (telefonda açılsın diye)
  function uzantiliAd(m,blob){let ad=dosyaAdi(m.url)||'';if(!/\.[a-z0-9]{2,5}$/i.test(ad)){const t=m.uz||UZANTI[(blob&&blob.type||'').split(';')[0]]||'bin';
      ad=String(m.ad||ad||'dosya').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[^\wçğıöşüÇĞİÖŞÜ.-]+/g,'-').replace(/^-+|-+$/g,'')||'dosya';ad+='.'+t}return ad}
  async function dosyaIndir(m){if(!m)return;setStatus('dosya hazırlanıyor…');
    try{let blob,ad;
      if(m.tur==='paket'){const kok=String(m.url).replace(/\/$/,'')+'/',dk=(m.klasor?m.klasor.replace(/\/$/,'')+'/':'');
        const l=await Promise.all((m.dosyalar||[]).map(async f=>{const r=await fetch(kok+f,{credentials:'same-origin'});if(!r.ok)throw new Error(f+' '+r.status);return {ad:dk+f,veri:new Uint8Array(await r.arrayBuffer())}}));
        blob=zipYap(l);ad=m.zipAdi||((m.ad||'paket').replace(/[^\wçğıöşüÇĞİÖŞÜ.-]+/g,'-')+'.zip')}
      else{const r=await fetch(m.url,{credentials:'same-origin'});if(!r.ok)throw new Error(r.status);blob=await r.blob();ad=uzantiliAd(m,blob)}
      // telefonda paylaşım menüsü "Fotoğraflara kaydet"i sunar; olmazsa indirme
      if(/^(image|video)\//.test(blob.type)&&matchMedia('(pointer:coarse)').matches&&navigator.canShare){
        try{const f=new File([blob],ad,{type:blob.type});if(navigator.canShare({files:[f]})){await navigator.share({files:[f]});setStatus('kaydedildi','ok');return}}
        catch(e){if(e&&e.name==='AbortError'){setStatus('vazgeçildi','');return}}}
      if(indirici){await indirici.save({filename:ad,data:blob});setStatus('indirildi','ok');return}
      throw new Error('indirme yetkisi yok')}
    catch(e){setStatus(e&&e.code==='declined'?'indirme iptal edildi':'indirilemedi; "Ayrı sekmede aç"','uyari')}}
  // ── önce / sonra sürgüsü
  // oranlar farklıysa ikisi de kırpılmadan sığar (contain); çok farklıysa yan yana açılır
  function karsiKur(root){root.querySelectorAll('.karsi:not([data-kuruldu])').forEach(k=>{k.dataset.kuruldu=1;
    const im=[...k.querySelectorAll('img')];const hazir=()=>{if(!im.every(i=>i.naturalWidth))return;
      const o=im.map(i=>i.naturalWidth/i.naturalHeight);k.style.setProperty('--oran',Math.min(...o).toFixed(4));
      karsiKip(k,Math.max(...o)/Math.min(...o)>1.03);karsiYer(k,50)};
    im.forEach(i=>i.complete?hazir():i.addEventListener('load',hazir,{once:true}));karsiYer(k,50)})}
  let karsiKare=0;
  function karsiYer(k,y){y=Math.max(0,Math.min(100,y));cancelAnimationFrame(karsiKare);karsiKare=requestAnimationFrame(()=>{
    k.style.setProperty('--k',y+'%');k.style.setProperty('--kx',(k.clientWidth*y/100)+'px');const s=k.querySelector('.karsi-sur');if(s&&+s.value!==y)s.value=y})}
  function karsiKip(k,yan){k.classList.toggle('yan',yan);k.dataset.kip=yan?'yan':'sur';k.querySelectorAll('img').forEach(i=>{i.title=yan?'Tam ekranda aç':''});if(!yan)karsiYer(k,50)}
  let karsiTut=null;
  document.addEventListener('pointerdown',e=>{const k=e.target.closest&&e.target.closest('.karsi');if(!k||k.classList.contains('yan')||e.button>0)return;
    karsiTut=k;k.setPointerCapture(e.pointerId);const r=k.getBoundingClientRect();karsiYer(k,(e.clientX-r.left)/r.width*100);k.querySelector('.karsi-sur').focus({preventScroll:true})});
  document.addEventListener('pointermove',e=>{if(!karsiTut)return;const r=karsiTut.getBoundingClientRect();karsiYer(karsiTut,(e.clientX-r.left)/r.width*100)});
  document.addEventListener('pointerup',()=>{karsiTut=null});document.addEventListener('pointercancel',()=>{karsiTut=null});
  document.addEventListener('input',e=>{const s=e.target.closest&&e.target.closest('.karsi-sur');if(s)karsiYer(s.closest('.karsi'),+s.value)});
  document.addEventListener('click',e=>{const im=e.target.closest&&e.target.closest('.karsi.yan img');if(!im)return;const k=im.closest('.karsi'),id=k.closest('.card').dataset.id;
    const sira=im.closest('.karsi-ust')?0:1;const it=maddeBul(id)||{};medyaAc(id,(it.ekler||[]).length+((state[id]||{}).gorseller||[]).length+sira)});
  window.addEventListener('resize',()=>document.querySelectorAll('.karsi:not(.yan)').forEach(k=>karsiYer(k,+k.querySelector('.karsi-sur').value)));
  new MutationObserver(()=>karsiKur(document)).observe(document.body,{childList:true,subtree:true});karsiKur(document);
  // ── şık açıklaması (▸ açıkla): seçmeden okunur
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-oac]');if(!b)return;e.preventDefault();e.stopPropagation();
    const l=b.closest('label');const ac=l.classList.toggle('ac');b.setAttribute('aria-expanded',ac);},true);
  // ── terimler: maddedeki bilinmeyen kelimeye dokununca tanımı altında açılır
  function terimKur(root){root.querySelectorAll('.card[data-id]:not([data-terim])').forEach(k=>{k.dataset.terim=1;const it=D.items.find(x=>x.id===k.dataset.id);const T=it&&it.terimler;if(!T||typeof T!=='object')return;
    Object.entries(T).forEach(([ad,tanim])=>{const kucuk=ad.toLowerCase();let kondu=false;
      for(const alan of k.querySelectorAll('.title,.ot,.why-in,.body,.rec,.steps,.deliver')){if(kondu)break;
        const w=document.createTreeWalker(alan,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('.terim,.terim-acik,code,pre,button')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
        let n;while((n=w.nextNode())){const i=n.data.toLowerCase().indexOf(kucuk);if(i<0)continue;
          const son=n.splitText(i);son.splitText(ad.length);const b=document.createElement('button');b.type='button';b.className='terim';b.dataset.tanim=tanim;b.title='Ne demek?';b.setAttribute('aria-expanded','false');b.textContent=son.data;son.replaceWith(b);kondu=true;break}}})})}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.terim');if(!b)return;e.preventDefault();e.stopPropagation();
    if(b._acik&&b._acik.isConnected){b._acik.remove();b._acik=null;b.setAttribute('aria-expanded','false');return}
    const a=document.createElement('span');a.className='terim-acik';a.setAttribute('role','note');a.textContent=b.textContent+': '+b.dataset.tanim;b._acik=a;b.setAttribute('aria-expanded','true');
    const lb=b.closest('label'),yer=b.closest('.head')||b.closest('p,li,blockquote,td,.rec,.deliver');
    if(lb)lb.appendChild(a);else if(yer)yer.after(a);else b.after(a)},true);
  new MutationObserver(()=>terimKur(document)).observe(document.body,{childList:true,subtree:true});terimKur(document);

  // ── 45: #id ile maddeye git (paylaşılan bağlantıdan)
  function hashGit(){let id='';try{id=decodeURIComponent((location.hash||'').slice(1))}catch(e){}if(id)maddeyeGit(id)}
  function maddeyeGit(id){if(String(id).startsWith('SN-')){snGit(String(id).slice(3));return}const it=maddeBul(id);if(!it){if(gunluk?gunlukListe().some(k=>String(k.id)===String(id)):(D.kararDosya&&/^[A-Za-z]+-?\d/.test(id))){bittiKonu='';$('bittiAra').value='';bittiHepsi=true;bittiAcik.add('g:'+id);gunlukHedef=String(id);setSekme('done')}return}
    if(isDone(it)){tekAc(id);return}if(tekIs)odakSifirla(false);grupAc(it);const akista=!isDone(it)&&akistaAcilir();if(akista){if(!odakKip)listeY=scrollY;odakSifirla(true)}else acikKart.add(String(id));
    if(suzgecVar())suzgecKaldir();seciliId=akisId=String(id);akisSon=false;setSekme('open');render();
    requestAnimationFrame(()=>{const el=document.querySelector(`.card[data-id="${window.CSS.escape(id)}"]`);if(!el)return;document.querySelectorAll('.card.kfocus').forEach(c=>c.classList.remove('kfocus'));el.classList.add('kfocus');if(ikiSutun&&el.closest('.sag-pano')){satiraKay();return}if(odakKip&&mobilMi()){basaDon();return}korumaSonu=Date.now()+1500;el.scrollIntoView({block:'start',behavior:yumusak()})})}
  window.addEventListener('hashchange',hashGit);
  // ── odak modu: tek kart, bitince sıradaki
  let odakKip=false,odakIdx=0;try{odakKip=sessionStorage.getItem('kd-odak-'+D.id)==='1'}catch(e){}
  function odakSifirla(v){odakKip=!!v;akisSon=false;tekIs=null;akisToplam=0;try{sessionStorage.setItem('kd-odak-'+D.id,v?'1':'0')}catch(e){}document.body.classList.toggle('odak-kip',odakKip)}
  function tekAc(id){if(topluKip)topluKur(false);listeY=scrollY;setSekme('open');odakSifirla(true);try{sessionStorage.setItem('kd-odak-'+D.id,'0')}catch(e){}tekIs=akisId=String(id);tekOnce=anlikAl([tekIs]);render();basaDon()}
  function odakKur(v){if(!v&&donSn){const x=donSn;donSn=null;odakSifirla(false);render();snGit(x);return}if(!v&&tekIs){const id=tekIs;odakSifirla(false);setSekme('done');render();scrollTo({top:listeY});const s=document.querySelector(`#done [data-bitti-ac="${window.CSS.escape(id)}"]`);if(s)s.focus({preventScroll:true});return}const son=akisId,cikti=odakKip&&!v;odakSifirla(v);if(odakKip&&topluKip)topluKur(false);else render();if(odakKip){basaDon();return}
    if(cikti){korumaSonu=Date.now()+600;scrollTo({top:listeY});const s=son&&document.querySelector(`#open .kisa-bas[data-kisa-ac="${window.CSS.escape(son)}"]`);if(s){s.scrollIntoView({block:'nearest'});s.focus({preventScroll:true})}if(scrollY<90)scrollTo({top:0})}}
  function odakUygula(ids){const ac=odakKip&&sekme==='open';document.body.classList.toggle('odak-kip',ac);$('akisUst').hidden=!ac;if(!odakKip)return;
    akisToplam=Math.max(akisToplam,ids.length);const biten=akisToplam-ids.length;$('akisCizgi').style.width=Math.round(100*biten/Math.max(1,akisToplam))+'%';
    const yer=ids.indexOf(akisId);odakIdx=yer>=0?yer:Math.max(0,Math.min(ids.length-1,odakIdx));akisId=ids[odakIdx]||null;
    document.querySelectorAll('#open .card').forEach(k=>k.classList.toggle('odak-bu',k.dataset.id===akisId));
    $('odakSayac').textContent=ids.length&&!akisSon&&!tekIs?(biten+odakIdx+1)+' / '+akisToplam:'';$('akisUst').classList.toggle('son',akisSon||!!tekIs||!ids.length);document.querySelector('[data-odak="-1"]').disabled=odakIdx<=0;
    if(cubukGoz){cubukGoz.disconnect();const c=document.querySelector('.odak-bu .not-sar');if(c)cubukGoz.observe(c)}}
  // not çubuğu büyüdükçe kartın altı ve geri al şeridi onunla kayar
  const cubukGoz=window.ResizeObserver?new ResizeObserver(l=>document.body.style.setProperty('--cubuk',l[l.length-1].target.offsetHeight+'px')):null;
  function odakGec(y){if(tekIs)return;if(akisSon){if(y<0&&prevOpen.length){akisSon=false;render();basaDon()}return}if(y>0&&odakIdx>=prevOpen.length-1)akisSon=true;else{odakIdx=Math.max(0,odakIdx+y);akisId=prevOpen[odakIdx]||null}render();basaDon()}
  $('akisUst').addEventListener('click',e=>{const b=e.target.closest('[data-odak]');if(!b)return;if(b.dataset.odak==='cik')odakKur(false);else odakGec(+b.dataset.odak)});
  // ── toplu cevap
  let topluKip=false;const topluSecili=new Set();
  function topluKur(v){topluKip=!!v;if(!v)topluSecili.clear();if(v&&odakKip)odakKur(false);document.body.classList.toggle('toplu-kip',topluKip);render()}
  function topluCiz(){$('topluBar').hidden=!(topluKip&&sekme==='open');$('topluSayi').textContent=topluSecili.size;document.querySelectorAll('[data-toplu-is]').forEach(b=>{if(!['hepsi','cik'].includes(b.dataset.topluIs))b.disabled=!topluSecili.size})}
  document.addEventListener('change',e=>{const c=e.target.closest&&e.target.closest('[data-toplu]');if(!c)return;if(c.checked)topluSecili.add(c.dataset.toplu);else topluSecili.delete(c.dataset.toplu);topluCiz()});
  $('topluBar').addEventListener('click',e=>{const b=e.target.closest('[data-toplu-is]');if(!b)return;const is=b.dataset.topluIs;
    if(is==='cik'){topluKur(false);return}
    if(is==='hepsi'){if(lastOpen.every(id=>topluSecili.has(id)))topluSecili.clear();else lastOpen.forEach(id=>topluSecili.add(id));render();return}
    const atla=is==='sonra'?[]:[...topluSecili].filter(id=>{const it=maddeBul(id);const s=state[id]||{},v=[].concat(s.choice||[]).length;return !it||!oneriVar(it)||(!!String(s.note||'').trim()&&!v)||(notIster(it,{choice:v?s.choice:it.recv})&&!String(s.note||'').trim())});
    const ids=[...topluSecili].filter(id=>lastOpen.includes(id)&&!atla.includes(id));if(!ids.length){if(atla.length)setStatus('seçtiklerinde önerim yok ya da acil; tek tek cevapla','uyari');return}kaydet_geri('toplu cevap',ids);const zaman=new Date().toISOString();
    ids.forEach(id=>{const it=maddeBul(id)||{};const st=Object.assign({},state[id]);
      if(is==='sonra'){st.later=true}else{if(!st.choice&&it.recv)st.choice=it.recv;st.done=true;st.doneAt=zaman;st.later=false}
      state[id]=st;persist(id);if(st.done)formTamamla(id,zaman)});
    topluSecili.clear();atla.forEach(id=>topluSecili.add(id));render();geriDuyur(ids.length+(is==='sonra'?' madde sonraya atıldı':' öneri kabul edildi')+(atla.length?', '+atla.length+' madde sana kaldı':''))});
  // ── komut paleti: madde, sayfa, komut
  let paletSec=0,paletL=[];
  function paletKomutlar(){const K=[['Açık maddeler','komut',()=>{setSekme('open');render();scrollTo({top:0})}],['Bitti','komut',()=>{setSekme('done');render();scrollTo({top:0})}],
      ['Sadece acil','komut',()=>{onlyUrgent=true;$('onlyUrgent').setAttribute('aria-pressed',true);setSekme('open');render()}],
      [odakKip?'Listeye dön':'Sırayla cevapla (odak modu)','komut',()=>{setSekme('open');odakKur(!odakKip)}],[topluKip?'Toplu cevabı bitir':'Toplu cevap: birden çok maddeyi seç','komut',()=>{setSekme('open');topluKur(!topluKip)}],
      ['Ayarlar','komut',()=>ayarAc(true)],['Tema: gündüz / gece','komut',()=>$('swBtn').click()],['Kararları kopyala','komut',()=>$('copy').click()],['Cevapları kopyala','komut',()=>$('cevapKopyala').click()],['Yeni oturumda devam','komut',()=>$('devamBtn').click()],
      ['Haftalık karar özeti','komut',()=>ozetAc()],['Yazdır / PDF','komut',()=>window.print()],['Ajana yaz','komut',()=>yaprakAc('ekleOrtu')],
      ['Yardım ve kısayollar','komut',()=>yaprakAc('kilavuz')]];
    document.querySelectorAll('.tab[data-sayfa]').forEach(t=>K.push([t.textContent,'sayfa',()=>{setSekme(t.dataset.sekme);render();scrollTo({top:0})}]));
    return K.map(([t,tur,f])=>({t,tur,f}))}
  // önce maddeler ve sayfalar; komutlar yalnız masaüstünde, bir şey yazınca. Türkçe büyük küçük harf, şık ve metin de aranır
  const trKucuk=x=>String(x||'').toLocaleLowerCase('tr');
  function paletListe(q){q=trKucuk(q).trim();
    const maddeler=D.items.filter(it=>!it.resolved).concat(mine()).map(it=>({id:it._mine?'':it.id,t:baslik(it.title),ic:[(it.options||[]).map(o=>o.t).join(' '),it.why,it.body,(state[it.id]||{}).note].join(' '),tur:isDone(it)?'bitti':'',f:()=>maddeyeGit(it.id)}));
    const kom=paletKomutlar(),eski=gunlukListe().map(k=>({id:k.id,t:baslik(k.t),ic:(k.l||'')+' '+(k.y||''),tur:'eski',f:()=>maddeyeGit(k.id)}));
    if(!q)return maddeler.filter(x=>!x.tur).concat(kom.filter(x=>x.tur==='sayfa')).slice(0,40);
    const p=q.split(/\s+/),puan=x=>{const a=trKucuk((x.id||'')+' '+x.t);if(trKucuk(x.id)===q)return 0;if(trKucuk(x.t).startsWith(q))return 1;if(a.includes(q))return 2;if(p.every(w=>a.includes(w)))return 3;const b=a+' '+trKucuk(x.ic);return p.every(w=>b.includes(w))?4:9};
    return maddeler.concat(kom.filter(x=>x.tur==='sayfa'||!mobilMi()),eski).map(x=>[puan(x)+(x.tur==='komut'||x.tur==='eski'?.5:0),x]).filter(([n])=>n<9).sort((a,b)=>a[0]-b[0]).map(([,x])=>x).slice(0,60)}
  function paletCiz(){paletL=paletListe($('paletGir').value);paletSec=Math.min(paletSec,Math.max(0,paletL.length-1));
    $('paletListe').innerHTML=paletL.map((x,i)=>`<li role="option" data-i="${i}" aria-selected="${i===paletSec}"><span class="pt">${esc(x.t)}</span>${x.tur?`<span class="tur">${x.tur}</span>`:''}</li>`).join('')||'<li aria-disabled="true"><span class="pt">Eşleşen yok</span></li>';
    const s=$('paletListe').querySelector('[aria-selected="true"]');s&&s.scrollIntoView({block:'nearest'})}
  function paletAc(){yaprakKapat(false);$('paletOrtu').hidden=false;$('paletGir').value='';paletSec=0;paletCiz();$('paletGir').focus();gunlukAl()}
  function paletKapat(){$('paletOrtu').hidden=true}
  function paletCalis(i){const x=paletL[i];if(!x)return;paletKapat();x.f()}
  $('araBtn').addEventListener('click',paletAc);
  $('paletGir').addEventListener('input',()=>{paletSec=0;paletCiz()});
  $('paletGir').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();paletSec=Math.min(paletL.length-1,paletSec+1);paletCiz()}else if(e.key==='ArrowUp'){e.preventDefault();paletSec=Math.max(0,paletSec-1);paletCiz()}else if(e.key==='Enter'){e.preventDefault();paletCalis(paletSec)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();paletKapat()}});
  $('paletListe').addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(li)paletCalis(+li.dataset.i)});
  $('paletOrtu').addEventListener('click',e=>{if(e.target===$('paletOrtu')||e.target.closest('[data-palet-kapat]'))paletKapat()});
  // ── haftalık karar özeti: son yedi günde kapanan kararlar, md
  function ozetMetni(){const sinir=Date.now()-7*864e5;const lst=D.items.filter(it=>{const s=state[it.id]||{};return s.done&&s.doneAt&&new Date(s.doneAt)>=sinir}).sort((a,b)=>String(state[a.id].doneAt).localeCompare(String(state[b.id].doneAt)));
    const g=t=>new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'long'});const hucre=x=>String(x||'').replace(/\|/g,'/').replace(/\s+/g,' ').trim();
    const sat=lst.map(it=>{const s=state[it.id];return `| ${it.id} | ${hucre(baslik(it.title))} | ${hucre([secimEtiket(it,s.choice||''),s.note].filter(Boolean).join('; ')||'tamam')} | ${hucre(s.gerekce||'')} | ${g(s.doneAt)} |`});
    return `# ${baslikKisa()}: haftalık karar özeti\n\n${g(sinir)} ile ${g(Date.now())} arası, ${lst.length} karar.\n\n`+(lst.length?`| Madde | Konu | Karar | Gerekçe | Tarih |\n| --- | --- | --- | --- | --- |\n${sat.join('\n')}\n`:'Bu hafta kapanan karar yok.\n')}
  function ozetAc(){menuAc(false);$('ozetMetin').textContent=ozetMetni();$('ozetOrtu').hidden=false}
  $('ozetBtn').addEventListener('click',ozetAc);$('yazdirBtn').addEventListener('click',()=>{menuAc(false);setTimeout(()=>window.print(),200)});
  $('ozetOrtu').addEventListener('click',async e=>{const b=e.target.closest('[data-ozet]');if(e.target===$('ozetOrtu')||(b&&b.dataset.ozet==='kapat')){$('ozetOrtu').hidden=true;return}if(!b)return;const t=$('ozetMetin').textContent;
    if(b.dataset.ozet==='kopyala'){try{await navigator.clipboard.writeText(t);setStatus('özet kopyalandı','ok')}catch(_){setStatus('kopyalanamadı','uyari')}}
    if(b.dataset.ozet==='indir'){const ad=(D.id||'defter')+'-haftalik-ozet.md';if(indirici){try{await indirici.save({filename:ad,data:new Blob([t],{type:'text/markdown'})});setStatus('indirildi','ok')}catch(e2){setStatus(e2&&e2.code==='declined'?'indirme iptal edildi':'indirilemedi; Kopyala','uyari')}}else setStatus('bu görünümde indirilemiyor; Kopyala','uyari')}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('ozetOrtu').hidden){$('ozetOrtu').hidden=true;e.stopPropagation()}},true);
  // ── boy bekçisi: ajana arşiv isteği tek tıkla
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-boy]');if(!b)return;const id='UG-'+Date.now().toString(36);
    state[id]={title:'Defteri arşivle: eski ve sonraya atılan maddeleri arşive al',body:'Boy bekçisi: açık madde sınırı aşıldı.',from:'kullanici',createdAt:new Date().toISOString()};persist(id);state._boyUyari={at:new Date().toISOString()};persist('_boyUyari');render();setStatus('istek eklendi','ok')});
  // ── ⋯ menüsü dışına basınca kapanır
  document.addEventListener('click',e=>{document.querySelectorAll('details.daha[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})});
  // ── kaydırarak cevap: sağa Tamamla, sola Sonra (dokunmatik)
  let ky=null,kyZaman=0;
  // 76: yatay kaydırmanın tek yeri. İçerik parmağı izler; kısa bırakılırsa ya da hareket kesilirse geri döner ve hiçbir şey olmaz. Ekran kenarı tarayıcının geri hareketine kalır
  const azHareket=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function kaydirma({bul,basla,oyna,bitir}){let c=null;
    document.addEventListener('pointerdown',e=>{if(c&&c.on)bitir(c,false);c=null;if(e.pointerType!=='touch'||!e.isPrimary||e.clientX<18||e.clientX>innerWidth-18)return;const k=bul(e);if(k)c={k,p:e.pointerId,x:e.clientX,y:e.clientY,t:Date.now(),dx:0,on:false}});
    document.addEventListener('pointermove',e=>{if(!c||e.pointerId!==c.p)return;const dx=e.clientX-c.x,dy=e.clientY-c.y;
      if(!c.on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){c=null;return}if(Math.abs(dx)<12)return;c.on=true;c.k.classList.add('kayiyor');if(basla)basla(c)}
      c.dx=dx;oyna(c)});
    const son=e=>{if(!c||e.pointerId!==c.p)return;const o=c;c=null;if(!o.on)return;kyZaman=Date.now();const hiz=Date.now()-o.t<260&&Math.abs(o.dx)>60;bitir(o,e.type==='pointerup'&&(hiz||Math.abs(o.dx)>=Math.min(130,innerWidth*.3)))};
    document.addEventListener('pointerup',son);document.addEventListener('pointercancel',son)}
  document.addEventListener('click',e=>{if(Date.now()-kyZaman<350&&e.target.closest&&e.target.closest('#open,.sn-pano,#medyaKutu')){e.preventDefault();e.stopPropagation()}},true);
  // satır: sağa çekince ana düğmenin işi, tek dokunuşla bitmeyecek maddede Aç; sola çekince Sonra
  function kyIs(id){const it=maddeBul(id),s=state[id]||{},dolu=!![].concat(s.choice||[]).length||!!String(s.note||'').trim();if(!it||it._mine)return {ad:'Aç',ik:'sag',ac:1};
    if(isText(it))return {ad:'Okudum',ik:'tamam'};if(it.type==='task')return {ad:'Yaptım',ik:'tamam'};
    if(!dolu&&oneriVar(it)&&!alanlarOf(it).length&&!notIster(it,{choice:it.recv}))return {ad:'Öneriyle',ik:'tamam',oneri:1};
    if(dolu&&!alanlarOf(it).length&&!secimSart(it)&&!notIster(it,s))return {ad:'Tamam',ik:'tamam'};return {ad:'Aç',ik:'sag',ac:1}}
  kaydirma({bul:e=>ayar.kaydir===false||odakKip||topluKip||sekme!=='open'||!mobilMi()||e.target.closest('.drag')?null:e.target.closest('#open .card.kisa'),
    basla:c=>{c.is=kyIs(c.k.dataset.id);c.et=document.createElement('span');c.et.className='kay-etiket';c.k.prepend(c.et)},
    oyna:c=>{const sag=c.dx>0;if(c.sag!==sag){c.sag=sag;c.k.dataset.yon=sag?'sag':'sol';c.et.innerHTML=sag?ik(c.is.ik)+esc(c.is.ad):ik('saat')+'Sonra'}
      c.k.classList.toggle('birakilir',Math.abs(c.dx)>=Math.min(130,innerWidth*.3));c.k.style.setProperty('--kay',c.dx+'px')},
    bitir:(c,oldu)=>{const {k}=c,id=k.dataset.id,git=oldu&&!(c.sag&&c.is.ac);k.classList.add('birak');k.style.setProperty('--kay',git?(c.sag?'110%':'-110%'):'0px');
      setTimeout(()=>{k.classList.remove('kayiyor','birak','birakilir');k.style.removeProperty('--kay');c.et.remove();if(!oldu)return;
        if(!c.sag){kaydet_geri('sonraya atma',[id]);state[id]=Object.assign({},state[id],{later:true});persist(id);render();geriDuyur('Sonraya atıldı');return}
        if(c.is.ac){kyZaman=0;kisaAc(id);return}
        const once=anlikAl([id]);if(c.is.oneri)state[id]=Object.assign({},state[id],{choice:maddeBul(id).recv});complete(id,once)},azHareket()?0:180)}});
  // madde, sahne ve görsel ekranı: parmakla birlikte kayar, yandaki gelir; gidecek yer yoksa yalnız esner
  function sayfaKaydir(bul,olur,gec){kaydirma({bul:e=>document.querySelector('.daha[open]')?null:bul(e),oyna:c=>{c.k.style.setProperty('--kay',(olur(c.dx<0?1:-1)?c.dx:c.dx*.22)+'px')},
    bitir:(c,oldu)=>{const {k}=c,y=c.dx<0?1:-1,git=oldu&&olur(y);k.classList.add('birak');k.style.setProperty('--kay',git?(y>0?'-105vw':'105vw'):'0px');
      setTimeout(()=>{k.classList.remove('kayiyor','birak');k.style.removeProperty('--kay');if(!git)return;gec(y);const n=bul.simdi();if(n&&!azHareket()){n.classList.add(y>0?'gir-sag':'gir-sol');setTimeout(()=>n.classList.remove('gir-sag','gir-sol'),220)}},azHareket()?0:150)}})}
  const kayEngel='input,textarea,select,button,a,summary,audio,video,.ses-ek,.karsi,.not-sar,.sn-cubuk';
  {const bos=e=>{const t=e.target.closest('.tablo-sar,pre');return !e.target.closest(kayEngel+',.ortu,.tuval,.top,.geri-serit,.akis-ust')&&!(t&&t.scrollWidth>t.clientWidth+1)},madde=e=>odakKip&&sekme==='open'&&!yaprak&&bos(e)?madde.simdi():null;madde.simdi=()=>document.querySelector('.card.odak-bu')||(akisSon&&document.querySelector('#open .gonder'))||null;
    sayfaKaydir(madde,y=>!tekIs&&(akisSon?y<0&&prevOpen.length>0:y>0||odakIdx>0),odakGec);
    const snDug=y=>document.querySelectorAll('.sn-pano .sn-ust [data-sn-gec]')[y>0?1:0],sahne=e=>document.body.classList.contains('sn-tam')&&!yaprak&&bos(e)?sahne.simdi():null;sahne.simdi=()=>document.querySelector('.sn-pano .sn-sahne');
    sayfaKaydir(sahne,y=>{const b=snDug(y);return !!b&&!b.disabled},y=>{kyZaman=0;snDug(y).click()});
    const gorsel=e=>/^(gorsel|video|ses|resim|metin|pdf)$/.test($('tuval').dataset.kip||'')&&!($('tuval').dataset.kip==='resim'&&cizilir())&&!$('tuval').classList.contains('zoomlu')&&!e.target.closest('button,a,input,textarea,audio')&&e.target.closest('#tuval .sahne')?gorsel.simdi():null;gorsel.simdi=()=>$('tuval').dataset.kip==='resim'?document.querySelector('.tuval-sar'):$('medyaKutu');
    sayfaKaydir(gorsel,()=>medya(tv.id).length>1,medyaGec)}
  // ── bütçe satırı (ajan yazar: "butce")
  if(D.butce)$('butceBilgi').textContent='Bu hafta ≈ '+D.butce+' · ';

  // ── 46: kaynak güven sınıfları, BibTeX ve RIS, yedek, ⋯ menüsünde klavye, uzun önerim
  const guvenAd={hakemli:['hakemli dergi','Hakem denetiminden geçmiş dergi makalesi'],kitap:['akademik kitap','Akademik yayınevi ya da üniversite yayını'],tez:['tez','Yüksek lisans ya da doktora tezi'],rapor:['kurum raporu','Kamu kurumu, müze ya da vakıf raporu'],arsiv:['arşiv belgesi','Birincil kaynak: arşiv, katalog, belge'],basin:['basın','Gazete, dergi, blog: veri olur, dayanak olmaz']};
  const bibAnahtar=(k,i)=>((String(k.yazar||'kaynak').split(/[,;\s]/)[0]||'kaynak').normalize('NFD').replace(/[^\w]/g,'')+(k.yil||'')+'_'+(i+1));
  const bibTur=k=>({hakemli:'article',kitap:'book',tez:'phdthesis',rapor:'techreport'})[k.guven]||(k.dergi?'article':'misc');
  function bibtex(){return (D.kaynakca||[]).map((k,i)=>{const a=[['title',k.baslik],['author',String(k.yazar||'').replace(/\s*[;&]\s*/g,' and ')],['year',k.yil],['journal',k.dergi],['doi',k.doi],['url',k.url],['note',k.neden]].filter(([,v])=>v);
    return '@'+bibTur(k)+'{'+bibAnahtar(k,i)+',\n'+a.map(([n,v])=>'  '+n+' = {'+String(v).replace(/[{}]/g,'')+'}').join(',\n')+'\n}'}).join('\n\n')+'\n'}
  function ris(){return (D.kaynakca||[]).map(k=>{const ty=({hakemli:'JOUR',kitap:'BOOK',tez:'THES',rapor:'RPRT'})[k.guven]||(k.dergi?'JOUR':'GEN');
    const l=['TY  - '+ty,'TI  - '+(k.baslik||'')];String(k.yazar||'').split(/\s*;\s*/).filter(Boolean).forEach(a=>l.push('AU  - '+a));if(k.yil)l.push('PY  - '+k.yil);if(k.dergi)l.push('JO  - '+k.dergi);if(k.doi)l.push('DO  - '+k.doi);if(k.url)l.push('UR  - '+k.url);if(k.neden)l.push('N1  - '+k.neden);l.push('ER  - ');return l.join('\r\n')}).join('\r\n\r\n')+'\r\n'}
  async function dosyaVer(ad,metin,tur){if(indirici){try{await indirici.save({filename:ad,data:new Blob([metin],{type:tur})});setStatus('indirildi: '+ad,'ok');return}catch(e){if(e&&e.code==='declined'){setStatus('indirme iptal edildi','uyari');return}}}
    try{await navigator.clipboard.writeText(metin);setStatus('bu görünümde indirilemiyor; içerik panoya kopyalandı','uyari')}catch(_){setStatus('indirilemedi','uyari')}}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-kaynak-indir]');if(!b)return;const bib=b.dataset.kaynakIndir==='bib';dosyaVer((D.id||'kaynakca')+(bib?'.bib':'.ris'),bib?bibtex():ris(),bib?'application/x-bibtex':'application/x-research-info-systems')});
  function yedekMetni(){const g=new Date().toISOString().slice(0,10);const sat=[`# ${baslikKisa()}: yedek (${g})`,'',D.purpose||'',''];
    D.items.concat(mine()).forEach(it=>{const s=state[it.id]||{};sat.push(`## ${it.id} ${baslik(it.title)}`,'',`Durum: ${s.done?'tamamlandı '+String(s.doneAt||'').slice(0,10):'açık'}`);
      if(s.choice)sat.push('Karar: '+secimEtiket(it,s.choice));if(s.note)sat.push('Not: '+s.note);if(s.gerekce)sat.push('Gerekçe: '+s.gerekce);if(it.rec)sat.push('Önerim: '+recMetin(it));
      dosyaNotlari(it.id).forEach(n=>sat.push('Dosya notu, '+n.ad+': '+n.not));(s.sorular||[]).forEach(q=>sat.push('Soru: '+q.q));sat.push('')});
    if((D.kaynakca||[]).length){sat.push('## Kaynakça','');D.kaynakca.forEach(k=>sat.push('- '+kunye(k)))}
    return sat.join('\n')+'\n'}
  $('yedekBtn').addEventListener('click',async()=>{menuAc(false);const g=new Date().toISOString().slice(0,10);
    const veri={defter:{id:D.id,title:D.title,purpose:D.purpose||'',url:D.url||''},tarih:new Date().toISOString(),maddeler:D.items,cevaplar:state,kaynakca:D.kaynakca||[],sayfalar:D.sayfalar||[]};
    await dosyaVer((D.id||'defter')+'-yedek-'+g+'.md',yedekMetni(),'text/markdown');
    setTimeout(()=>dosyaVer((D.id||'defter')+'-yedek-'+g+'.json',JSON.stringify(veri,null,1),'application/json'),400)});
  // ⋯ menüsü: açılınca ilk öğe, ok tuşlarıyla gezilir, Esc kapatır
  document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList||!d.classList.contains('daha')||!d.open)return;const f=d.querySelector('.daha-menu button,.daha-menu a');f&&f.focus({preventScroll:true})},true);
  document.addEventListener('keydown',e=>{const m=e.target.closest&&e.target.closest('.daha-menu');if(!m)return;const l=[...m.querySelectorAll('button,a')].filter(x=>x.offsetParent!==null);const i=l.indexOf(e.target);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus()}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const d=m.closest('details');d.open=false;d.querySelector('summary').focus()}},true);
  document.addEventListener('click',e=>{const r=e.target.closest&&e.target.closest('.rec.uzun');if(r&&!e.target.closest('a'))r.classList.toggle('ac')});

  // ── başlat
  document.documentElement.lang='tr';
  {const m=/\u015fablon s\u00fcr\u00fcm\u00fc: (\d+)/.exec(document.documentElement.innerHTML.slice(0,6000));const el=$('surumNo');if(el)el.textContent=m?m[1]:'?'}
  if(D.purpose)$('purpose').innerHTML=mdSatir(D.purpose);
  // D206: ikinci açılıştan sonra amaç tek satır, dokununca açılır
  {let n=0;try{n=(+localStorage.getItem('kd-ziyaret-'+D.id)||0)+1;localStorage.setItem('kd-ziyaret-'+D.id,String(n))}catch(_){}
    const pu=$('purpose');if(n>=2&&D.purpose){pu.classList.add('kisa');pu.title='Tamamını göster';pu.tabIndex=0;
      const ac=()=>{const k=pu.classList.toggle('kisa');pu.title=k?'Tamamını göster':''};pu.addEventListener('click',e=>{if(!e.target.closest('a'))ac()});pu.addEventListener('keydown',e=>{if(e.key==='Enter')ac()})}}
  // ── okuma sayfaları ve kaynakça: kaynak JSON'daki sayfalar ve kaynakca alanlarından
  function sayfalariKur(){const ss=(Array.isArray(D.sayfalar)?D.sayfalar:[]).filter(x=>x&&x.id&&x.ad).slice();
    if(Array.isArray(D.kaynakca)&&D.kaynakca.length)ss.push({id:'kaynakca',ad:D.kaynakcaAd||'Kaynakça',kaynakca:true});
    if(!ss.length)return;const tb=document.querySelector('.tabs'),pk=$('sayfaPanelleri');tb.classList.add('cok');
    // durum "kapali": sekme çubuğunda durmaz; "Diğer" altında koşulu ve maliyetiyle listelenir, istenince gösterilir
    const kapali=ss.filter(x=>x.durum==='kapali'),acikS=ss.filter(x=>x.durum!=='kapali');
    const panelKur=(x,kap)=>{const v='s-'+x.id;const d=document.createElement('div');d.className='sayfa-panel';d.id='panel-'+v;d.setAttribute('role','tabpanel');d.hidden=true;if(kap)d.dataset.kapali='1';
      d.innerHTML=(kap?'<button type="button" class="ghost sayfa-geri" data-sekme="s-_diger">← Diğer sayfalar</button>':'')+(x.kaynakca?kaynakcaHtml():(x.tur==='senaryo'&&D.senaryo?'<div class="sn" data-sn></div>':'<div class="body sayfa-icerik">'+md(x.body||'')+'</div>'));pk.appendChild(d)};
    const sekmeKur=(v,ad)=>{const b=document.createElement('button');b.className='tab';b.dataset.sekme=v;b.dataset.sayfa='1';b.setAttribute('role','tab');b.setAttribute('aria-selected','false');b.textContent=ad;tb.appendChild(b)};
    acikS.forEach(x=>{sekmeKur('s-'+x.id,x.ad);panelKur(x,false)});
    if(kapali.length){sekmeKur('s-_diger','Diğer ('+kapali.length+')');
      const d=document.createElement('div');d.className='sayfa-panel';d.id='panel-s-_diger';d.setAttribute('role','tabpanel');d.hidden=true;
      d.innerHTML='<div class="body"><p>Bu sayfalar şimdilik kapalı: ajan onları güncellemez, token harcamaz. Koşulu gelince açılır; yüksek maliyetli olanı açmadan önce sana sorar.</p></div><ul class="diger-liste">'+kapali.map(x=>`<li><span class="ad">${esc(x.ad)}</span><span class="kosul">${x.kosul?'Açılır: '+mdSatir(x.kosul):'Koşulu yazılmadı'}${x.m?` <span class="maliyet m${ ({yok:0,'düşük':1,orta:2,'yüksek':3})[String(x.m).toLowerCase()]??1}" title="Açmanın token maliyeti">m ${esc(x.m)}</span>`:''}</span><button type="button" class="ghost" data-sekme="s-${esc(x.id)}">Göster</button></li>`).join('')+'</ul>';pk.appendChild(d);
      kapali.forEach(x=>panelKur(x,true))}}
  const kunye=k=>(k.yazar||'[yazar]')+' ('+(k.yil||'t.y.')+'). '+(k.baslik||'')+'.'+(k.dergi?' '+k.dergi+'.':'')+(k.doi?' https://doi.org/'+k.doi:(k.url?' '+k.url:''));
  function kaynakcaHtml(){const lst=D.kaynakca,gr=[...new Set(lst.map(k=>k.grup).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
    return `<div class="kaynak-arac"><input type="search" class="kaynak-ara" placeholder="Kaynaklarda ara" aria-label="Kaynaklarda ara"><select class="kaynak-grup" aria-label="Gruba göre"><option value="">Bütün gruplar (${lst.length})</option>${gr.map(g=>`<option>${esc(g)}</option>`).join('')}</select>${lst.some(k=>k.guven)?`<select class="kaynak-guven" aria-label="Güven sınıfına göre"><option value="">Bütün türler</option>${window.Object.entries(guvenAd).filter(([g])=>lst.some(k=>k.guven===g)).map(([g,[a]])=>`<option value="${g}">${a}</option>`).join('')}</select>`:''}<button type="button" class="btn ghost" data-kaynak-indir="bib" title="Zotero, Mendeley ve Word için">BibTeX indir</button><button type="button" class="btn ghost" data-kaynak-indir="ris">RIS indir</button></div>
    <div class="kaynak-liste">${lst.slice().sort((a,b)=>String(a.grup||'').localeCompare(String(b.grup||''),'tr')||String(a.yil||'').localeCompare(String(b.yil||''))).map(k=>`<div class="kaynak${k.geri_cekildi?' cekildi':''}" data-g="${esc(k.grup||'')}" data-guven="${esc(k.guven||'')}" data-ara="${esc([k.baslik,k.yazar,k.dergi,k.yil,k.grup,k.neden].join(' ').toLowerCase())}">
      <div class="kaynak-baslik">${esc(k.baslik||'')}</div>
      <div class="kaynak-meta">${k.geri_cekildi?'<span class="pill cekildi" title="Dergide geri çekildiği kayıtlı; dayanak olarak kullanma">geri çekildi</span> ':''}${k.guven&&guvenAd[k.guven]?`<span class="pill guven g-${k.guven}" title="${guvenAd[k.guven][1]}">${guvenAd[k.guven][0]}</span> `:''}${k.dogrulandi?`<span class="pill dogru" title="Künye dizinden doğrulandı">DOI doğrulandı · ${esc(String(k.dogrulandi).slice(0,10))}</span> `:''}${k.grup?`<span class="pill">${esc(k.grup)}</span> `:''}${esc([k.yazar,k.dergi,k.yil].filter(Boolean).join(' · '))}${k.doi?` · <a href="https://doi.org/${esc(k.doi)}" target="_blank" rel="noopener">doi.org/${esc(k.doi)}</a>`:(k.url?` · <a href="${esc(k.url)}" target="_blank" rel="noopener">bağlantı</a>`:' · <span class="soluk">DOI yok</span>')}</div>
      ${k.neden?`<div class="kaynak-neden">${mdSatir(k.neden)}</div>`:''}
      <details class="kunye"><summary>künye</summary><code>${esc(kunye(k))}</code>${kopyaSvg}</details></div>`).join('')}</div><p class="kaynak-yok" hidden>Eşleşen kaynak yok.</p>`}
  function kaynakSuz(panel){const q=(panel.querySelector('.kaynak-ara').value||'').trim().toLowerCase(),g=panel.querySelector('.kaynak-grup').value,gv=(panel.querySelector('.kaynak-guven')||{}).value||'';let n=0;
    panel.querySelectorAll('.kaynak').forEach(k=>{const v=(!g||k.dataset.g===g)&&(!gv||k.dataset.guven===gv)&&(!q||k.dataset.ara.includes(q));k.hidden=!v;if(v)n++});panel.querySelector('.kaynak-yok').hidden=n>0}
  document.addEventListener('input',e=>{const p=e.target.closest&&e.target.closest('.sayfa-panel');if(p&&(e.target.classList.contains('kaynak-ara')))kaynakSuz(p)});
  document.addEventListener('change',e=>{const p=e.target.closest&&e.target.closest('.sayfa-panel');if(p&&(e.target.classList.contains('kaynak-grup')||e.target.classList.contains('kaynak-guven')))kaynakSuz(p)});
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-teyit]');if(!b)return;const id=b.dataset.teyit;state[id]=Object.assign({},state[id]);
    if(state[id].teyit)delete state[id].teyit;else state[id].teyit=new Date().toISOString();persist(id);render()});
  sayfalariKur();   // senaryo sayfası ilk render()'da çizilir
  // ── hızlı cevap, hayır nedeni, soru, dinle, Claude'a gönder
  document.addEventListener('click',e=>{const t=e.target;
    const hz=t.closest&&t.closest('[data-hz]');
    if(hz){const kutu=hz.closest('.hizli'),id=kutu.dataset.hizli,it=maddeBul(id);if(!it)return;state[id]=Object.assign({},state[id]);const st=state[id],nt=document.getElementById('note-'+id);
      if(hz.dataset.hz==='tamam'){if(it.options&&!st.choice&&it.recv&&!it.coklu)st.choice=it.recv;if(!(nt&&nt.value.trim()))st.note='Tamam';else st.note=nt.value.trim();complete(id);return}
      if(hz.dataset.hz==='hayir'){const rn=kutu.querySelector('.ret-neden');rn.hidden=!rn.hidden;return}
      if(hz.dataset.hz==='soru'){const sk=kutu.closest('.card').querySelector('.soru-kutu');if(sk.hidden)kutuAc(sk.closest('.card'),'.soru-kutu');else sk.hidden=true;return}}
    const rt=t.closest&&t.closest('[data-ret]');
    if(rt){const id=rt.closest('.hizli').dataset.hizli;const nt=document.getElementById('note-'+id),ek=nt?nt.value.trim():'';if(ek)state[id]=Object.assign({},state[id],{note:ek});const once=anlikAl([id]);state[id]=Object.assign({},state[id]);
      state[id].note='Hayır: '+rt.dataset.ret.toLowerCase()+(ek&&!/^hayır/i.test(ek)?'. '+ek:'');state[id].ret=rt.dataset.ret;complete(id,once);return}
    const sq=t.closest&&t.closest('[data-soru-kaydet]');
    if(sq){const id=sq.dataset.soruKaydet,ta=document.querySelector(`[data-soru-gir="${window.CSS.escape(id)}"]`),q=ta?ta.value.trim():'';if(!q)return;
      state[id]=Object.assign({},state[id]);state[id].sorular=(state[id].sorular||[]).concat([{q,at:new Date().toISOString()}]);persist(id);taslaklar.delete('soru:'+id);render();
      setStatus('sorun deftere yazıldı','ok');return}
    const dn=t.closest&&t.closest('[data-dinle]');
    if(dn){const ss=window.speechSynthesis;if(ss.speaking){ss.cancel();dn.lastElementChild.textContent='Dinle';return}
      const it=maddeBul(dn.dataset.dinle);if(!it)return;const tmp=document.createElement('div');tmp.innerHTML=md((it.title||'')+'\n\n'+(it.body||it.why||''));
      const u=new SpeechSynthesisUtterance(tmp.textContent.replace(/\s+/g,' '));u.lang='tr-TR';u.onend=u.onerror=()=>{dn.lastElementChild.textContent='Dinle'};ss.speak(u);dn.lastElementChild.textContent='Durdur';return}
    const gn=t.closest&&t.closest('[data-gonder]');
    if(gn){const id=gn.dataset.gonder,it=maddeBul(id),st=state[id]||{};const nt=document.getElementById('note-'+id);
      const sat=['Defter '+D.id+' · '+id+' '+String(it.title).replace(/^[✎⚙ⓘ▤☐]\s*/,''),st.choice&&secimEtiket(it,st.choice)?'seçim: '+secimEtiket(it,st.choice):'',(nt&&nt.value.trim())||st.note?'not: '+((nt&&nt.value.trim())||st.note):'',...dosyaNotlari(id).map(n=>n.ad+': '+n.not),...(st.sorular||[]).map(x=>'soru: '+x.q)].filter(Boolean).join('\n');
      navigator.clipboard.writeText(sat).then(()=>setStatus('kopyalandı; Claude\'un mesaj kutusuna yapıştır','ok'),()=>setStatus('kopyalanamadı; menüden Kararları kopyala','uyari'));return}
    const kart=t.closest&&t.closest('.card[data-id]');if(kart&&!kart.classList.contains('okundu-isaret')){kart.classList.add('okundu-isaret');try{const o=JSON.parse(localStorage.getItem(gorAnahtar+'-o')||'{}');o[kart.dataset.id]=1;localStorage.setItem(gorAnahtar+'-o',JSON.stringify(o))}catch(_){}}
  });
  $('bittiAra').addEventListener('input',()=>{bittiHepsi=false;bittiCiz()});
  // görülen madde: ekranda 1,5 saniye kalınca yeni rozeti bir sonraki açılışta kalkar
  if(window.IntersectionObserver){const zaman=new Map();const io=new IntersectionObserver(l=>l.forEach(x=>{const id=x.target.dataset.id;if(x.isIntersecting)zaman.set(id,setTimeout(()=>gorduIsaretle(id),1500));else clearTimeout(zaman.get(id))}),{threshold:.4});
    const izle=()=>document.querySelectorAll('#open .card[data-id]:not(.kisa):not([data-izlenen])').forEach(k=>{k.dataset.izlenen=1;io.observe(k)});new MutationObserver(izle).observe(document.body,{childList:true,subtree:true});izle()}
  if(D.renk)document.documentElement.style.setProperty('--proje',D.renk);
  // okundu: açıp etkileştiğin ama cevaplamadığın madde soluk
  {let o={};try{o=JSON.parse(localStorage.getItem(gorAnahtar+'-o')||'{}')}catch(_){}
   const isle=()=>document.querySelectorAll('#open .card[data-id]').forEach(k=>{const st=state[k.dataset.id]||{};k.classList.toggle('okundu',!!o[k.dataset.id]&&!st.choice&&!st.note&&!st.done)});new MutationObserver(isle).observe($('open'),{childList:true});isle()}
  // ── 76: yaprak; menü, ayarlar, ajana yaz ve yardım aynı düzenle açılır, biri açılınca öteki kapanır
  let yaprak=null,yaprakDon=null,yaprakCekildi=0;document.querySelectorAll('.yaprak').forEach(y=>y.insertAdjacentHTML('afterbegin','<i class="tutamac" aria-hidden="true"></i>'));
  function yaprakKapat(don){if(!yaprak)return;kilitle();$(yaprak).hidden=true;if(yaprak==='menuOrtu')$('menuBtn').setAttribute('aria-expanded','false');yaprak=null;document.documentElement.classList.remove('yaprak-acik');
    if(don!==false&&yaprakDon&&yaprakDon.isConnected)yaprakDon.focus({preventScroll:true})}
  function yaprakAc(id){const k=document.activeElement,y=yaprak?yaprakDon:(k===document.body?null:k);yaprakKapat(false);yaprakDon=y;yaprak=id;const o=$(id);o.hidden=false;const yp=o.querySelector('.yaprak');yp.scrollTop=0;yp.classList.toggle('sabit',yp.scrollHeight<=yp.clientHeight+1);document.documentElement.classList.add('yaprak-acik');if(id==='menuOrtu')$('menuBtn').setAttribute('aria-expanded','true');
    const f=o.querySelector(id==='menuOrtu'?'nav button':'textarea')||o.querySelector('button');f&&f.focus({preventScroll:true})}
  const menuAc=ac=>{if(ac)yaprakAc('menuOrtu');else if(yaprak==='menuOrtu')yaprakKapat()};
  const ayarAc=ac=>{if(ac){ayarPanelGuncelle();yaprakAc('ayarOrtu')}else if(yaprak==='ayarOrtu')yaprakKapat()};
  {let c=null;document.addEventListener('pointerdown',e=>{const y=e.pointerType==='touch'&&yaprak&&yaprak!=='ekleOrtu'&&mobilMi()&&e.target.closest('.yaprak');c=y&&(e.target.closest('.tutamac,.yaprak-bas')||y.classList.contains('sabit'))&&!e.target.closest('textarea,input')?{y,b:e.clientY,d:0}:null});
    document.addEventListener('pointermove',e=>{if(!c)return;c.d=e.clientY-c.b;if(c.d>8)c.y.style.transform=`translateY(${c.d}px)`});
    const bit=e=>{if(!c)return;const {y,d}=c;c=null;y.style.transition='transform .18s';y.style.transform='';setTimeout(()=>{y.style.transition=''},200);if(e.type==='pointerup'&&d>90){yaprakCekildi=Date.now();yaprakKapat()}};document.addEventListener('pointerup',bit);document.addEventListener('pointercancel',bit);
    document.addEventListener('click',e=>{if(Date.now()-yaprakCekildi<400&&e.target.closest('.yaprak')){e.preventDefault();e.stopPropagation()}},true)}
  $('menuBtn').addEventListener('click',()=>menuAc(yaprak!=='menuOrtu'));
  $('ekleBtn').addEventListener('click',()=>yaprakAc('ekleOrtu'));
  document.addEventListener('click',e=>{if(!yaprak)return;if(e.target===$(yaprak)||e.target.closest('[data-yaprak-kapat]'))yaprakKapat()});
  document.addEventListener('keydown',e=>{if(!yaprak||$('tuval').hidden===false)return;if(e.key==='Escape'){e.stopPropagation();yaprakKapat();return}
    if(e.key!=='Tab')return;const l=[...$(yaprak).querySelectorAll('button,input,textarea,summary,a')].filter(x=>x.checkVisibility()&&!x.disabled),i=l.indexOf(document.activeElement);
    if(i<0||(e.shiftKey?i===0:i===l.length-1)){e.preventDefault();l[e.shiftKey?l.length-1:0].focus()}},true);
  $('ayarPanel').addEventListener('change',e=>{const x=e.target;if(!x.dataset||!x.dataset.ayar)return;ayarDegis(x.dataset.ayar,x.dataset.acik?(x.checked?x.dataset.acik:x.dataset.kapali):x.checked)});
  $('fsSec').innerHTML=FS.map(v=>`<button class="chip" type="button" data-fs="${v}" aria-pressed="${v===fs}">${({15:'Küçük',17:'Orta',19:'Büyük'})[v]}</button>`).join('');
  $('fsSec').addEventListener('click',e=>{const b=e.target.closest('[data-fs]');if(!b)return;fs=+b.dataset.fs;try{localStorage.setItem('kd-fs',fs)}catch(_){};applyFs();[...$('fsSec').children].forEach(c=>c.setAttribute('aria-pressed',+c.dataset.fs===fs))});
  $('menuOrtu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset.git;menuAc(false);
    if(g==='acil'){onlyUrgent=!onlyUrgent;$('onlyUrgent').setAttribute('aria-pressed',onlyUrgent);setSekme('open');render();scrollTo({top:0})}
    else if(g==='ara')paletAc();
    else if(g==='ayar')ayarAc(true);
    else if(g==='toplu'){setSekme('open');topluKur(true)}
    else if(g==='kilavuz')yaprakAc('kilavuz')});

  // ── sürüm 55: senaryo sayfası (D.senaryo yapılandırılmış gelir; sahne belgesi defter/SN-<id>, önerilen sıra defter/_senaryo_sira)
  const snSt=sid=>state['SN-'+sid]||{};
  function snBul(sid){for(const b of (D.senaryo||{}).bolumler||[])for(const x of b.sahneler||[])if(x.id===sid)return x;return null}
  function snMadde(sid){const sh=snBul(sid);return sh?{id:'SN-'+sid,title:sid+' · '+(sh.ad||''),ekler:sh.kareler||[],_sahne:true}:null}
  function snKaynakSira(){return ((D.senaryo||{}).bolumler||[]).map(b=>(b.sahneler||[]).map(x=>x.id))}
  function snSira(){const k=snKaynakSira(),o=(state._senaryo_sira||{}).bolumler,kd=k.flat();
    if(Array.isArray(o)&&o.length===k.length&&o.every(Array.isArray)&&o.flat().length===kd.length&&o.flat().every(x=>kd.includes(x)))return {sira:o,oneri:JSON.stringify(o)!==JSON.stringify(k)};return {sira:k,oneri:false}}
  function snSure(sh){const st=snSt(sh.id);if(st.sure!==undefined&&st.sure!==null&&st.sure!==''&&!isNaN(+st.sure))return +st.sure;if(+sh.sure>0)return +sh.sure;
    const a=sh.alanlar||{},k=Object.keys(a).find(x=>/^s[üu]re$/i.test(x));if(!k)return 0;const m=/(\d+(?:[.,]\d+)?)\s*(dk|dakika)?/i.exec(String(a[k]));if(!m)return 0;const n=parseFloat(m[1].replace(',','.'));return m[2]?n*60:n}
  function snHedef(){const s=D.senaryo||{};if(+s.hedef_sure>0)return +s.hedef_sure;const b=s.bilgi||{},k=Object.keys(b).find(x=>/s[üu]re/i.test(x));if(!k)return 0;
    const t=String(b[k]),n=(t.match(/\d+/g)||[]).map(Number);if(!n.length)return 0;const m=Math.max.apply(null,n);return /dakika|dk/i.test(t)?m*60:m}
  const snKimler=sh=>{const st=snSt(sh.id);return Array.isArray(st.kimler)?st.kimler:(sh.kimler||[])};
  const kopyaIkon='<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="1.5"/><path d="M10.5 5.5V3.5a1.5 1.5 0 0 0-1.5-1.5H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2"/></svg>';
  const snUretimAcik=new Set();let snBekle=false,snKarsiAcik=false;
  // sıra değiştirme üç noktanın içinde
  const snCubukHtml=(sid,st,ad,dugme)=>`<div class="sn-cubuk"><button type="button" class="ek-btn" data-kare-yukle="${sid}" data-rol="" title="${ad} ekle" aria-label="${sid} ${ad.toLowerCase()} ekle">${ikonEk}</button><textarea class="sn-not" data-sahne-not="${sid}" rows="1" aria-label="${sid} için not" placeholder="Not yaz">${esc(st.not||'')}</textarea>${dugme}</div>`;
  const snSiraHtml=(sid,ek='')=>{const sira=snSira().sira.flat(),yer=sira.indexOf(sid);return `<details class="daha sn-daha"><summary aria-label="Daha fazla" title="Daha fazla">${ik('nokta3')}</summary><div class="daha-menu" role="menu"><span class="daha-ad" role="none">${sid}</span><button type="button" role="menuitem" data-sn-tasi="${sid}" data-yon="-1" ${yer>0?'':'disabled'} aria-label="${sid} bir öne al">${ik('yukari')}<span>Bir öne</span></button><button type="button" role="menuitem" class="asagi" data-sn-tasi="${sid}" data-yon="1" ${yer<sira.length-1?'':'disabled'} aria-label="${sid} bir arkaya al">${ik('yukari')}<span>Bir arkaya</span></button>${ek}</div></details>`};
  function snSahneHtml(sh){const st=snSt(sh.id),id='SN-'+sh.id,sid=esc(sh.id),g=st.gorseller||[],sure=snSure(sh),kim=snKimler(sh),kar=((D.senaryo||{}).karakterler||[]).map(k=>k.ad);
    const rolI=r=>{for(let i=g.length-1;i>=0;i--)if(g[i].rol===r)return i;return -1};
    const bos=(r,ad)=>`<button type="button" class="sn-kare-bos" data-kare-yukle="${sid}" data-rol="${r}" aria-label="${sid} ${ad} ekle">${ik('arti')}${ad}</button>`,slot=(r,ad)=>{const i=rolI(r);return i<0?bos(r,ad):`<div class="sn-kare"><span class="sn-kare-ad">${ad}</span><span class="gorsel-sar">${gorselKutu(id,g[i],i)}<button type="button" class="gorsel-sil" data-gorsel-sil="${id}" data-i="${i}" title="Kaldır" aria-label="${ad} kaldır">✕</button></span></div>`};
    const diger=g.map((x,i)=>[x,i]).filter(([x])=>x.rol!=='bas'&&x.rol!=='son');
    const alanlar=Object.entries(sh.alanlar||{}).filter(([k])=>!/^s[üu]re$/i.test(k)).map(([k,v])=>/prompt/i.test(k)?`<div class="komut-kutu prompt-kutu"><div class="komut-bas"><span>${esc(k)}</span><button type="button" class="kopyala-yazi" data-kopyala-kutu title="Kopyala">${kopyaIkon}Kopyala</button></div><pre><code>${esc(v)}</code></pre></div>`:`<div class="sn-alan"><span class="sn-ad">${esc(k)}</span><div>${mdSatir(String(v))}</div></div>`).join('');
    const bag=(sh.bagli||[]).filter(x=>D.items.some(y=>y.id===x));
    const ur=(sh.uretim||[]).concat((st.uretim||[]).filter(u=>!(sh.uretim||[]).some(v=>v.at===u.at)));
    return `<li class="sn-sahne" data-sahne="${sid}" id="sahne-${sid}">
      <div class="sn-bas"><span class="sn-tut" data-sn-tut="${sid}" title="Sürükleyip sırala" aria-hidden="true">≡</span><b class="sn-baslik">${sid} · ${esc(sh.ad||'')}</b><label class="sn-sure-gir"><input type="number" min="0" step="1" inputmode="numeric" data-sahne-sure="${sid}" value="${sure||''}" aria-label="${sid} süresi, saniye"> sn</label>${snSiraHtml(sid)}</div>
      ${kar.length?`<div class="sn-kimler" role="group" aria-label="Sahnede kim var">${kar.map(a=>`<button type="button" class="chip kucuk" data-sahne-kim="${sid}" data-kim="${esc(a)}" aria-pressed="${kim.includes(a)}">${esc(a)}</button>`).join('')}</div>`:''}
      <div class="sn-kareler">${slot('bas','Başlangıç karesi')}${slot('son','Bitiş karesi')}${ (sh.kareler||[]).length?`<div class="sn-kare"><span class="sn-kare-ad">Storyboard</span><span class="gorseller">${ekSerit({id,ekler:sh.kareler})}</span></div>`:''}${diger.length?`<div class="sn-kare"><span class="sn-kare-ad">Senin karelerin</span><span class="gorseller">${diger.map(([x,i])=>`<span class="gorsel-sar">${gorselKutu(id,x,i)}<button type="button" class="gorsel-sil" data-gorsel-sil="${id}" data-i="${i}" title="Kaldır" aria-label="Kaldır">✕</button></span>`).join('')}</span></div>`:''}</div>
      ${alanlar}
      ${bag.length?`<p class="sn-bagli">Bağlı karar: ${bag.map(x=>`<a href="#${esc(x)}" class="madde-ref" data-madde-git="${esc(x)}" title="Maddeye git">${esc(x)}</a>`).join(', ')}</p>`:''}
      <details class="sn-uretim" data-sn-ur="${sid}"${snUretimAcik.has(sh.id)?' open':''}><summary>Üretim günlüğü${ur.length?' '+ur.length:''}</summary>${ur.length?`<div class="tablo-sar"><table><thead><tr><th>Araç</th><th>Prompt</th><th>Deneme</th><th>Seçim gerekçesi</th></tr></thead><tbody>${ur.map(u=>`<tr><td>${esc(u.arac||'')}</td><td>${esc(u.prompt||'')}</td><td>${esc(u.deneme||'')}</td><td>${esc(u.secim||'')}</td></tr>`).join('')}</tbody></table></div>`:''}
        <div class="sn-uretim-gir"><input data-ur="arac" placeholder="Araç (ör. Midjourney)" aria-label="Araç"><input data-ur="deneme" type="number" min="1" placeholder="Deneme" aria-label="Deneme sayısı"><textarea data-ur="prompt" rows="2" placeholder="Kullandığın prompt" aria-label="Prompt"></textarea><input data-ur="secim" placeholder="Neden bunu seçtin" aria-label="Seçim gerekçesi"><button type="button" class="btn ghost" data-ur-ekle="${sid}">Kaydı ekle</button></div></details>
      ${snCubukHtml(sid,st,'Kare','')}
    </li>`}
  function snZamanHtml(sira){const tum=sira.flat().map(snBul).filter(Boolean),sr=tum.map(snSure),top=sr.reduce((a,b)=>a+b,0),hedef=snHedef(),yok=sr.filter(x=>!x).length;
    if(!top)return `<p class="small sn-zaman">Sahnelere saniye yazınca burada zaman çizelgesi ve toplam süre çıkar.${hedef?' Hedef '+hedef+' sn.':''}</p>`;
    return `<div class="sn-zaman"><div class="sn-serit">${tum.map((sh,i)=>sr[i]?`<button type="button" class="sn-dilim" data-sn-git="${esc(sh.id)}" style="flex:${sr[i]}" title="${esc(sh.id)} · ${esc(sh.ad||'')} · ${sr[i]} sn">${esc(sh.id)}</button>`:'').join('')}${hedef>top?`<span class="sn-bosluk" style="flex:${hedef-top}" title="Hedefe ${hedef-top} sn var"></span>`:''}</div>
      <div class="sn-zaman-yazi">Toplam <b>${top} sn</b>${hedef?' · hedef '+hedef+' sn':''}${hedef&&top>hedef?` <span class="sn-uyari">${top-hedef} sn fazla</span>`:''}${yok?' · '+yok+' sahnenin süresi yok':''}</div></div>`}
  function snZamanCiz(){const z=document.querySelector('[data-sn] .sn-zaman');if(z)z.outerHTML=snZamanHtml(snSira().sira)}
  // plan kipi (senaryo.tur === "plan"): sıralı paylaşım listesi; satır özeti hep görünür, not ve görseller okla açılır
  let snCanliIz='';const planAcik=new Set((()=>{try{return JSON.parse(localStorage.getItem('kd-plan-acik-'+D.id)||'[]')}catch(e){return []}})());
  const planKip=()=>!!(D.senaryo&&D.senaryo.tur==='plan');
  const PLAN_DURUM={taslak:'Taslak',onay:'Onay bekliyor',hazir:'Hazır',planlandi:'Zamanlandı',yayinda:'Yayında'};
  // yaklaşık platform sınırları (karakter, etiket); etiket ya da bilgi tablosundaki Platform satırından
  // kanal başına metin: "Metin" ana kanal, "Metin · Threads" gibi alanlar ayrı sekme
  const PLAN_METIN=/^metin(?:\s*[·:\-]\s*(.+))?$/i;
  const planKanal=new Map();
  function planMetinler(sh){return Object.entries(sh.alanlar||{}).filter(([k])=>PLAN_METIN.test(k))}
  function planKanalAd(sh,k){const m=PLAN_METIN.exec(k);if(m&&m[1])return m[1].trim();const sn=planSinir(sh);return sn?sn.ad:'Metin'}
  function planSinir(sh,kanal){const t=(kanal?kanal:((sh.etiket||'')+' '+(((D.senaryo||{}).bilgi||{}).Platform||''))).toLowerCase();
    if(kanal&&/threads/.test(t))return {ad:'Threads',k:500};
    if(/instagram|reels|hikâye|hikaye/.test(t))return {ad:'Instagram',k:2200,e:5,o:/reels/.test(t)?55:125};if(/linkedin/.test(t))return {ad:'LinkedIn',k:3000};if(/(^|[^a-z])x([^a-z]|$)|twitter/.test(t))return {ad:'X',k:280};return null}
  function planDurumHtml(sh,st){if(st.yayinladim&&sh.durum!=='yayinda')return '<span class="plan-durum d-yayinda" title="Elle paylaştığını işaretledin; ajan yayında diye kaydedecek">Yayınladın</span>';const onayli=st.onay&&!['hazir','planlandi','yayinda'].includes(sh.durum);
    if(onayli)return '<span class="plan-durum d-onayli" title="Metni onayladın; ajan hazır diye işaretleyecek">Onayladın</span>';
    return sh.durum&&PLAN_DURUM[sh.durum]?'<span class="plan-durum d-'+esc(sh.durum)+'">'+PLAN_DURUM[sh.durum]+'</span>':''}
  function planOnayBtn(sid,st){return '<button type="button" class="btn plan-onay'+(st.onay?' ghost':'')+'" data-plan-onay="'+sid+'" aria-pressed="'+(st.onay?'true':'false')+'" title="Metnin son hâli olduğunu ajana bildirir">'+(st.onay?'Onaylandı':'Onayla')+'</button>'}
  // etiketler: boşluk, virgül ya da noktalı virgülle ayrılır; # eklenir, noktalama atılır, tekrar eden çıkar
  function planEtiketler(v){const gor=new Set(),l=[];String(v||'').split(/[\s,;]+/).forEach(x=>{const t=x.replace(/^#+/,'').replace(/[^\p{L}\p{N}_]/gu,'');if(!t)return;const k=t.toLowerCase();if(gor.has(k))return;gor.add(k);l.push('#'+t)});return l}
  function planAlan(sh,re){const e=Object.entries(sh.alanlar||{}).find(([k])=>re.test(k));return e?String(e[1]):''}
  // paylaşıma hazır metin: açıklama, boş satır, metinde olmayan etiketler (Python paylasim_metni ile aynı)
  function planPaylasimMetni(sh,anahtar){const m=(anahtar?String((sh.alanlar||{})[anahtar]||''):planAlan(sh,/^metin$/i)).trim(),var_=new Set((m.match(/#[\p{L}\p{N}_]+/gu)||[]).map(x=>x.toLowerCase()));
    const et=planEtiketler(planAlan(sh,/^etiketler$/i)).filter(x=>!var_.has(x.toLowerCase()));return m+(et.length?(m?'\n\n':'')+et.join(' '):'')}
  // metin paylaşılacağı gibi tek blokta: açıklama ve etiketler; akışta görünen ilk kısım ayrı, devamı soluk
  function planMetinHtml(sh,sid,k,v,st){const ml=planMetinler(sh),kanal=PLAN_METIN.exec(k)[1],sn=kanal?planSinir(sh,kanal):planSinir(sh),tum=planPaylasimMetni(sh,k),h=[...tum],n=h.length,asim=sn&&n>sn.k;
    const et=new Set((tum.match(/#[\p{L}\p{N}_]+/gu)||[]).map(x=>x.toLowerCase())).size,etAsim=sn&&sn.e&&et>sn.e;
    let kes=sn&&sn.o&&n>sn.o?sn.o:0;if(kes){let j=kes;while(j>0&&!/\s/.test(h[j-1]))j--;if(j>kes*.6)kes=j}
    const blok=kes?esc(h.slice(0,kes).join(''))+'<span class="plan-kesik" title="Akışta burada kesilir; gerisi için &quot;devamı&quot;na basılır" aria-label="akışta burada kesilir"></span><span class="plan-devam">'+esc(h.slice(kes).join(''))+'</span>':esc(tum);
    const say=sn?n.toLocaleString('tr-TR')+' / '+sn.k.toLocaleString('tr-TR')+' ('+sn.ad+')':n.toLocaleString('tr-TR')+' karakter';
    return '<div class="sn-alan plan-metin"><span class="sn-ad">Metin</span><div>'+(ml.length>1?'<div class="plan-kanallar" role="tablist">'+ml.map(([a])=>'<button type="button" class="hz kucuk" role="tab" data-plan-kanal="'+sid+'" data-alan="'+esc(a)+'" aria-selected="'+(a===k?'true':'false')+'">'+esc(planKanalAd(sh,a))+'</button>').join('')+'</div>':'')+'<div class="plan-paylasim">'+blok+'</div><div class="plan-metin-alt"'+(asim||etAsim?'':' hidden')+'><span class="plan-sayac'+(asim?' asim':'')+'">'+say+(asim?' · sınır aşıldı':'')+'</span>'+(et?'<span class="plan-sayac'+(etAsim?' asim':'')+'">'+et+' etiket'+(sn&&sn.e?' / '+sn.e:'')+(etAsim?' · fazla':'')+'</span>':'')+(kes?'<span class="plan-sayac">akışta ilk '+kes+' karakter görünür</span>':'')+'</div><div class="plan-metin-alt"><button type="button" class="btn ghost" data-plan-kopyala="'+sid+'" data-alan="'+esc(k)+'" title="Etiketler dahil, paylaşılacağı gibi">Kopyala</button></div></div></div>'}
  function planEtiketHtml(sh,k,v){const sn=planSinir(sh),n=planEtiketler(v).length,asim=sn&&sn.e&&n>sn.e;
    return '<div class="sn-alan"><span class="sn-ad">'+esc(k)+'</span><div>'+mdSatir(String(v))+(n?'<div class="plan-metin-alt"><span class="plan-sayac'+(asim?' asim':'')+'">'+n+' etiket'+(sn&&sn.e?' / '+sn.e:'')+(asim?' · fazla':'')+'</span></div>':'')+'</div></div>'}
  // görsel oranı: akış 3:4 ya da 4:5, Reels ve hikâye 9:16; uymayan görsel satırda yazılır (paylaşırken kırpılır)
  function planOranBek(sh){const t=((sh.etiket||'')+' '+(((D.senaryo||{}).bilgi||{}).Platform||'')).toLowerCase();
    if(/reels|hikâye|hikaye|story|tiktok|shorts/.test(t))return {ad:'9:16',l:[9/16]};if(/instagram|threads/.test(t))return {ad:'3:4 ya da 4:5',l:[3/4,4/5]};return null}
  const planOranAd=(w,h)=>{const r=w/h,b=[['1:1',1],['4:5',.8],['3:4',.75],['9:16',9/16],['16:9',16/9],['4:3',4/3]].find(([,o])=>Math.abs(r-o)<.02);return b?b[0]:w+'×'+h};
  function planOranSatir(li){const sh=li&&snBul(li.dataset.sahne),kutu=li&&li.querySelector('.plan-oran'),bek=sh&&planOranBek(sh);if(!kutu)return;
    const kotu=bek?[...li.querySelectorAll('.plan-govde img')].filter(im=>im.naturalWidth&&!bek.l.some(o=>Math.abs(im.naturalWidth/im.naturalHeight-o)<.02)):[];
    kutu.textContent=kotu.length?kotu.length+' görsel '+bek.ad+' değil ('+kotu.map(im=>planOranAd(im.naturalWidth,im.naturalHeight)).join(', ')+'); paylaşırken kırpılır':'';kutu.hidden=!kotu.length}
  document.addEventListener('load',e=>{const im=e.target;if(im&&im.tagName==='IMG'&&im.closest&&im.closest('.plan-govde'))planOranSatir(im.closest('.plan-satir'))},true);
  function planAcikYaz(){try{localStorage.setItem('kd-plan-acik-'+D.id,JSON.stringify([...planAcik]))}catch(e){}}
  // tarih: üreteç slot etiketinden ISO tarih çıkarır (bolumler[].tarihler); geçen soluk, bugün ve yarın vurgulu, yaklaşan onaysız uyarır
  function planZaman(sh,st,tarih){if(!tarih)return {cls:'',hap:''};const t=new Date(tarih);if(isNaN(t))return {cls:'',hap:''};
    const simdi=new Date(),gun=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),fark=Math.round((gun(t)-gun(simdi))/864e5);
    const bitti=['hazir','yayinda','planlandi'].includes(sh.durum)||st.onay;
    if(t<simdi)return {cls:' plan-gecti',hap:sh.durum==='yayinda'?'':'<span class="plan-zaman">geçti</span>'};
    const yakin=t-simdi<48*36e5&&!bitti?'<span class="plan-zaman uyar" title="Yaklaşıyor ama metin onaylanmadı">onay yok</span>':'';
    return {cls:fark<=1?' plan-yakin':'',hap:(fark===0?'<span class="plan-zaman bugun">Bugün</span>':fark===1?'<span class="plan-zaman bugun">Yarın</span>':'')+yakin}}
  function planSatirHtml(sh,slot,tarih){const st=snSt(sh.id),id='SN-'+sh.id,sid=esc(sh.id),g=st.gorseller||[],kr=sh.kareler||[],acik=planAcik.has(sh.id)||(snIki()&&sh.id===snSecili);
    const resim=x=>x&&x.url&&turu(x)==='resim';const ilk=kr.find(resim)||g.find(resim);
    const kucuk=ilk?`<span class="plan-kucuk" title="Görsel var"><img src="${esc(ilk.url)}" alt="" loading="lazy"></span>`:'';
    const ml=planMetinler(sh),metinli=ml.length>0,aktifK=(ml.find(([a])=>a===planKanal.get(sh.id))||ml[0]||[])[0];
    const alanlar=Object.entries(sh.alanlar||{}).filter(([k])=>!(metinli&&/^etiketler$/i.test(k))&&!(PLAN_METIN.test(k)&&k!==aktifK)).map(([k,v])=>k===aktifK?planMetinHtml(sh,sid,k,v,st):(/^etiketler$/i.test(k)?planEtiketHtml(sh,k,v):`<div class="sn-alan"><span class="sn-ad">${esc(k)}</span><div>${mdSatir(String(v))}</div></div>`)).join('');
    const durum=planDurumHtml(sh,st),metinVar=Object.keys(sh.alanlar||{}).some(k=>/^metin$/i.test(k));
    const zm=planZaman(sh,st,tarih);
    return `<li class="sn-sahne plan-satir${acik?' acik':''}${zm.cls}" data-sahne="${sid}" id="sahne-${sid}">
      <div class="plan-bas"><span class="sn-tut" data-sn-tut="${sid}" title="Sürükleyip sırala" aria-hidden="true">≡</span>
        <div class="plan-ozet">${slot?`<span class="plan-slot">${esc(slot)}${zm.hap}</span>`:''}<b class="sn-baslik">${esc(sh.ad||sh.id)}</b>${sh.etiket?` <span class="plan-etiket">${esc(sh.etiket)}</span>`:''}${durum}${sh.ozet?`<span class="plan-kisa">${mdSatir(String(sh.ozet))}</span>`:''}</div>
        <span class="plan-isaret">${st.not?'<span class="plan-notlu" title="Notun var">'+ik('kalem')+'</span>':''}${kucuk}</span>
        <button type="button" class="plan-ok" data-plan-ac="${sid}" aria-expanded="${acik}" aria-controls="plan-g-${sid}" aria-label="${sid} ayrıntı">${ik('sag')}</button>${snSiraHtml(sid,sh.durum==='yayinda'?'':`<button type="button" role="menuitem" data-plan-yayinladim="${sid}" aria-pressed="${st.yayinladim?'true':'false'}">${ik('tamam')}<span>Yayınladım</span></button>`)}</div>
      <div class="plan-govde" id="plan-g-${sid}"${acik?'':' hidden'}>${alanlar}
        ${sh.zamanlama?`<p class="small">Zamanlandı: <a href="${esc(sh.zamanlama)}" target="_blank" rel="noopener">önizlemeyi aç</a></p>`:''}
        ${sh.yanit?`<p class="plan-yanit"><b>Son notuna yanıt:</b> ${mdSatir(String(sh.yanit))}</p>`:''}
        <div class="sn-kareler">${kr.length?`<div class="sn-kare"><span class="sn-kare-ad">Tasarım</span><span class="gorseller">${ekSerit({id,ekler:kr})}</span></div>`:''}${g.length?`<div class="sn-kare"><span class="sn-kare-ad">Senin görsellerin</span><span class="gorseller">${g.map((x,i)=>`<span class="gorsel-sar">${gorselKutu(id,x,i)}<button type="button" class="gorsel-sil" data-gorsel-sil="${id}" data-i="${i}" title="Kaldır" aria-label="Kaldır">✕</button></span>`).join('')}</span></div>`:''}</div>
        <p class="plan-oran" hidden></p>
        ${snCubukHtml(sid,st,'Görsel',sh.durum==='yayinda'?'':planOnayBtn(sid,st))}
      </div></li>`}
  let planGorunum=(()=>{try{return localStorage.getItem('kd-plan-gorunum-'+D.id)||'liste'}catch(e){return 'liste'}})();
  const planHikaye=sh=>/hikâye|hikaye|story/i.test(sh.etiket||'');
  // Instagram profil ızgarası: akışa giren paylaşımlar, en yeni sol üstte; ilk görsel ya da başlık
  function planIzgaraHtml(sira){const s=D.senaryo,l=[];(s.bolumler||[]).forEach((b,bi)=>(sira[bi]||[]).forEach((id,i)=>{const sh=snBul(id);if(sh&&!planHikaye(sh))l.push({sh,slot:(b.slotlar||[])[i]})}));
    const resim=x=>x&&x.url&&turu(x)==='resim';
    return '<div class="plan-izgara">'+l.reverse().map(({sh,slot})=>{const st=snSt(sh.id),ilk=(sh.kareler||[]).find(resim)||(st.gorseller||[]).find(resim);
      return '<button type="button" class="plan-hucre" data-plan-git="'+esc(sh.id)+'" title="'+esc((sh.ad||sh.id)+(slot?' · '+slot:''))+'">'+(ilk?'<img src="'+esc(ilk.url)+'" alt="" loading="lazy">':'<span class="plan-hucre-yazi"><b>'+esc(sh.ad||sh.id)+'</b>'+(slot?'<small>'+esc(slot)+'</small>':'')+'</span>')+'</button>'}).join('')+'</div><p class="small">En yeni paylaşım sol üstte; hikâyeler ızgarada görünmez. Bir kareye dokunursan listede açılır.</p>'}
  const planBekleyen=ids=>(ids||[]).map(snBul).filter(sh=>sh&&(!sh.durum||sh.durum==='onay')&&!snSt(sh.id).onay&&Object.keys(sh.alanlar||{}).some(k=>/^metin$/i.test(k)));
  function planHaftaBtn(ids){const n=planBekleyen(ids).length;return n>1?'<button type="button" class="hz kucuk plan-hafta-onay" data-plan-hafta-onay="'+esc((ids||[]).join(','))+'" title="Bu bölümde onay bekleyen bütün metinleri onaylar">Hepsini onayla ('+n+')</button>':''}
  function planFikirHtml(b,bi){const isl=islendiHarita(),f=Object.entries(state).filter(([k,v])=>k.startsWith('UG-')&&v&&v.fikir===String(b.ad||bi)&&!isl[k]);
    return (f.length?'<ul class="plan-fikirler">'+f.map(([k,v])=>'<li>'+esc(String(v.title||'').replace(/^Fikir:\s*/,''))+' <span class="small">ajan bekliyor</span></li>').join('')+'</ul>':'')+
      '<form class="plan-fikir" data-plan-fikir="'+esc(String(b.ad||bi))+'"><input type="text" maxlength="200" placeholder="Fikir ekle" aria-label="'+esc(String(b.ad||''))+' için fikir"><button type="submit" class="hz kucuk">Ekle</button></form>'}
  document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('[data-plan-fikir]');if(!f)return;e.preventDefault();const i=f.querySelector('input'),t=i.value.trim();if(!t){i.focus();return}
    const id='UG-'+Date.now().toString(36);state[id]={title:'Fikir: '+t,body:'',from:'kullanici',fikir:f.dataset.planFikir,createdAt:new Date().toISOString()};i.value='';persist(id);i.blur();senaryoCiz();setStatus('fikir eklendi; Gönder ile bildir','ok')});
  // künye: kısaysa tek satır, uzunsa tablo
  const snBilgiHtml=l=>!l.length?'':(l.every(([,v])=>String(v).length<=40)&&l.length<=5?`<p class="sn-kunye">${l.map(([k,v])=>`<span>${esc(k)} <b>${mdSatir(String(v))}</b></span>`).join('')}</p>`:`<div class="tablo-sar"><table class="sn-bilgi"><tbody>${l.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${mdSatir(String(v))}</td></tr>`).join('')}</tbody></table></div>`);
  function planHtml(){const s=D.senaryo,{sira,oneri}=snSira(),bilgi=Object.entries(s.bilgi||{}),tum=sira.flat().map(snBul).filter(Boolean);
    const gorBtn=(k,ad)=>'<button type="button" class="hz kucuk" data-plan-gorunum="'+k+'" aria-pressed="'+(planGorunum===k?'true':'false')+'">'+ad+'</button>';
    const ust='<div class="plan-gorunum">'+gorBtn('liste','Liste')+gorBtn('izgara','Izgara')+'</div>';
    const acik={};tum.forEach(sh=>(sh.bagli||[]).forEach(x=>{const it=D.items.find(y=>y.id===x);if(it&&!it.resolved&&!isDone(it))(acik[x]=acik[x]||[]).push(sh.id)}));
    return `${s.ana_fikir?`<div class="body plan-giris">${md(s.ana_fikir)}</div>`:''}
      ${snBilgiHtml(bilgi)}
      ${oneri?`<div class="sn-oneri">Önerdiğin sıra ajana gidiyor; ajan uygulayınca kalıcı olur. <button type="button" class="hz kucuk" data-sn-sira-geri>Ajanın sırasına dön</button></div>`:''}
      ${ust}${planGorunum==='izgara'?planIzgaraHtml(sira):snBolumlerHtml(sira,(b,bi)=>`<h4 class="plan-bolum-bas">${esc(b.ad||'')}${b.zaman?` <small>${esc(b.zaman)}</small>`:''}${planHaftaBtn(sira[bi])}</h4>`,planSatirHtml,planFikirHtml)}
      ${window.Object.keys(acik).length?`<section><h4>Açık sorular</h4><div class="tablo-sar"><table><thead><tr><th>Madde</th><th>Soru</th><th>Satır</th></tr></thead><tbody>${window.Object.entries(acik).map(([x,l])=>`<tr><td><a href="#${esc(x)}" class="madde-ref" data-madde-git="${esc(x)}">${esc(x)}</a></td><td>${esc(baslik(D.items.find(y=>y.id===x).title))}</td><td>${esc(l.join(', '))}</td></tr>`).join('')}</tbody></table></div></section>`:''}`}
  function planNotTemizle(){if(!planKip())return;const isl=islendiHarita(),ak=document.activeElement;let oldu=false;
    ((D.senaryo||{}).bolumler||[]).forEach(b=>(b.sahneler||[]).forEach(sh=>{const id='SN-'+sh.id,s=state[id];
      if(!s||!String(s.not||'').trim()||!isl[id]||s.ozet!==isl[id])return;
      if(timers.has(id)||yazKuyruk.has(id)){const q=yazKuyruk.get(id);(q||Promise.resolve()).then(()=>setTimeout(planNotTemizle,q?50:800));return}   // kayıt sürüyor: bitince yeniden bak
      if(ak&&ak.dataset&&ak.dataset.sahneNot===sh.id)return;
      state[id]=Object.assign({},s,{not:'',temizlendi:isl[id]});temizlenen.add(id);persist(id);oldu=true}));
    if(oldu){senaryoCiz();setStatus('işlenen notların temizlendi; yenisini yazabilirsin','ok')}}
  document.addEventListener('click',e=>{const gb=e.target.closest&&e.target.closest('[data-plan-gorunum]');if(gb){e.preventDefault();planGorunum=gb.dataset.planGorunum;try{localStorage.setItem('kd-plan-gorunum-'+D.id,planGorunum)}catch(_){}senaryoCiz();return}
    const hc=e.target.closest&&e.target.closest('[data-plan-git]');if(hc){e.preventDefault();const sid=hc.dataset.planGit;izgaradan=mobilMi();planGorunum='liste';if(!izgaradan)try{localStorage.setItem('kd-plan-gorunum-'+D.id,'liste')}catch(_){}planAcik.add(sid);planAcikYaz();if(snIki()){snGit(sid);return}senaryoCiz();const li=document.getElementById('sahne-'+sid);if(li)li.scrollIntoView({block:'center'});return}});
  document.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('[data-plan-kopyala]');if(k){e.preventDefault();const sh=snBul(k.dataset.planKopyala);if(sh)metinKopyala(planPaylasimMetni(sh,k.dataset.alan||undefined),k);return}
    const kb=e.target.closest&&e.target.closest('[data-plan-kanal]');if(kb){e.preventDefault();planKanal.set(kb.dataset.planKanal,kb.dataset.alan);senaryoCiz();return}
    const ho=e.target.closest&&e.target.closest('[data-plan-hafta-onay]');if(ho){e.preventDefault();const l=planBekleyen(ho.dataset.planHaftaOnay.split(',')),zm=new Date().toISOString();
      l.forEach(sh=>{const id='SN-'+sh.id;state[id]=Object.assign({},state[id]||{},{onay:zm});persist(id)});senaryoCiz();setStatus(l.length+' metin onaylandı; Gönder ile bildir','ok');return}
    const yy=e.target.closest&&e.target.closest('[data-plan-yayinladim]');if(yy){e.preventDefault();const id='SN-'+yy.dataset.planYayinladim,s0=state[id]||{};
      state[id]=Object.assign({},s0,{yayinladim:s0.yayinladim?false:new Date().toISOString()});persist(id);senaryoCiz();setStatus(s0.yayinladim?'geri alındı':'yayınladın diye işaretlendi; Gönder ile bildir','ok');return}
    const o=e.target.closest&&e.target.closest('[data-plan-onay]');if(!o)return;e.preventDefault();const id='SN-'+o.dataset.planOnay,s0=state[id]||{};
    state[id]=Object.assign({},s0,{onay:s0.onay?false:new Date().toISOString()});persist(id);senaryoCiz();setStatus(s0.onay?'onay geri alındı; Gönder ile bildir':'metin onaylandı; Gönder ile bildir','ok')});
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-plan-ac]');if(!t)return;e.preventDefault();const sid=t.dataset.planAc,li=t.closest('.plan-satir'),gv=li&&li.querySelector('.plan-govde');if(!gv)return;
    const ac=gv.hidden;gv.hidden=!ac;li.classList.toggle('acik',ac);t.setAttribute('aria-expanded',String(ac));if(ac)planAcik.add(sid);else planAcik.delete(sid);planAcikYaz()});
  function senaryoHtml(){if(planKip())return planHtml();const s=D.senaryo,{sira,oneri}=snSira(),f=s.dosya||{},tum=sira.flat().map(snBul).filter(Boolean);
    const bilgi=Object.entries(s.bilgi||{});const kar=s.karakterler||[];
    const kimde=a=>tum.filter(sh=>snKimler(sh).includes(a)).map(sh=>sh.id);
    const acik={};tum.forEach(sh=>(sh.bagli||[]).forEach(x=>{const it=D.items.find(y=>y.id===x);if(it&&!it.resolved&&!isDone(it))(acik[x]=acik[x]||[]).push(sh.id)}));
    return `<div class="sn-arac"><button type="button" class="btn ghost" data-sn-oku>Oku</button>${ (s.surumler||[]).length>1?`<button type="button" class="btn ghost" data-sn-karsi aria-expanded="${snKarsiAcik}">Karşılaştır</button>`:''}<details class="daha sn-indir"><summary aria-label="İndir" title="İndir">${ik('disa')}</summary><div class="daha-menu">${ [f.md?`<a href="${esc(f.md)}" download>Metin (md)</a>`:'',f.fountain?`<a href="${esc(f.fountain)}" download title="Highland, Fade In, Final Draft açar">Fountain</a>`:'',f.yazdir?`<a href="${esc(f.yazdir)}" target="_blank" rel="noopener" title="Açılan sayfada Ctrl+P ile PDF olarak kaydet">Yazdırılabilir (PDF)</a>`:''].filter(Boolean).join('')}</div></details></div>
      <div class="sn-karsi" ${snKarsiAcik?'':'hidden'}></div>
      <h3 class="sn-ad-baslik">${esc(s.ad||'Senaryo')} <small>sürüm ${esc(s.surum||'')}${s.tarih?' · '+esc(s.tarih):''}</small></h3>
      ${snZamanHtml(sira)}
      ${oneri?`<div class="sn-oneri">Önerdiğin sahne sırası ajana gidiyor; ajan uygulayınca kalıcı olur. <button type="button" class="hz kucuk" data-sn-sira-geri>Ajanın sırasına dön</button></div>`:''}
      ${snBilgiHtml(bilgi)}
      ${s.logline?`<div class="body"><h5>Logline</h5><p>${mdSatir(s.logline)}</p></div>`:''}${s.ana_fikir?`<div class="body"><h5>Ana fikir</h5>${md(s.ana_fikir)}</div>`:''}
      ${snBolumlerHtml(sira,b=>`<h4>${esc(b.ad||'')}${b.zaman?` <small>${esc(b.zaman)}</small>`:''}</h4>`,snSahneHtml)}
      ${kar.length?`<section class="sn-karakterler"><h4>Karakterler</h4><div class="sn-kartlar">${kar.map(k=>`<div class="sn-karakter"><b>${esc(k.ad||'')}</b>${k.rol?` <small>${esc(k.rol)}</small>`:''}${ [['gorunus','Görünüş'],['motivasyon','Motivasyon'],['ses','Ses'],['not','Not']].filter(([x])=>k[x]).map(([x,a])=>`<p><span class="sn-ad">${a}</span> ${mdSatir(String(k[x]))}</p>`).join('')}<p class="small">Sahneler: ${kimde(k.ad).join(', ')||'henüz yok'}</p></div>`).join('')}</div></section>`:''}
      ${window.Object.keys(acik).length?`<section><h4>Açık sorular</h4><div class="tablo-sar"><table><thead><tr><th>Madde</th><th>Soru</th><th>Sahne</th></tr></thead><tbody>${window.Object.entries(acik).map(([x,l])=>`<tr><td><a href="#${esc(x)}" class="madde-ref" data-madde-git="${esc(x)}">${esc(x)}</a></td><td>${esc(baslik(D.items.find(y=>y.id===x).title))}</td><td>${esc(l.join(', '))}</td></tr>`).join('')}</tbody></table></div></section>`:''}`}
  // 76: masaüstünde sahne ya da paylaşım listesi solda, seçileni sağda (kararlardaki iki sütunla aynı ayar)
  let snSecili=(()=>{try{return localStorage.getItem('kd-sn-secili-'+D.id)||''}catch(e){return ''}})();
  // telefonda aynı düzen: liste satır, seçilen sahne tam ekran açılır (snTam)
  let snTam=false;const snIki=()=>!yazdirTam&&(mobilMi()?D.kisaEsik===undefined:ayar.ikiSutun!==false&&matchMedia('(min-width:1100px)').matches)&&!(planKip()&&planGorunum==='izgara')&&snKaynakSira().flat().length>=2;
  function snSec(sid){snSecili=sid;try{localStorage.setItem('kd-sn-secili-'+D.id,sid)}catch(e){}}
  function snIlk(sira){const l=sira.flat().map(snBul).filter(Boolean);return ((planKip()&&l.find(sh=>!['yayinda','planlandi'].includes(sh.durum)&&!snSt(sh.id).yayinladim))||l[0]||{}).id||''}
  function snSatirHtml(sh,slot,tarih){const st=snSt(sh.id),sid=esc(sh.id),sec=sh.id===snSecili,resim=x=>x&&x.url&&turu(x)==='resim',ilk=(sh.kareler||[]).find(resim)||(st.gorseller||[]).find(resim),plan=planKip(),zm=plan?planZaman(sh,st,tarih):{cls:'',hap:''},sure=plan?0:snSure(sh);
    const alt=plan?[sh.etiket,sh.ozet].filter(Boolean).join(' · '):[sure?sure+' sn':'',snKimler(sh).join(', ')].filter(Boolean).join(' · ');
    return `<li class="sn-sahne sn-satir${sec?' secili':''}${zm.cls}" data-sahne="${sid}"><button type="button" class="sn-sec" data-sn-sec="${sid}"${sec?' aria-current="true"':''}><span class="satir-govde">${slot?`<span class="plan-slot">${esc(slot)}${zm.hap}</span>`:''}<span class="kisa-baslik">${plan?esc(sh.ad||sh.id):sid+' · '+esc(sh.ad||'')}</span>${alt?`<span class="satir-alt">${esc(alt)}</span>`:''}${plan?planDurumHtml(sh,st):''}</span><span class="satir-uc">${st.not?'<span class="plan-notlu" title="Notun var">'+ik('kalem')+'</span>':''}${ilk?`<span class="plan-kucuk"><img src="${esc(ilk.url)}" alt="" loading="lazy"></span>`:''}</span></button><span class="sn-tut" data-sn-tut="${sid}" title="Sürükleyip sırala" aria-hidden="true">≡</span></li>`}
  // bölümler: tek sütunda tam kartlar, iki sütunda satırlar ve seçilenin kartı
  function snBolumlerHtml(sira,bas,kart,ek){const s=D.senaryo,iki=snIki();if(iki&&!sira.flat().includes(snSecili))snSecili=snIlk(sira);let secili='';
    const h=(s.bolumler||[]).map((b,bi)=>`<section class="sn-bolum">${bas(b,bi)}<ol class="sn-liste${planKip()?' plan-liste':''}" data-bolum="${bi}">${(sira[bi]||[]).map(snBul).filter(Boolean).map((sh,i)=>{const sl=(b.slotlar||[])[i],tr=(b.tarihler||[])[i];if(!iki)return kart(sh,sl,tr);if(sh.id===snSecili)secili=kart(sh,sl,tr);return snSatirHtml(sh,sl,tr)}).join('')}</ol>${ek?ek(b,bi):''}</section>`).join('');
    const tum=sira.flat(),n=tum.indexOf(snSecili);
    return iki?`<div class="sn-iki"><div class="sn-sol">${h}</div><ul class="sn-pano"><li class="akis-ust sn-ust"><button type="button" class="ikon-btn" data-sn-kapat aria-label="Listeye dön">${ik('hayir')}</button><span class="akis-ray"></span><button type="button" class="ikon-btn" data-sn-gec="${esc(tum[n-1]||'')}" aria-label="Önceki" ${n>0?'':'disabled'}>${ik('sol')}</button><span class="sayac">${n+1} / ${tum.length}</span><button type="button" class="ikon-btn" data-sn-gec="${esc(tum[n+1]||'')}" aria-label="Sonraki" ${n<tum.length-1?'':'disabled'}>${ik('sag')}</button></li>${secili}</ul></div>`:h}
  let izgaradan=false;
  function snTamKur(v){snTam=v&&mobilMi();document.body.classList.toggle('sn-tam',snTam);if(!snTam&&izgaradan){izgaradan=false;planGorunum='izgara';senaryoCiz();const h=document.querySelector('[data-plan-git="'+window.CSS.escape(snSecili)+'"]');if(h)h.focus();return}if(!snTam){const y=document.querySelector('[data-sn-sec="'+window.CSS.escape(snSecili)+'"]');if(y)y.focus({preventScroll:true})}}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sn-kapat],[data-sn-gec]');if(!b)return;const ak=document.activeElement;if(ak&&ak!==b&&ak.blur)ak.blur();if(b.dataset.snGec){snSec(b.dataset.snGec);senaryoCiz(true)}else snTamKur(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&snTam&&!yaprak&&$('tuval').hidden){e.stopPropagation();snTamKur(false)}},true);
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sn-sec]');if(!b)return;e.preventDefault();const ak=document.activeElement;if(ak&&ak!==b&&ak.blur)ak.blur();snSec(b.dataset.snSec);senaryoCiz(true);if(mobilMi()){snTamKur(true);return}const y=document.querySelector('[data-sn-sec="'+window.CSS.escape(snSecili)+'"]');if(y)y.focus({preventScroll:true})});
  {let bek=0;addEventListener('resize',()=>{clearTimeout(bek);bek=setTimeout(()=>{const p=document.querySelector('[data-sn]');if(p&&D.senaryo&&!!p.querySelector('.sn-iki')!==snIki())senaryoCiz()},180)})}
  // kaydedilmemiş üretim günlüğü satırı, başka sahneye geçince kaybolmaz
  const snUrTaslak=new Map();document.addEventListener('input',e=>{const x=e.target;if(!x.dataset||!x.dataset.ur)return;const li=x.closest('[data-sahne]');if(li)snUrTaslak.set(li.dataset.sahne+'|'+x.dataset.ur,x.value)});
  const snUrTemizle=sid=>[...snUrTaslak.keys()].filter(k=>k.startsWith(sid+'|')).forEach(k=>snUrTaslak.delete(k));
  function senaryoCiz(bas){const p=document.querySelector('[data-sn]');if(!p||!D.senaryo)return;const ak=document.activeElement;
    if(!yazdirTam&&ak&&p.contains(ak)&&/^(TEXTAREA|INPUT|SELECT)$/.test(ak.tagName)){snBekle=true;return}const od=ak&&p.contains(ak)&&ak.dataset.snSec;
    if(snDrag)return;snBekle=false;const ep=p.querySelector('.sn-pano'),es=ep&&ep.querySelector('[data-sahne]'),ey=es?[es.dataset.sahne,ep.scrollTop]:null;const k=p.querySelector('.sn-karsi');const kh=k&&!k.hidden?k.innerHTML:'';p.innerHTML=senaryoHtml();if(kh){const k2=p.querySelector('.sn-karsi');k2.innerHTML=kh;k2.hidden=false}
    if(od){const y=p.querySelector('[data-sn-sec="'+window.CSS.escape(od)+'"]');if(y)y.focus({preventScroll:true})}
    const yp=p.querySelector('.sn-pano');if(yp&&ey&&!bas&&ey[0]===snSecili)yp.scrollTop=ey[1];
    snUrTaslak.forEach((v,k)=>{const [sid,ad]=k.split('|'),g=p.querySelector('[data-sahne="'+window.CSS.escape(sid)+'"] [data-ur="'+ad+'"]');if(g&&v)g.value=v})}
  document.addEventListener('focusout',e=>{if(!snBekle)return;setTimeout(()=>{const p=document.querySelector('[data-sn]'),ak=document.activeElement;if(p&&!(ak&&p.contains(ak)&&/^(TEXTAREA|INPUT|SELECT)$/.test(ak.tagName)))senaryoCiz()},60)});
  document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.snUr){if(d.open)snUretimAcik.add(d.dataset.snUr);else snUretimAcik.delete(d.dataset.snUr)}},true);
  function snGit(sid){setSekme('s-senaryo');if(snIki()){snSec(sid);senaryoCiz(true);if(mobilMi()){snTamKur(true);return}const y=document.querySelector('[data-sn-sec="'+window.CSS.escape(sid)+'"]');if(y){korumaSonu=Date.now()+1200;y.scrollIntoView({block:'nearest',behavior:yumusak()});y.focus({preventScroll:true})}return}requestAnimationFrame(()=>{const el=document.getElementById('sahne-'+sid);if(el){korumaSonu=Date.now()+1500;el.scrollIntoView({block:'start',behavior:yumusak()});el.classList.add('kfocus');setTimeout(()=>el.classList.remove('kfocus'),1600)}})}
  // sıra: sürükle bırak (fare ve dokunma) ya da ↑ ↓; öneri ajana gider (defter/_senaryo_sira)
  let snDrag=null;const snSiraOku=()=>[...document.querySelectorAll('[data-sn] .sn-liste')].map(ol=>[...ol.children].map(li=>li.dataset.sahne));
  function snSiraKaydet(yeni){state._senaryo_sira={bolumler:yeni};persist('_senaryo_sira');senaryoCiz();setStatus(JSON.stringify(yeni)===JSON.stringify(snKaynakSira())?'ajanın sırasına dönüldü':'yeni sıra kaydedildi; Gönder ile bildir','ok')}
  document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('[data-sn-tut]');if(!h)return;const li=h.closest('.sn-sahne');snDrag={li,ilk:snSiraOku()};li.classList.add('dragging');try{h.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
  document.addEventListener('pointermove',e=>{if(!snDrag)return;if(e.clientY<90)window.scrollBy(0,-14);else if(e.clientY>innerHeight-90)window.scrollBy(0,14);
    const el=document.elementFromPoint(e.clientX,e.clientY),ust=el&&el.closest('.sn-liste .sn-sahne'),ol=el&&el.closest('.sn-liste');
    if(ust&&ust!==snDrag.li&&!snDrag.li.contains(ust)){const r=ust.getBoundingClientRect();ust.parentNode.insertBefore(snDrag.li,e.clientY<r.top+r.height/2?ust:ust.nextSibling)}else if(ol&&!ust&&!ol.contains(snDrag.li))ol.appendChild(snDrag.li)});
  const snBirak=()=>{if(!snDrag)return;snDrag.li.classList.remove('dragging');const yeni=snSiraOku(),ilk=snDrag.ilk;snDrag=null;if(JSON.stringify(yeni)!==JSON.stringify(ilk))snSiraKaydet(yeni)};
  document.addEventListener('pointerup',snBirak);document.addEventListener('pointercancel',snBirak);
  // kare yükleme: başlangıç, bitiş ya da storyboard karesi (görsel; varlık deposuna gider, iğne ve çizim tam ekranda)
  const snDosya=document.createElement('input');snDosya.type='file';snDosya.accept='image/*';snDosya.hidden=true;document.body.appendChild(snDosya);let snKareHedef=null;
  snDosya.addEventListener('change',async()=>{const h=snKareHedef;snKareHedef=null;const fl=[...snDosya.files];snDosya.value='';if(!h||!fl.length)return;const id='SN-'+h.sid;
    const once=((state[id]||{}).gorseller||[]).length;await gorselEkle(id,h.rol?fl.slice(0,1):fl);const l=((state[id]||{}).gorseller||[]).slice();
    if(h.rol&&l.length>once){const y=Object.assign({},l[l.length-1],{rol:h.rol,ad:h.rol==='bas'?'Başlangıç karesi':'Bitiş karesi'});state[id]=Object.assign({},state[id],{gorseller:l.slice(0,-1).filter(x=>x.rol!==h.rol).concat([y])});await persist(id)}
    senaryoCiz()});
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kare-yukle],[data-sahne-kim],[data-sn-tasi],[data-sn-sira-geri],[data-ur-ekle],[data-sn-git],[data-sn-oku],[data-sn-karsi]');if(!t)return;e.preventDefault();
    if(t.dataset.kareYukle!==undefined){snKareHedef={sid:t.dataset.kareYukle,rol:t.dataset.rol||''};snDosya.multiple=!snKareHedef.rol;snDosya.click();return}
    if(t.dataset.sahneKim){const sid=t.dataset.sahneKim,a=t.dataset.kim,sh=snBul(sid);if(!sh)return;const l=snKimler(sh).slice(),i=l.indexOf(a);if(i>=0)l.splice(i,1);else l.push(a);state['SN-'+sid]=Object.assign({},state['SN-'+sid],{kimler:l});persist('SN-'+sid);senaryoCiz();return}
    if(t.dataset.snTasi){const sid=t.dataset.snTasi,yon=+t.dataset.yon,o=snSira().sira.map(b=>b.slice());let bi=o.findIndex(b=>b.includes(sid)),i=o[bi].indexOf(sid);o[bi].splice(i,1);
      if(yon<0){if(i>0)o[bi].splice(i-1,0,sid);else if(bi>0)o[bi-1].push(sid);else o[bi].unshift(sid)}else{if(i<o[bi].length)o[bi].splice(i+1,0,sid);else if(bi<o.length-1)o[bi+1].unshift(sid);else o[bi].push(sid)}
      snSiraKaydet(o);requestAnimationFrame(()=>{const b=document.querySelector(`[data-sn-tasi="${window.CSS.escape(sid)}"][data-yon="${yon}"]`);if(b)b.focus({preventScroll:false})});return}
    if(t.dataset.snSiraGeri!==undefined){snSiraKaydet(snKaynakSira());return}
    if(t.dataset.urEkle){const sid=t.dataset.urEkle,k=t.closest('.sn-uretim-gir'),v=x=>(k.querySelector(`[data-ur="${x}"]`).value||'').trim();if(!v('arac')&&!v('prompt')){setStatus('araç ya da prompt yaz','uyari');return}
      const u={arac:v('arac'),prompt:v('prompt'),secim:v('secim'),at:new Date().toISOString()};if(v('deneme'))u.deneme=v('deneme');const id='SN-'+sid;state[id]=Object.assign({},state[id],{uretim:(snSt(sid).uretim||[]).concat([u])});snUretimAcik.add(sid);
      document.activeElement&&document.activeElement.blur();snUrTemizle(sid);persist(id);senaryoCiz();setStatus('üretim kaydı eklendi; ajan okuyunca senaryoya işlenir','ok');return}
    if(t.dataset.snGit){snGit(t.dataset.snGit);return}
    if(t.dataset.snOku!==undefined){snOkumaAc();return}
    if(t.dataset.snKarsi!==undefined){snKarsiAcik=!snKarsiAcik;const k=document.querySelector('[data-sn] .sn-karsi');t.setAttribute('aria-expanded',snKarsiAcik);if(!k)return;k.hidden=!snKarsiAcik;if(snKarsiAcik)snKarsiKur(k)}});
  // sürüm karşılaştırma: her sürümün sahneleri ekler/<id>/senaryo-<sürüm>.json'da; değişen kelimeler renkli
  function kelimeFark(a,b){const x=String(a||'').split(/(\s+)/).filter(Boolean),y=String(b||'').split(/(\s+)/).filter(Boolean),n=x.length,m=y.length;
    if(n*m>300000)return '<del>'+esc(a)+'</del> <ins>'+esc(b)+'</ins>';
    const L=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:window.Math.max(L[i+1][j],L[i][j+1]);
    let i=0,j=0,o='';while(i<n&&j<m){if(x[i]===y[j]){o+=esc(x[i]);i++;j++}else if(L[i+1][j]>=L[i][j+1])o+='<del>'+esc(x[i++])+'</del>';else o+='<ins>'+esc(y[j++])+'</ins>'}
    while(i<n)o+='<del>'+esc(x[i++])+'</del>';while(j<m)o+='<ins>'+esc(y[j++])+'</ins>';return o.replace(/<\/del><del>/g,'').replace(/<\/ins><ins>/g,'')}
  const snSurumUrl=v=>String(((D.senaryo||{}).dosya||{}).json||'').replace(/senaryo-[^/]*\.json$/,'')+'senaryo-'+String(v).replace(/[^\w.-]/g,'')+'.json';
  const snSurumOnbellek=new Map();
  async function snSurumAl(v){if(!snSurumOnbellek.has(v))snSurumOnbellek.set(v,fetch(snSurumUrl(v),{credentials:'same-origin'}).then(r=>r.ok?r.json():null).catch(()=>null));return snSurumOnbellek.get(v)}
  function snKarsiKur(k){const l=((D.senaryo||{}).surumler||[]).filter((v,i,a)=>a.indexOf(v)===i);if(l.length<2){k.innerHTML='<p class="small">Karşılaştırmak için en az iki sürüm gerekir.</p>';return}
    const sec=(ad,v)=>`<select data-sn-karsi-sec="${ad}" aria-label="${ad==='a'?'Eski':'Yeni'} sürüm">${l.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`;
    k.innerHTML=`<div class="sn-karsi-ust">${sec('a',l[l.length-2])} → ${sec('b',l[l.length-1])}<span class="small">Silinen <del>böyle</del>, eklenen <ins>böyle</ins>.</span></div><div class="sn-karsi-sonuc"><p class="small">Yükleniyor…</p></div>`;snKarsiCiz(k)}
  async function snKarsiCiz(k){const a=k.querySelector('[data-sn-karsi-sec="a"]').value,b=k.querySelector('[data-sn-karsi-sec="b"]').value,o=k.querySelector('.sn-karsi-sonuc');
    const [A,B]=await Promise.all([snSurumAl(a),snSurumAl(b)]);if(!A||!B){o.innerHTML=`<p class="small">${ !A?esc(a):esc(b)} sürümünün karşılaştırma dosyası yok (sürüm 55'ten önce üretilmiş).</p>`;return}
    const duz=V=>{const m=new Map();(V.bolumler||[]).forEach(bl=>(bl.sahneler||[]).forEach(sh=>{const f={Ad:sh.ad||''};if(sh.sure)f['Süre']=sh.sure+' sn';if((sh.kimler||[]).length)f.Kimler=sh.kimler.join(', ');window.Object.assign(f,sh.alanlar||{});m.set(sh.id,f)}));return m};
    const ma=duz(A),mb=duz(B),ids=[...new Set([...ma.keys(),...mb.keys()])];const ayni=[];
    const h=ids.map(id=>{const x=ma.get(id),y=mb.get(id);if(!x)return `<div class="sn-k-sahne"><b>${esc(id)}</b> <ins>yeni sahne: ${esc(y.Ad)}</ins></div>`;if(!y)return `<div class="sn-k-sahne"><b>${esc(id)}</b> <del>çıkarıldı: ${esc(x.Ad)}</del></div>`;
      const al=[...new Set([...window.Object.keys(x),...window.Object.keys(y)])].filter(k2=>String(x[k2]||'')!==String(y[k2]||''));if(!al.length){ayni.push(id);return ''}
      return `<div class="sn-k-sahne"><b>${esc(id)} · ${esc(y.Ad)}</b>${al.map(k2=>`<div class="sn-alan"><span class="sn-ad">${esc(k2)}</span><div>${kelimeFark(x[k2],y[k2])}</div></div>`).join('')}</div>`}).join('');
    o.innerHTML=(h||'<p class="small">Sahnelerde fark yok.</p>')+(ayni.length?`<p class="small">Değişmeyen: ${esc(ayni.join(', '))}</p>`:'')}
  document.addEventListener('change',e=>{const s2=e.target.closest&&e.target.closest('[data-sn-karsi-sec]');if(s2)snKarsiCiz(s2.closest('.sn-karsi'))});
  // okuma modu: tam ekran, büyük yazı, ← → sahne, isteğe bağlı sesli okuma
  let snOkuI=0;
  function snOkumaAc(){let o=document.getElementById('snOkuma');const s=D.senaryo,tum=snSira().sira.flat().map(snBul).filter(Boolean);
    if(!o){o=document.createElement('div');o.id='snOkuma';o.className='sn-okuma';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Okuma modu');o.tabIndex=-1;document.body.appendChild(o)}
    o.innerHTML=`<div class="sn-okuma-ust"><b>${esc(s.ad||'Senaryo')}</b><span class="sn-okuma-dug"><button type="button" class="btn ghost" data-oku-git="-1" aria-label="Önceki sahne">‹</button><button type="button" class="btn ghost" data-oku-git="1" aria-label="Sonraki sahne">›</button>${window.speechSynthesis?'<button type="button" class="btn ghost" data-oku-ses>Sesli oku</button>':''}<button type="button" class="btn" data-oku-kapat>Kapat</button></span></div>
      <div class="sn-okuma-ic">${s.logline?`<p class="sn-okuma-log">${mdSatir(s.logline)}</p>`:''}${tum.map((sh,i)=>`<section class="sn-oku-sahne" data-oku-i="${i}"><h3>${esc(sh.id)} · ${esc(sh.ad||'')}</h3>${window.Object.entries(sh.alanlar||{}).filter(([k])=>!/prompt|üretim|uretim/i.test(k)).map(([k,v])=>/^(görüntü|goruntu|anlatı|anlati|aksiyon)$/i.test(k)?`<p>${mdSatir(String(v))}</p>`:`<p><span class="sn-ad">${esc(k)}</span> ${mdSatir(String(v))}</p>`).join('')}</section>`).join('')}</div>`;
    o.hidden=false;document.documentElement.classList.add('tuval-acik');snOkuI=0;try{o.focus({preventScroll:true})}catch(_){}}
  function snOkumaKapat(){const o=document.getElementById('snOkuma');if(!o||o.hidden)return;if(window.speechSynthesis)window.speechSynthesis.cancel();o.hidden=true;document.documentElement.classList.remove('tuval-acik')}
  function snOkuGit(yon){const l=[...document.querySelectorAll('#snOkuma .sn-oku-sahne')];if(!l.length)return;snOkuI=window.Math.max(0,window.Math.min(l.length-1,snOkuI+yon));l.forEach((x,i)=>x.classList.toggle('aktif',i===snOkuI));l[snOkuI].scrollIntoView({block:'start',behavior:yumusak()})}
  function snSesli(b){const ss=window.speechSynthesis;if(ss.speaking){ss.cancel();b.textContent='Sesli oku';return}const l=[...document.querySelectorAll('#snOkuma .sn-oku-sahne')].slice(snOkuI);
    l.forEach((x,k)=>{const u=new SpeechSynthesisUtterance(x.textContent.replace(/\s+/g,' '));u.lang='tr-TR';u.onstart=()=>{snOkuI+=k?1:0;l.forEach(y=>y.classList.remove('aktif'));x.classList.add('aktif');x.scrollIntoView({block:'start',behavior:yumusak()})};if(k===l.length-1)u.onend=()=>{b.textContent='Sesli oku'};ss.speak(u)});b.textContent='Durdur'}
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#snOkuma [data-oku-git],#snOkuma [data-oku-kapat],#snOkuma [data-oku-ses]');if(!t)return;
    if(t.dataset.okuGit)snOkuGit(+t.dataset.okuGit);else if(t.dataset.okuKapat!==undefined)snOkumaKapat();else snSesli(t)});
  document.addEventListener('keydown',e=>{const o=document.getElementById('snOkuma');if(!o||o.hidden)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();snOkumaKapat();return}if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();snOkuGit(e.key==='ArrowRight'?1:-1)}},true);
  // ── sürüm 54: hazır not, çıktı kutusu, açıkla, kendin karar ver, ajan rozeti, Bugün, ortak defter
  const HAZIR0=[];   // 76: hazır not yalnız kullanıcı Ayarlar'da yazdıysa çıkar
  const hazirListe=()=>{const l=(state._hazir||{}).liste;return Array.isArray(l)&&l.length?l:HAZIR0};
  function hazirHtml(it){return !hazirListe().length?'':`<div class="hazir" role="group" aria-label="Hazır notlar">${hazirListe().map(x=>`<button type="button" data-hazir="${esc(it.id)}" data-metin="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}
  // 76: yazma çubuğunun tek düğmesi; boş kararda Öneriyle (önerisi yoksa Atla), cevap varken Tamam, raporda Okudum, görevde Yaptım
  function yollaDurum(it,s){if(s.done&&!isText(it)&&it.type!=='task')return ['Tamam',0];if(isText(it))return ['Okudum',0];if(it.type==='task')return ['Yaptım',0];const v=x=>Array.isArray(x)?x.length>0:!!x;
    const dolu=v(s.choice)||!!String(s.note||'').trim()||(s.gorseller||[]).length>0||alanIdleri(it.id).some(a=>v((state[a]||{}).choice));if(dolu||!odakKip||!((it.options||[]).length||alanlarOf(it).length))return ['Tamam',0];return oneriVar(it)?['Öneriyle',0]:['Atla',1]}
  const yollaHtml=(it,s)=>{const [ad,atla]=yollaDurum(it,s);return `<button type="button" class="btn not-tamam${atla?' atla':''}" data-not-tamam="${esc(it.id)}">${ad}</button>`};
  const yollaTazele=e=>{const k=e.target.closest&&e.target.closest('#open .card[data-id]'),b=k&&k.querySelector('.not-tamam'),it=b&&maddeBul(k.dataset.id);if(!it)return;const n=k.querySelector('textarea[data-note]'),[ad,atla]=yollaDurum(it,Object.assign({},state[it.id],n?{note:n.value}:{}));b.textContent=ad;b.classList.toggle('atla',!!atla)};
  for(const o of ['input','change'])document.addEventListener(o,yollaTazele);
  // masaüstünde hazır notlar yazmaya başlayınca açılır ve açık kalır: kapanıp altındaki düğmeyi kaydırmaz
  document.addEventListener('focusin',e=>{if(e.target.matches('.card textarea[data-note]'))e.target.closest('.not-sar').classList.add('yaziliyor')});
  // 76: telefonda klavyenin yerini sayfa öğrenemez (uygulama ve çerçeve haber vermez). Bu yüzden yazarken kutu ekranın üst yarısına gelir; klavye nerede açılırsa açılsın üstte kalır
  let yaziSaat=0,yaziKap=null,yaziBas=false;const dokunur=()=>mobilMi()&&matchMedia('(pointer:coarse)').matches,yaziAlani=e=>!!e&&!!e.matches&&e.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])');
  const kaydiranKap=e=>{for(let k=e.parentElement;k&&k!==document.body;k=k.parentElement)if(/auto|scroll/.test(getComputedStyle(k).overflowY)&&!k.matches('.opts'))return k;return null};
  function yaziYer(t){if(!t.isConnected)return;const kap=kaydiranKap(t),ust=kap?kap.getBoundingClientRect().top+(kap.matches('.sn-pano')?60:(kap.matches('.yaprak')?58:14)):(odakKip?64:(document.querySelector('.top').getBoundingClientRect().bottom+10)),q=t.getBoundingClientRect(),kb=t.closest('.soru-kutu,.sohbet-kutu,.acikla-kutu'),boy=(kb?kb.getBoundingClientRect().bottom:q.bottom)-q.top,hedef=Math.max(ust,innerHeight*.45-boy);   // düğmesiyle birlikte üst yarının dibine oturur; soru üstünde görünür kalır
    if(q.top>=ust-4&&q.top<=hedef+4)return;const el=kap||document.body;el.style.paddingBottom='75vh';yaziKap=el;(kap||document.scrollingElement).scrollTop+=t.getBoundingClientRect().top-hedef}
  document.addEventListener('focusin',e=>{const t=e.target;if(!dokunur()||!yaziAlani(t))return;clearTimeout(yaziSaat);const n=t.closest('.tuval-alt,.sn-cubuk,.notewrap .not-sar,#ekleOrtu,#paletOrtu');
    const ust=document.querySelector(n&&n.matches('.sn-cubuk')?'.sn-pano .sn-ust':(odakKip?'#akisUst':'.top'));document.body.style.setProperty('--yazi-ust',Math.max(0,ust?ust.getBoundingClientRect().bottom:0)+'px');
    document.body.dataset.yazi=!n?'satir':(n.matches('.tuval-alt')?'gorsel':(n.matches('.sn-cubuk')?'sahne':(n.matches('.not-sar')?'not':'yaprak')));if(!n)yaziYer(t)});
  // kutu yer değiştirince aynı dokunuşun tıklaması başka yere düşer (görsel ekranını kapatırdı); o tıklama yutulur
  document.addEventListener('pointerdown',e=>{yaziBas=dokunur()&&yaziAlani(e.target)},true);
  document.addEventListener('click',e=>{if(yaziBas&&e.detail&&!yaziAlani(e.target)){e.preventDefault();e.stopPropagation()}yaziBas=false},true);
  document.addEventListener('focusout',()=>{clearTimeout(yaziSaat);yaziSaat=setTimeout(()=>{if(yaziAlani(document.activeElement))return;delete document.body.dataset.yazi;if(yaziKap){yaziKap.style.paddingBottom='';yaziKap=null}},220)});
  // hazır nota ve Tamam'a basınca not kutusu odağını yitirmez (telefonda klavye inip düğme kaymasın)
  for(const o of ['pointerdown','mousedown'])document.addEventListener(o,e=>{if(e.target.closest&&e.target.closest('[data-not-tamam],[data-hazir]'))e.preventDefault()},true);
  document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('[data-hazir]');if(!h)return;e.preventDefault();const id=h.dataset.hazir,x=h.dataset.metin;
    const ta=document.getElementById('note-'+id);const eski=(ta?ta.value:((state[id]||{}).note||'')).trim();if(eski.split(/;\s*/).includes(x)){setStatus('bu not zaten var','');return}
    const v=eski?eski+'; '+x:x;if(ta){ta.value=v;ta.dispatchEvent(new Event('input',{bubbles:true}))}else{state[id]=Object.assign({},state[id],{note:v});sched(id)}setStatus('not eklendi: '+x,'ok')});
  function ciktiKutulari(){document.querySelectorAll('#open .card[data-id]').forEach(k=>{const id=k.dataset.id,c=(state[id]||{}).ciktilar||{};
    k.querySelectorAll('.komut-kutu').forEach((kk,n)=>{const s=kk.nextElementSibling;if(s&&s.classList.contains('cikti'))return;const v=(c[n]||{}).m||'';
      kk.insertAdjacentHTML('afterend',`<details class="cikti"${v?' open':''}><summary>Çıktıyı yapıştır</summary><textarea data-cikti="${esc(id)}" data-n="${n}" rows="3" spellcheck="false" aria-label="Komutun çıktısı" placeholder="Komutun ekrana yazdığını buraya yapıştır; ajan doğrudan okur, ekran görüntüsü gerekmez">${esc(v)}</textarea></details>`)})})}
  // f) Bunu açıkla: Claude sayfada cevaplar (görüntüleyenin hesabından); ajan oturumu uyanmaz
  let ornek=null,kisi=null,benimId=null,benSahip=true,sonSecim=null;const aciklama=new Map();
  document.addEventListener('selectionchange',()=>{const sl=document.getSelection&&document.getSelection();const x=sl&&String(sl).trim();if(!x)return;const n=sl.anchorNode&&(sl.anchorNode.nodeType===1?sl.anchorNode:sl.anchorNode.parentElement);const k=n&&n.closest&&n.closest('.card[data-id]');if(k)sonSecim={id:k.dataset.id,metin:x.slice(0,300)}});
  function aciklaHtml(it){const a=aciklama.get(it.id)||{};return `<div class="acikla-kutu"><div class="acikla-gir"><input type="text" data-acikla-soru="${esc(it.id)}" value="${esc(a.q||'')}" placeholder="Neyi anlamadın? Boş bırakırsan maddeyi sade anlatır" aria-label="Claude'a sorun"><button type="button" class="btn" data-acikla-sor="${esc(it.id)}">${a.yuk?'Durdur':'Sor'}</button><button type="button" class="hz kucuk" data-acikla-kapat="${esc(it.id)}" aria-label="Açıklamayı kapat">✕</button></div><div class="acikla-cevap" data-acikla-cevap="${esc(it.id)}" aria-live="polite">${a.a?md(a.a):(a.yuk?'<i>Düşünüyor…</i>':'')}</div>${a.hata?`<p class="small">${esc(a.hata)}</p>`:''}${a.a&&!a.yuk?`<div class="acikla-alt"><button type="button" class="hz kucuk" data-acikla-ajan="${esc(it.id)}" title="Soruyu maddenin altına bırakır; ajan bir sonraki turda cevaplar">Yetmedi, ajana sor</button><small>Claude maddeyi okuyup cevapladı; ajan uyanmadı.</small></div>`:''}</div>`}
  function aciklaIstem(it,q){const kes=(x,n)=>String(x||'').slice(0,n);
    return ['Bir karar defterinde okuyanın anlamadığı yeri açıklıyorsun. Kurallar: Türkçe; en fazla altı kısa cümle ya da kısa bir liste; sade, teknik terimi açarak; uzun tire kullanma; maddede ve genel bilgide olmayanı uydurma, emin değilsen "maddede yazmıyor, ajana sor" de. Karar verme; şıkları karşılaştırabilirsin.',
      'Defter: '+kes(D.title,200),'Madde '+it.id+': '+kes(it.title,300),it.why?'Neden soruluyor:\n'+kes(it.why,3000):'',it.body?'Metin:\n'+kes(it.body,9000):'',
      (it.options||[]).length?'Şıklar:\n'+it.options.map(o=>'- '+o.t+(o.d?': '+o.d:'')).join('\n'):'',(it.steps||[]).length?'Adımlar:\n'+it.steps.map(x=>'- '+(typeof x==='string'?x:[x.go,x.do,x.see].filter(Boolean).join(' / '))).join('\n'):'',
      it.rec?'Ajanın önerisi: '+kes(it.rec,1000):'','Soru: '+(q||'Bu maddeyi sade bir dille anlat: ne soruluyor, şıklar ne demek, seçimim neyi değiştirir?')].filter(Boolean).join('\n\n')}
  const aciklaHata={not_granted:'Claude izni verilmedi; izin verirsen yeniden dene.',rate_limited:'Çok sık soruldu; biraz bekleyip yeniden dene.',prompt_too_large:'Madde çok uzun; daha dar bir soru sor.',cancelled:'Durduruldu.'};
  async function aciklaSor(id){const it=maddeBul(id);if(!it||!ornek)return;const a=aciklama.get(id)||{};
    if(a.yuk){a.ctl&&a.ctl.abort();return}
    const inp=document.querySelector(`[data-acikla-soru="${window.CSS.escape(id)}"]`);a.q=inp?inp.value.trim():(a.q||'');a.a='';a.hata='';a.yuk=true;a.ctl=new AbortController();aciklama.set(id,a);renderSafe();
    try{const r=await ornek(aciklaIstem(it,a.q),{modelTier:'quick',signal:a.ctl.signal,onText:({text})=>{a.a=text;const el=document.querySelector(`[data-acikla-cevap="${window.CSS.escape(id)}"]`);if(el)el.innerHTML=md(text)}});a.a=r.text;if(r.truncated)a.hata='Cevap kısaldı; daha dar sor.'}
    catch(e){a.a=(e&&e.text)||'';a.hata=aciklaHata[e&&e.code]||'Şu an açıklanamadı; ajana sorabilirsin.';if(e&&e.code==='not_granted'){ornek=null}}
    a.yuk=false;a.ctl=null;render()}
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-acikla],[data-acikla-sor],[data-acikla-kapat],[data-acikla-ajan]');if(!t)return;e.preventDefault();e.stopPropagation();
    if(t.dataset.acikla){const id=t.dataset.acikla;const dt=t.closest('details');if(dt)dt.open=false;const q=sonSecim&&sonSecim.id===id?'"'+sonSecim.metin+'" ne demek?':'';
      kutuAc(t.closest('.card'),'.acikla-kutu');if(!aciklama.has(id))aciklama.set(id,{q});render();setTimeout(()=>{const i=document.querySelector(`[data-acikla-soru="${window.CSS.escape(id)}"]`);if(i){i.focus();i.select()}},30);return}
    if(t.dataset.aciklaSor){aciklaSor(t.dataset.aciklaSor);return}
    if(t.dataset.aciklaKapat){const a=aciklama.get(t.dataset.aciklaKapat);if(a&&a.ctl)a.ctl.abort();aciklama.delete(t.dataset.aciklaKapat);render();return}
    if(t.dataset.aciklaAjan){const id=t.dataset.aciklaAjan,a=aciklama.get(id)||{};const q=a.q||'Bu maddeyi daha sade anlatır mısın?';state[id]=Object.assign({},state[id]);state[id].sorular=(state[id].sorular||[]).concat([{q,at:new Date().toISOString()}]);persist(id);aciklama.delete(id);render();setStatus('soru ajana bırakıldı; Gönder deyince cevaplanır','ok')}},true);
  // g) Ajan kendisi karar versin: işaretlenen türü ajan sormaz (oku KENDIN satırında görür)
  const KENDIN=['Renk tonu ve küçük görsel ayar','Kullanıcının görmediği iç metin','Teknik ayrıntı ve araç seçimi','Dosya, klasör ve değişken adları','Sıralama ve küçük düzen'];
  function ayarEkCiz(){const l=((state._kendin||{}).turler)||[],ak=document.activeElement;   // yazılan alana dokunma: veritabanı güncellemesi yazıyı silmesin
    if(!$('kendinSec').contains(ak))$('kendinSec').innerHTML=KENDIN.map(x=>`<label class="anahtar"><input type="checkbox" data-kendin value="${esc(x)}" ${l.includes(x)?'checked':''}><span>${esc(x)}</span></label>`).join('');
    if(ak!==$('kendinGir'))$('kendinGir').value=l.filter(x=>!KENDIN.includes(x)).join(', ');const h=(state._hazir||{}).liste;if(ak!==$('hazirGir'))$('hazirGir').value=Array.isArray(h)&&h.length?h.join(', '):'';$('hazirGir').placeholder='Örnek: Sonra konuşalım, Görsel at'}
  $('ayarPanel').addEventListener('change',e=>{const x=e.target;
    if(x.dataset&&x.dataset.kendin!==undefined||x.id==='kendinGir'){const l=[...document.querySelectorAll('[data-kendin]:checked')].map(y=>y.value).concat($('kendinGir').value.split(',').map(y=>y.trim()).filter(Boolean));
      state._kendin={turler:[...new Set(l)]};persist('_kendin');setStatus(l.length?'ajan '+l.length+' türde kendisi karar verecek':'liste boş; ajan her türü sorar','ok');return}
    if(x.id==='hazirGir'){const l=x.value.split(',').map(y=>y.trim()).filter(Boolean).slice(0,8);state._hazir={liste:l};persist('_hazir');render();setStatus(l.length?'hazır notlar kaydedildi':'hazır not yok','ok')}});
  // h) ajan durum rozeti: ajan her okumada defter/_ajan yazar (oku basar)
  const onceYazi=t=>{const d=(Date.now()-new Date(t))/6e4;if(!(d>=0))return '';if(d<1)return 'az önce';if(d<60)return window.Math.round(d)+' dk önce';if(d<1440)return window.Math.round(d/60)+' sa önce';return window.Math.round(d/1440)+' gün önce'};
  function rozetCiz(){const r=$('ajanRozet');if(!r)return;const cr=canli&&canli.rozet&&typeof canli.rozet==='object'?canli.rozet:null;
    const a=cr&&(cr.at||canli.at)?{son:cr.at||canli.at,durum:cr.durum,bekleyen:cr.bekleyen}:state._ajan;if(!a||!a.son){r.hidden=true;return}
    const n=cr?haberListesi().length:D.items.filter(it=>{const s=state[it.id]||{};return !it.resolved&&(s.done||String(s.note||'').trim())&&String(s.updatedAt||s.doneAt||'')>String(a.son)}).length;
    const bk=Array.isArray(a.bekleyen)?a.bekleyen.filter(x=>typeof x==='string').slice(0,4):[];
    r.hidden=false;r.textContent='Ajan: '+String(a.durum||'okudu').slice(0,60)+' · '+onceYazi(a.son)+(n?' · sırada senin '+n+' cevabın':'')+(bk.length?' · bekleyen: '+bk.join(', '):'');r.title='Ajanın son okuması: '+new Date(a.son).toLocaleString('tr-TR')}
  setInterval(()=>{if(!document.hidden)rozetCiz()},60000);
  // tahmini süre: sıralamada kısa iş öne gelir
  function tahminDk(it){if(+it.sure>0)return +it.sure;const k=x=>String(x||'').split(/\s+/).filter(Boolean).length;
    if(isText(it))return window.Math.max(1,window.Math.round(k(it.body)/180));if(it.type==='task')return window.Math.max(3,(it.steps||[]).length*3);
    return window.Math.max(1,window.Math.round((k(it.why)+k(it.rec)+(it.options||[]).reduce((a,o)=>a+k(o.t)+k(o.d),0))/180)+1)}
  // 75: haber düğmesi yalnız gönderilecek cevap varken yüzer ve sayısını yazar
  const snBekleyen=()=>{if(!D.senaryo)return [];const isl=islendiHarita(),sira=snSira();return Object.keys(state).filter(k=>/^SN-/.test(k)&&state[k]&&state[k].islenmedi===true&&isl[k]!==state[k].ozet).map(k=>[k,state[k].ozet]).concat(sira.oneri?[['_senaryo_sira',JSON.stringify(sira.sira)]]:[])},snGitmemis=()=>snBekleyen().filter(([k,oz])=>gonMap[k]!==oz);
  function haberSay(){const n=haberListesi().filter(x=>gonMap[x.id]!==x.oz).length+snGitmemis().length,b=$('haberBtn');b.classList.toggle('bos',!n);b.dataset.say=n||'';$('dok').classList.toggle('gonderir',!!n)}
  // j) ortak defter: kartta kim ne dedi (ad her görüntülemede çözülür, saklanmaz)
  function ortakHtml(it,s){const y=Object.entries(s.yazanlar||{});if(!y.length||(y.length===1&&y[0][0]===benimId))return '';
    return `<div class="ortak">${y.sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at))).map(([k,v])=>`<div class="ortak-satir"><span class="kisi" data-kisi="${esc(k)}">${k===benimId?'Sen':'…'}</span> ${v.label?'<b>'+esc(v.label)+'</b> ':''}${v.note?esc(v.note):''}${ !v.label&&!v.note?(v.done?'<i>tamamladı</i>':'<i>baktı</i>'):''}</div>`).join('')}</div>`}
  async function kisiAdlari(){if(!kisi)return;const els=[...document.querySelectorAll('[data-kisi]')].filter(x=>x.dataset.kisi!==benimId);if(!els.length)return;
    let ps={};try{ps=await kisi.profiles([...new Set(els.map(x=>x.dataset.kisi))])}catch(e){return}
    els.forEach(x=>{const p=ps[x.dataset.kisi]||{};x.textContent=p.name||'Biri';if(p.color)x.style.color=p.color})}
  // ── sürüm 70: güvenilir okuma. Gelen kutusu (islenmedi, ozet), haber mesajı, canlı belge ajan/canli, sohbete soru, form, karşılaştırma, koşul
  let claudeHazir=false,haberMesgul=false,canli=null;
  const tabanItems=(D.items||[]).slice();
  const islendiHarita=()=>(canli&&canli.islendi&&typeof canli.islendi==='object')?canli.islendi:{};
  const GON='kd-gonderildi-'+D.id;let gonMap={};try{gonMap=JSON.parse(localStorage.getItem(GON)||'{}')||{}}catch(_){}
  // tek satır: kontrol ve görünmez karakter yok (yorum metninde satır sonu yasak); en çok n bayt UTF-8
  const tekSatir=t=>String(t==null?'':t).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]/g,' ').replace(/\s+/g,' ').trim();
  const bayt=t=>new TextEncoder().encode(t).length;
  function baytKirp(t,n){if(bayt(t)<=n)return t;let a=[...t];while(a.length&&bayt(a.join('')+'…')>n)a.pop();return a.join('')+'…'}
  const kirpN=(t,n)=>{t=tekSatir(t).replace(/\s*·\s*/g,', ').replace(/#h\b/g,'# h');return t.length>n?t.slice(0,n-1)+'…':t};
  // form: her alan ayrı cevap belgesi (cevap/K1); kart tek Tamamla ile hepsini tamamlar
  const alanlarOf=it=>it&&Array.isArray(it.alanlar)?it.alanlar:[];
  function alanBul(id){for(const f of D.items)for(const a of alanlarOf(f))if(a.id===id)return alanMadde(a,f);return null}
  function alanMadde(a,f){return {id:a.id,title:a.soru||a.title||a.id,type:'design',options:a.options||[],recv:a.recv,rec:a.rec,coklu:a.coklu,priority:f.priority,_alan:f.id}}
  function alanIdleri(id){const f=D.items.find(x=>x.id===id);return alanlarOf(f).map(a=>a.id)}
  // boş alana öneri yalnız form bütünüyle boşken ve not yokken yazılır; yoksa boş kalır, notu ajan okur
  function formTamamla(id,zaman){const f=D.items.find(x=>x.id===id),doldur=!!f&&oneriVar(f)&&!String((state[id]||{}).note||'').trim()&&!alanlarOf(f).some(a=>[].concat((state[a.id]||{}).choice||[]).length);alanlarOf(f).forEach(a=>{const st=Object.assign({},state[a.id]);const bos=st.choice===undefined||st.choice===null||st.choice===''||(Array.isArray(st.choice)&&!st.choice.length);
    if(bos&&doldur)st.choice=a.recv;state[a.id]=Object.assign(st,{done:true,doneAt:zaman||new Date().toISOString(),later:false});persist(a.id)})}
  function formHtml(it,done){const l=alanlarOf(it);if(!l.length)return '';
    if(done)return `<ul class="form-cevap">${l.map(a=>{const s=state[a.id]||{},m=alanMadde(a,it);return `<li><span class="id">${esc(a.id)}</span> ${esc(m.title)}: <b>${esc(secimEtiket(m,s.choice||'')||'cevapsız')}</b>${durumIsaretHtml(m)}</li>`}).join('')}</ul>`;
    return `<div class="form-alanlar">${l.map(a=>{const m=alanMadde(a,it),s=state[a.id]||{};return `<fieldset class="form-alan" data-alan="${esc(a.id)}"><legend><span class="id">${esc(a.id)}</span> ${esc(m.title)}</legend><div class="opts" role="radiogroup" aria-label="${esc(m.title)}">${sikListesi(m,s)}</div></fieldset>`}).join('')}</div>`}
  // karşılaştırma tablosu: satıra basmak şıkkı seçer
  function tabloHtml(it,s){const t=it.tablo||{},ol=Array.isArray(t.olcutler)?t.olcutler:[],sat=t.satirlar&&typeof t.satirlar==='object'?t.satirlar:{};const opts=(it.options||[]).filter(o=>Array.isArray(sat[o.v]));if(!ol.length||!opts.length)return '';
    const sec=v=>Array.isArray(s.choice)?s.choice.includes(v):s.choice===v;
    return `<div class="tablo-sar karsilastir"><table class="kars-tablo"><thead><tr><th scope="col">Şık</th>${ol.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${opts.map(o=>`<tr data-tablo-sec="${esc(o.v)}" data-tablo-id="${esc(it.id)}" class="${sec(o.v)?'secili':''}" tabindex="0" aria-selected="${sec(o.v)}" title="Bu şıkkı seç"><th scope="row">${esc(o.t)}</th>${ol.map((_,i)=>`<td>${esc((sat[o.v][i]??''))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
  function tabloSec(tr){const id=tr.dataset.tabloId,v=tr.dataset.tabloSec;const kart=tr.closest('.card');const inp=kart&&[...kart.querySelectorAll(`.opts input[name="${window.CSS.escape(id)}"]`)].find(x=>x.value===v);if(!inp)return;
    if(inp.type==='radio'&&inp.checked)return;inp.click();kart.querySelectorAll('tr[data-tablo-sec]').forEach(r=>{const x=[...kart.querySelectorAll(`.opts input[name="${window.CSS.escape(id)}"]`)].find(y=>y.value===r.dataset.tabloSec);const on=!!(x&&x.checked);r.classList.toggle('secili',on);r.setAttribute('aria-selected',on)})}
  document.addEventListener('click',e=>{const tr=e.target.closest&&e.target.closest('tr[data-tablo-sec]');if(tr)tabloSec(tr)});
  document.addEventListener('keydown',e=>{const tr=e.target.closest&&e.target.closest('tr[data-tablo-sec]');if(tr&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();tabloSec(tr)}},true);
  // koşullu madde: üst maddenin şıkkı tutmazsa gizli
  function kosulTutar(it){const k=it&&it.kosul;if(!k||!k.madde)return true;const ch=(state[k.madde]||{}).choice;const sik=(Array.isArray(k.sik)?k.sik:[k.sik]).map(String);
    return Array.isArray(ch)?ch.some(v=>sik.includes(String(v))):(ch!==undefined&&ch!==null&&sik.includes(String(ch)))}
  const kosulBagli=id=>D.items.some(x=>x.kosul&&x.kosul.madde===id);
  document.addEventListener('change',e=>{const t=e.target;if(!t||(t.type!=='radio'&&t.type!=='checkbox'))return;const id=t.dataset.coklu||t.name;if(id&&kosulBagli(id))setTimeout(renderSafe,0)});
  // cevap durumu: Gönderildi (haberde gitti), İşlendi (ajanın özeti eşit), Değişti (işlendikten sonra değişti)
  function durumHali(id){const s=state[id];if(!s)return '';const oz=guncelOzet(id);if(oz===BOS_OZET&&!String(id).startsWith('UG-'))return '';const isl=islendiHarita()[id];
    if(isl!==undefined&&isl!==null)return isl===oz?'islendi':'degisti';return gonMap[id]===oz?'gonderildi':''}
  function maddeHali(it){const ids=[it.id].concat(alanlarOf(it).map(a=>a.id)).map(durumHali).filter(Boolean);if(!ids.length)return '';
    if(ids.includes('degisti'))return 'degisti';if(ids.every(x=>x==='islendi'))return 'islendi';if(ids.every(x=>x==='islendi'||x==='gonderildi'))return 'gonderildi';return ''}
  const HAL={gonderildi:['Gönderildi','Ajana haberle gitti; henüz işlenmedi'],islendi:['İşlendi','Ajan bu cevabı işledi'],degisti:['Değişti','Ajan işledikten sonra değiştirdin; bir sonraki haberde yeniden gider']};
  function durumIsaretHtml(it){const h=it?maddeHali(it):'';return h?`<span class="pill durum-isaret d-${h}" data-durum="${h}" title="${ HAL[h][1]}">${ HAL[h][0]}</span>`:'<span class="durum-isaret" hidden></span>'}
  function durumIsaretleri(){haberSay();document.querySelectorAll('.card[data-id]').forEach(k=>{const it=maddeBul(k.dataset.id);const el=k.querySelector('.head .durum-isaret,.g-satir .durum-isaret');if(!it||!el)return;const h=maddeHali(it);if((el.dataset.durum||'')===h)return;el.outerHTML=durumIsaretHtml(it)});
    document.querySelectorAll('.form-cevap li').forEach(li=>{const id=(li.querySelector('.id')||{}).textContent;const m=id&&alanBul(id);const el=li.querySelector('.durum-isaret');if(m&&el&&(el.dataset.durum||'')!==maddeHali(m))el.outerHTML=durumIsaretHtml(m)})}
  // haber mesajı (0.3): tek satır, en çok 4 KiB; #h bloğu her zaman tam
  function haberSatiri(it,s){const lbl=s.choice!==undefined&&s.choice!==null&&s.choice!==''&&!(Array.isArray(s.choice)&&!s.choice.length)?secimEtiket(it,s.choice):'';
    const not=String(s.note||'').trim(),y=(it.yanitlar||[]).map(x=>String(x.q).trim());const acik=(s.sorular||[]).map(q=>String(q&&q.q||q||'').trim()).filter(q=>q&&!y.includes(q)).pop();
    const adim=Array.isArray(s.steps)&&(it.steps||[]).length&&s.steps.some(Boolean)?s.steps.filter(Boolean).length+'/'+it.steps.length+' adım':'';
    if(it._mine)return {d:'✎',t:'yeni madde: '+kirpN(it.title,80)+(not?', not: '+kirpN(not,NOT_N):'')};
    if(s.done){if(s.gereksiz)return {d:'✗',t:'gereksiz'};
      if(s.ret){const ek=not.replace(/^hayır:\s*[^.]*\.?\s*/i,'').trim();return {d:'✗',t:kirpN(s.ret,40)+(ek?', not: '+kirpN(ek,NOT_N):'')}}
      const p=[lbl&&kirpN(lbl,60),adim,not&&'not: '+kirpN(not,NOT_N),acik&&'soru: '+kirpN(acik,NOT_N)].filter(Boolean);
      if(!p.length&&(isText(it)||it.type==='info'))return {d:'okundu',t:''};return {d:'✓',t:p.join(', ')||'tamam'}}
    if(acik)return {d:'?',t:kirpN(acik,NOT_N)+(not?', not: '+kirpN(not,NOT_N):'')};
    const nl=dosyaNotlari(it.id,s).length,ck=ciktiListe(s).length;
    const p=[lbl&&kirpN(lbl,60),adim,not&&'not: '+kirpN(not,NOT_N),nl&&nl+' dosya notu',ck&&'çıktı'].filter(Boolean);return {d:'✎',t:p.join(', ')}}
  // 72: not mesajda 400 harfe kadar tam gider; kesik not ajanı veritabanına gönderir (ajan geri bildirimi)
  const NOT_N=400;
  function haberListesi(){const isl=islendiHarita(),l=[];
    const tum=D.items.filter(it=>!it.resolved&&kosulTutar(it)).flatMap(it=>alanlarOf(it).map(a=>alanMadde(a,it)).concat([it])).concat(mine());
    tum.forEach(it=>{const s=state[it.id];if(!s)return;if(alanlarOf(it).length&&!String(s.note||'').trim())return;const oz=guncelOzet(it.id);if((oz===BOS_OZET&&!it._mine)||isl[it.id]===oz)return;
      const x=haberSatiri(it,s);l.push({id:it.id,oz,d:x.d,t:x.t})});return l}
  function haberMetni(l){l=l||haberListesi();const sn=snGitmemis().length,bas=`Defteri doldurdum (${tekSatir(D.id)}, ${l.length+sn} cevap): `,h=' #h'+(l.length?' '+l.map(x=>x.id+'='+x.oz).join(' '):''),SINIR=4096;
    const parca=x=>tekSatir(x.id+' '+x.d+(x.t?' '+x.t:''));let g=[];
    if(!l.length&&!sn)g=['yeni cevap yok'];let tam=true;
    for(let i=0;i<l.length;i++){const kalan=l.length-i-1+sn,dene=g.concat([parca(l[i])]),ek=kalan?' · +'+kalan+' cevap daha (oku ile)':'';
      if(bayt(bas+dene.join(' · ')+ek+h)>SINIR){g.push('+'+(l.length-i+sn)+' cevap daha (oku ile)');tam=false;break}g=dene}
    if(tam&&sn)g.push('+'+sn+' cevap daha (oku ile)');
    return baytKirp(tekSatir(bas+g.join(' · ')+h),SINIR)}
  // gönderimden önce: zamanlayıcıdaki yazmalar boşalır, özeti eksik cevaplar yazılır, kuyruk biter; başarısız yazma bir kez yeniden denenir
  async function yazmalariBekle(){bosalt();
    if(db)haberListesi().forEach(x=>{const s=state[x.id]||{};if(s.ozet!==x.oz||s.islenmedi===undefined)persist(x.id)});
    await Promise.allSettled([...yazKuyruk.values()]);if(!db)return true;
    if(bekleyenYaz.size){[...bekleyenYaz].forEach(id=>persist(id));await Promise.allSettled([...yazKuyruk.values()])}
    return !bekleyenYaz.size}
  function gonderildiIsaretle(l){l.forEach(x=>{gonMap[x.id]=x.oz});snBekleyen().forEach(([k,oz])=>{gonMap[k]=oz});try{localStorage.setItem(GON,JSON.stringify(gonMap))}catch(_){}durumIsaretleri();if(document.querySelector('#open .gonder'))renderSafe()}
  // kopyalama basışın hemen içinde olur (iPhone beklemeye izin vermez); yazmalar yaprak açılırken başlamıştı
  async function cevaplariKopyala(el){const l=haberListesi();if(!l.length&&!snGitmemis().length){setStatus('henüz cevap yok','uyari');return false}const ok=await metinKopyala(haberMetni(l),el);if(ok)setStatus('kopyalandı; açık sohbetine yapıştır','ok');else setStatus('kopyalanamadı; sohbetine "defteri cevapladım" yaz','uyari');return ok}
  function ilkAcikAdim(id){const it=maddeBul(id)||{},st=(state[id]||{}).steps||[];const i=(it.steps||[]).findIndex((_,k)=>!st[k]);return i<0?0:i+1}
  function sohbetKutuHtml(it){const n=(it.steps||[]).length;return `<div class="sohbet-kutu" data-sohbet-kutu="${esc(it.id)}" hidden><div class="sohbet-satir">${n?`<select data-sohbet-adim aria-label="Hangi adım"><option value="0">Genel</option>${it.steps.map((_,k)=>`<option value="${k+1}">Adım ${k+1}</option>`).join('')}</select>`:''}<input type="text" data-sohbet-gir="${esc(it.id)}" maxlength="1500" placeholder="Nerede takıldın?" aria-label="Nerede takıldın?"><button type="button" class="btn" data-sohbet-gonder="${esc(it.id)}">Kaydet</button><button type="button" class="ikon-btn" data-kutu-kapat aria-label="Kapat">${ik('hayir')}</button></div></div>`}
  document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-sohbet],[data-sohbet-gonder]');if(!t)return;e.preventDefault();
    if(t.dataset.sohbet){const kart=t.closest('.card'),id=kart.dataset.id,k=kart.querySelector('.sohbet-kutu');if(!k)return;const ac=k.hidden;if(ac)kutuAc(kart,'.sohbet-kutu');else k.hidden=true;
      kart.querySelectorAll('[data-sohbet]').forEach(b=>b.setAttribute('aria-expanded',ac));
      const sel=k.querySelector('[data-sohbet-adim]');if(sel)sel.value=String(ilkAcikAdim(id));return}
    const id=t.dataset.sohbetGonder,k=t.closest('.sohbet-kutu');if(!maddeBul(id)||!k)return;const metin=k.querySelector('input').value.trim();
    if(!metin){setStatus('nerede takıldığını yaz','uyari');k.querySelector('input').focus();return}
    const ad=+((k.querySelector('[data-sohbet-adim]')||{}).value||0),soru=(ad?'adım '+ad+': ':'')+metin;
    state[id]=Object.assign({},state[id]);state[id].sorular=(state[id].sorular||[]).concat([{q:soru,at:new Date().toISOString()}]);persist(id);taslaklar.delete('sohbet:'+id);setStatus('deftere yazıldı','ok');
    render()});
  // canlı belge (0.4): ajan/canli. Taban tutarsa maddeler sayfa yenilenmeden eklenir, değişir, kalkar; odaktaki girişe dokunulmaz
  let canliDegisen=new Set(),canliUyarildi=false,gunlukIz='0';
  function canliUygula(c){canli=c&&typeof c==='object'?c:null;let yeni=[],deg=0,oldu=false;
    if(canli&&D.taban&&canli.taban===D.taban&&Array.isArray(canli.konular)&&JSON.stringify(canli.konular)!==JSON.stringify(D.konular||[])){D.konular=canli.konular;oldu=true}
    if(canli&&D.taban&&canli.taban===D.taban&&canli.senaryo&&typeof canli.senaryo==='object'){const j=JSON.stringify(canli.senaryo);if(j!==snCanliIz){snCanliIz=j;D.senaryo=Object.assign({},canli.senaryo,{dosya:(D.senaryo||{}).dosya||{}});oldu=true}}
    if(canli&&D.taban&&canli.taban===D.taban){const once=new Map(D.items.map(x=>[x.id,JSON.stringify(x)]));
      const dg=new Map((Array.isArray(canli.items)?canli.items:[]).filter(x=>x&&x.id).map(x=>[String(x.id),maddeNormalle(JSON.parse(JSON.stringify(x)))]));const sil=new Set((Array.isArray(canli.sil)?canli.sil:[]).map(String));
      const ids=new Set(tabanItems.map(x=>x.id));const l=tabanItems.map(x=>dg.get(x.id)||x);dg.forEach((v,k)=>{if(!ids.has(k))l.push(v)});
      const son=l.map(x=>sil.has(x.id)&&!x.resolved?Object.assign({},x,{resolved:true}):x);canliDegisen=new Set();
      son.forEach(x=>{const o=once.get(x.id);if(o===undefined){if(!x.resolved){yeni.push(x.id);canliDegisen.add(x.id)}}else if(o!==JSON.stringify(x)){canliDegisen.add(x.id);if(!x.resolved)deg++}});
      if(son.length!==once.size||canliDegisen.size){D.items=son;oldu=true}}
    else if(canli&&D.taban&&canli.taban&&canli.taban!==D.taban&&!canliUyarildi&&String(canli.at||'')>String(D.uretildi||'')){canliUyarildi=true;setStatus('ajan defteri yeniden yayımladı; güncel hâli için sayfayı yenile','uyari')}
    rozetCiz();islenmediTemizle();planNotTemizle();
    const ki=JSON.stringify(canli&&canli.kararlar||0);if(ki!==gunlukIz){gunlukIz=ki;bittiCiz();$('doneCount').textContent=D.items.filter(it=>!it.resolved&&isDone(it)).length+gunlukSay()||''}
    if(oldu){canliCiz();const g=yeni.filter(id=>gor[id]===undefined);if(g.length||deg)yeniBildir(g,deg)}else durumIsaretleri()}
  function canliCiz(){if(!$('tuval').hidden){pendingRender=true;return}render(true)}
  function yeniBildir(ids,deg){const b=$('canliBildirim');if(!b)return;b.dataset.ids=ids.join(',');b.textContent=ids.length?ids.length+' yeni madde'+(deg?' · '+deg+' değişti':''):deg+' madde değişti';b.hidden=false;setStatus(b.textContent,'ok')}
  // odaktaki kart yerinde kalır; ötekiler yenilenir (yazılan metin, imleç, seçim korunur)
  // 73: çalan ya da başlatılmış ses/video yeniden çizimde korunur (dinlerken şık seçmek sesi kesmez)
  function kutuyaYaz(kap,html,koru){const anahtar=m=>((m.closest('[data-id]')||{dataset:{}}).dataset.id||'')+'|'+m.getAttribute('src');
    const eski=[...kap.querySelectorAll('audio,video')].filter(m=>!m.paused||m.currentTime>0).map(m=>[anahtar(m),m]);
    kutuyaYaz0(kap,html,koru);if(!eski.length)return;const es=new Map(eski);
    kap.querySelectorAll('audio,video').forEach(y=>{const o=es.get(anahtar(y));if(o&&o!==y&&!o.isConnected){y.replaceWith(o);es.delete(anahtar(y))}})}
  function kutuyaYaz0(kap,html,koru){const ak=document.activeElement;const kart=koru&&ak&&ak!==document.body&&kap.contains(ak)?ak.closest('.card[data-id]'):null;
    if(!kart||!editing()){kap.innerHTML=html;return}
    const ust0=kart.getBoundingClientRect().top,tmp=document.createElement('div');tmp.innerHTML=html;let yeniler=[...tmp.childNodes];const yer=yeniler.find(n=>{if(n.nodeType!==1)return false;const c=n.matches('.card[data-id]')?n:(n.matches('.sag-pano')?n.firstElementChild:null);return c&&c.dataset.id===kart.dataset.id});
    if(!yer)yeniler=yeniler.filter(n=>!(n.nodeType===1&&n.matches('.sag-pano')));
    const kok=kart.parentElement===kap?kart:kart.closest('.sag-pano');[...kap.childNodes].forEach(n=>{if(n!==kok)n.remove()});
    if(yer){const i=yeniler.indexOf(yer);yeniler.slice(0,i).forEach(n=>kap.insertBefore(n,kok));yeniler.slice(i+1).forEach(n=>kap.appendChild(n))}else yeniler.forEach(n=>kap.appendChild(n));
    if(!yer||canliDegisen.has(kart.dataset.id))pendingRender=true;
    const fark=kart.getBoundingClientRect().top-ust0;if(fark){window.scrollBy(0,fark)}korumaSonu=Date.now()+600}
  // ajan işlediyse (islendi[id] güncel özete eşit) belge islenmedi:false olur: ajanın sorgusu küçük kalır
  function islenmediTemizle(){if(!db)return;const isl=islendiHarita();Object.keys(isl).forEach(id=>{const s=state[id];if(!s||s.islenmedi!==true||timers.has(id)||yazKuyruk.has(id))return;if(s.ozet!==isl[id]||(!/^(UG-|SN-)/.test(id)&&guncelOzet(id)!==isl[id]))return;
    state[id]=Object.assign({},s,{islenmedi:false});saveLocal();
    const is=Promise.resolve().then(async()=>{try{await db.doc('defter/'+id).update({islenmedi:false})}catch(e){}if(!/^(_|UG-|SN-)/.test(id)){try{await db.doc('cevap/'+id).update({islenmedi:false})}catch(e){}}return true});
    yazKuyruk.set(id,is);is.then(()=>{if(yazKuyruk.get(id)===is)yazKuyruk.delete(id)})})}
  function notYerOlc(){document.querySelectorAll('#open .notewrap>.not-sar').forEach(n=>{if(!n.matches(':focus-within'))n.parentElement.style.setProperty('--not-yer',n.offsetHeight+'px')})}
  // not kutusu alta sabitlenince yeri boş kalır (padding): odak çıkınca altındaki düğmeler kaymaz, basılan yer değişmez
  document.addEventListener('pointerdown',e=>{const n=e.target.closest&&e.target.closest('.notewrap .not-sar');if(n&&!n.matches(':focus-within'))n.parentElement.style.setProperty('--not-yer',n.offsetHeight+'px')},true);
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-not-tamam]');if(!t)return;e.preventDefault();if(t.classList.contains('atla')){document.activeElement.blur();if(odakKip)odakGec(1);return}
    const d=t.closest('.card').querySelector('.foot [data-done]');if(d)d.click()});
  // yeni oturumda devam: panoya tek satır
  function devamMetni(){let u=D.url||'';if(!u)try{u=(window.top===window?location.href:document.referrer||location.href).split('#')[0]}catch(e){u=location.href.split('#')[0]}return baslikKisa()+' defterine devam: '+u+'. /defter oku ile sürdür; kararlar defterde.'}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#devamBtn,#cevapKopyala,#canliBildirim');if(!b)return;
    if(b.id==='devamBtn'){menuAc(false);metinKopyala(devamMetni()).then(ok=>{if(ok)setStatus('kopyalandı; yeni oturumda ilk mesaj olarak yapıştır','ok')});return}
    if(b.id==='cevapKopyala'){menuAc(false);cevaplariKopyala();return}
    if(b.id==='canliBildirim'){b.hidden=true;const id=(b.dataset.ids||'').split(',').filter(Boolean)[0];if(id){setSekme('open');maddeyeGit(id)}}});
  document.addEventListener('mousedown',()=>document.body.classList.remove('klavye'));
  (async()=>{if(!(window.claude&&window.claude.use))return;try{ornek=await window.claude.use('sample')}catch(e){ornek=null}try{kisi=await window.claude.use('user')}catch(e){kisi=null}
    if(kisi){try{benimId=await kisi.id();benSahip=!!(await kisi.isOwner())}catch(e){benimId=null}}if(ornek||benimId)renderSafe()})();
  if(D._veriYok)setTimeout(()=>setStatus('maddeler yüklenemedi (veri.json); sayfayı yenile','uyari'),50);
  Object.assign(state,loadLocal()); ['filters','onlyUrgent','fsBtn'].forEach(i=>$(i).classList.add('gizlenir')); ayarYukle(); ornekTohumla(); setSekme(sekme); render(); ustOlc(); setTimeout(hashGit,30);
  window.addEventListener('resize',ustOlc);if(window.ResizeObserver){new ResizeObserver(ustOlc).observe(document.querySelector('.top'))}
  setTimeout(ustOlc,600);
  (async()=>{
    const ns=await (window.claude&&window.claude.use?window.claude.use('db'):Promise.resolve(null));
    if(!ns){setStatus('tarayıcı hafızası','');$('storeInfo').textContent='Bu görünümde cevaplar tarayıcıda saklanır; kopyalayıp ajana yapıştır.';haberDurumu();return}
    db=ns;renderSafe();$('storeInfo').textContent='Cevaplar sayfanın veritabanında; ajan doğrudan okur.';
    try{varliklar=await window.claude.use('assets')}catch(e){varliklar=null}
    try{indirici=await window.claude.use('downloads')}catch(e){indirici=null}
    try{yorum=await window.claude.use('comments')}catch(e){yorum=null}
    haberDurumu();setInterval(()=>{if(!document.hidden)haberDurumu()},30000);
    // 70: ajanın canlı belgesi (yalnız ajan yazar): yeni maddeler, kapananlar, işlenen cevapların özeti, rozet
    try{const cr=db.doc('ajan/canli');if(cr&&typeof cr.onSnapshot==='function')cr.onSnapshot(sn=>{try{canliUygula(sn&&sn.exists?sn.data():null)}catch(e){}},()=>{})}catch(e){}
    setTimeout(bekleyenGonder,1500);
    db.collection('defter').onSnapshot(snap=>{
      const before=sig();
      snap.docs.forEach(d=>{if(timers.has(d.id)||silinen.has(d.id))return;const cur=state[d.id]||{};const inc=d.data()||{};if(!cur.updatedAt||!inc.updatedAt||inc.updatedAt>cur.updatedAt)state[d.id]=Object.assign({},cur,inc)});
      saveLocal();ayarYukle();ornekTohumla();rozetCiz();if(D.senaryo)senaryoCiz();
      if(sig()!==before) renderSafe(); else snap.docs.forEach(d=>{const el=document.querySelector(`[data-saved="${d.id}"]`);if(el&&!timers.has(d.id))el.textContent='kaydedildi'});
      if(!(snap.metadata&&snap.metadata.fromCache))setStatus('bağlı · otomatik kayıt','ok')},e=>setStatus('bağlantı sorunu',''));
  })();
})();
