#!/bin/bash
# Sürüm 76 (D230): sade menü, Bitti karar günlüğü, senaryo ve planda iki sütun.
# Çalıştır: bash test-76.sh <playwright-core kurulu klasör> [beceri klasörü]
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../plugins/defter/skills/karar" && pwd)}; G="python3 $B/defter-yap.py"; export PYTHONDONTWRITEBYTECODE=1
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri; cd $D; git init -q; echo '{"ad":"U"}' > docs/defterler/ayar.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
V=docs/defterler/veri
python3 - <<'P'
import json
D='docs/defterler/veri/'
kar=[{"id":"K%d"%n,"t":"Eski karar %d"%n+(" — İzmir" if n==7 else ""),"l":"Seçilen %d"%n,"y":"Yapıldı %d"%n,"at":"2026-%02d-10T10:%02d:00Z"%(12 if n>30 else 11,n%60),**({"k":"Renk"} if n%2 else {"k":"Metin"})} for n in range(1,61)]
it=lambda i:{"id":i,"type":"design","priority":3,"title":"Soru "+i,"why":"w","options":[{"v":"a","t":"Evet"},{"v":"b","t":"Hayır"}],"recv":"a"}
json.dump({"id":"g","title":"Günlük","agent":"a","date":"2026-12-24","purpose":"p","url":"https://claude.ai/artifact/abc","konular":[{"id":"r","ad":"Renk"}],"ayarlar":{"kararGunlugu":True},"items":[dict(it("A%d"%n),**({"konu":"r"} if n==5 else {})) for n in range(1,6)],"kararlar":kar},open(D+'g.json','w'),ensure_ascii=False)
s=lambda n:{"id":"S%d"%n,"ad":"Sahne %d"%n,"sure":10,"alanlar":{"Görüntü":"g%d"%n}}
json.dump({"id":"film","title":"Film","agent":"a","date":"2026-12-24","purpose":"p","items":[],"senaryo":{"ad":"F","tur":"film","surum":"1","bolumler":[{"ad":"B1","sahneler":[s(1),s(2)]},{"ad":"B2","sahneler":[s(3),s(4)]}]}},open(D+'film.json','w'),ensure_ascii=False)
p=lambda n,d:{"id":"P%d"%n,"ad":"Paylaşım %d"%n,"etiket":"Carousel","durum":d,"alanlar":{"Metin":"m%d"%n}}
json.dump({"id":"plan","title":"Plan","agent":"a","date":"2026-12-24","purpose":"p","items":[],"senaryo":{"ad":"P","tur":"plan","surum":"1","bilgi":{"Platform":"Instagram"},"bolumler":[{"ad":"H1","slotlar":["Pzt","Sal","Çar"],"sahneler":[p(1,"yayinda"),p(2,"onay"),p(3,"taslak")]}]}},open(D+'plan.json','w'),ensure_ascii=False)
k=lambda i:{"id":i,"type":"design","priority":3,"title":"Soru "+i,"why":"w","options":[{"v":"a","t":"Çıksın"},{"v":"b","t":"Değişiklikle","d":"Neyin değişeceğini nota yaz; düzeltirim"}]}
json.dump({"id":"kapali","title":"Kapalı","agent":"a","date":"2026-12-24","purpose":"p","kisaEsik":15,"url":"https://claude.ai/artifact/abd","items":[k("N%d"%n) for n in (1,2,3,4)],"kararlar":kar},open(D+'kapali.json','w'),ensure_ascii=False)
P
ko=$($G $V/kapali.json docs/defterler/kapali.html --yayin 2>&1)
o=$($G $V/g.json docs/defterler/g.html --yayin 2>&1); for n in film plan; do $G $V/$n.json docs/defterler/$n.html --tek >/dev/null 2>&1; done
F=$(ls docs/defterler/ekler/g/kararlar-*.json 2>/dev/null); f1=$(basename "$F")
ok '[ -s "$F" ] && [[ "$o" == *"ekler/g/$f1"* ]]' "karar gunlugu ayri dosyada, yayin haritasinda"
ok '! grep -q "Eski karar 1" docs/defterler/g.html && grep -q "kararDosya" docs/defterler/g.html' "sayfanin icinde eski karar yok (ajana geri verilmez)"
ok '! grep -q "—" "$F" && grep -q "Eski karar 7; İzmir" "$F"' "uzun tire gunlukte noktali virgul olur"
ok '[[ "$ko" != *kararlar-* ]] && ! grep -q "Eski karar" docs/defterler/kapali.html && ! grep -q "Eski karar" $V/.merkez/kapali/canli.json && [ ! -e docs/defterler/ekler/kapali ]' "gunluk kapali gelir: eski kararlarin metni hicbir yere cikmaz"
P1=$(python3 -c "import socket;s=socket.socket();s.bind(('127.0.0.1',0));print(s.getsockname()[1])")
(cd $D/docs/defterler && exec python3 "$H0/v73/sunucu.py" $P1) & SV=$!; sleep 1
C=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
(cd $T && node "$H0/v76/test76-sayfa.cjs" $T $C http://127.0.0.1:$P1 2>&1 | tail -1) > $D/r.json; kill $SV 2>/dev/null
# kapanan karar: canlı belgeyle gider, dosya değişmez; konu ve tür kayda geçer
$G tur $V/g.json >/dev/null 2>&1 <<'X'
- A5 Kırmızı seçildi
X
ok 'python3 -c "
import json;c=json.load(open(\"$V/.merkez/g/canli.json\"));k=c[\"kararlar\"];assert [x[\"id\"] for x in k]==[\"A5\"] and k[0][\"k\"]==\"Renk\" and k[0][\"tip\"]==\"design\",k"' "kapanan karar canli belgeyle gider; konusu ve turu yazili"
$G $V/g.json docs/defterler/g.html --yayin >/dev/null 2>&1; ok '[ "$(basename docs/defterler/ekler/g/kararlar-*.json)" = "$f1" ]' "az karar eklenince gunluk dosyasi degismez"
ok 'python3 -c "import json;c=json.load(open(\"$V/.merkez/g/canli.json\"));assert [x[\"id\"] for x in c[\"kararlar\"]]==[\"A5\"]"' "tam yayindan sonra da canli belge aradaki karari tasir"
# yarım kalan üretim ve ön izleme günlüğü bozmaz; silinen karar dosyadan da çıkar
gd(){ python3 -c "import json;print(json.load(open('$V/.merkez/g/gunluk.json'))['dosya'])"; }
python3 - <<'PP'
import json;p='docs/defterler/veri/g.json';v=json.load(open(p));v["kararlar"]+=[{"id":"N%d"%n,"t":"Yeni %d"%n,"l":"o","at":"2026-12-20T10:00:00Z"} for n in range(50)];v["items"][0]["title"]="Bozuk — başlık";json.dump(v,open(p,'w'),ensure_ascii=False)
PP
$G $V/g.json docs/defterler/g.html --yayin >/dev/null 2>&1; hk=$?
ok '[ $hk -ne 0 ] && [ -f "$F" ] && [ "$(gd)" = "$f1" ]' "hatada duran uretim eski gunluge dokunmaz"
sed -i 's/Bozuk — başlık/Soru A1/' $V/g.json
mkdir -p baska; $G $V/g.json baska/g.html >/dev/null 2>&1; ok '[ -f "$F" ] && [ "$(gd)" = "$f1" ]' "baska klasore on izleme gunlugu ilerletmez"
$G $V/g.json docs/defterler/g.html --yayin >/dev/null 2>&1; F2=$(ls docs/defterler/ekler/g/kararlar-*.json); ok '[ "$(basename $F2)" != "$f1" ] && grep -q "Yeni 49" "$F2"' "kirktan cok yeni kararda dosya yenilenir, eskisi kalkar"
o=$($G $V/g.json docs/defterler/g.html --yayin 2>&1); ok '[[ "$o" == *"$(basename $F2)"* ]]' "reddedilen yayindan sonra gunluk dosyasi yine haritada"
python3 - <<'PP'
import json;p='docs/defterler/veri/g.json';v=json.load(open(p));v["kararlar"]=[k for k in v["kararlar"] if k["id"]!="K60"];json.dump(v,open(p,'w'),ensure_ascii=False)
PP
$G $V/g.json docs/defterler/g.html --yayin >/dev/null 2>&1; ok '! grep -q "Eski karar 60" docs/defterler/ekler/g/kararlar-*.json' "kaynaktan silinen karar dosyadan da cikar"
python3 - <<'P'
import json;p='docs/defterler/veri/g.json';v=json.load(open(p));v["ayarlar"]={"kararGunlugu":False};json.dump(v,open(p,'w'),ensure_ascii=False)
P
o=$($G $V/g.json docs/defterler/g.html --yayin 2>&1); ok '[[ "$o" == *"kararlar-"*".json\": null"* ]] && ! grep -q kararDosya docs/defterler/g.html && ! grep -q "\"kararlar\"" $V/.merkez/g/canli.json' "kapatinca gunluk sayfadan ve yayindaki dosyalardan kalkar"
o=$($G $V/g.json docs/defterler/g.html --yayin 2>&1); ok '[[ "$o" != *kararlar-* ]]' "kaldirma bir kez istenir"
o=$($G tur $V/kapali.json 2>&1 <<'X'
~ kararGunlugu=true
X
); o2=$($G $V/kapali.json docs/defterler/kapali.html --yayin 2>&1); ok '[[ "$o" == *"tam yayin"* && "$o2" == *"ekler/kapali/kararlar-"* ]] && grep -q kararDosya docs/defterler/kapali.html' "istenince tek satirla acilir"
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1" 2>&1 | tail -1 | cut -c1-${KES:-400} | grep -v "^$" >&2; [ ${PIPESTATUS[0]} -eq 0 ]; }
ok 'py "assert r[\"sayac\"]==\"60\" and r[\"onceIstek\"]==0 and r[\"istek\"]==1,r"' "Bitti sayisi bastan dogru; dosya yalniz sekme acilinca iner"
ok 'py "assert r[\"satir\"]==40 and r[\"hepsi\"]==60 and r[\"aylar\"]==[\"Aralık 2026\",\"Kasım 2026\"],r"' "ay ay, once 40 kayit, istenince hepsi"
ok 'py "assert r[\"ilk\"][1:]==[\"Eski karar 59\",\"Seçilen 59\"],r[\"ilk\"]"' "satirda soru ve cevap; en yeni ustte"
ok 'py "assert r[\"ara\"]==[\"K7\"],r[\"ara\"]"' "arama Turkce buyuk harfle de bulur"
ok 'py "assert r[\"konular\"]==[\"Bütün konular\",\"Metin\",\"Renk\"] and r[\"konuSuz\"]==30,r"' "konuya gore suzulur"
ok 'py "assert r[\"canli\"]==[\"Z9\",1,\"61\"],r[\"canli\"]"' "ajan kapatinca kayit yenilemeden gelir, acik kayit acik kalir"
ok 'py "k=r[\"konus\"];assert \"kararını yeniden konuşalım: Eski karar\" in k[0] and k[1:]==[True,\"addTitle\"],k"' "Yeniden konusalim ajana madde kutusunu doldurur"
ok 'py "assert r[\"yeni\"]==[True,\"Evet\"] and r[\"geriAc\"]==[1,True,1] and r[\"acildi\"],r"' "islenmemis cevap ustte satir; acilinca ayni ekranda duzenlenir, Geri ac menude"
ok 'py "assert r[\"hataYazisi\"]==1 and r[\"yenidenIndi\"]==40,r"' "dosya inmezse yazar, yeniden denenir"
ok 'py "l=r[\"surukle\"];assert l.index(\"A3\")<l.index(\"A1\"),l"' "secili satir da suruklenir"
ok 'py "assert r[\"menu\"]==[\"Ara\",\"Toplu cevap\",\"Yalnız acil\",\"Dışa aktar\",\"Yeni oturumda devam\",\"Ayarlar\",\"Yardım\"] and r[\"disa\"]==5,r"' "menu yedi satir; kopyala ve indir isleri Dışa aktar altinda"
ok 'py "assert r[\"toplu\"]==[True,True,True] and r[\"kisayol\"]==[True,True],r"' "menudeki is calisir ve menuyu kapatir"
ok 'py "assert r[\"yaprak\"]==[\"ayarOrtu\",\"\"],r[\"yaprak\"]"' "tek yaprak acik kalir; disina dokununca kapanir"
ok 'py "assert r[\"film\"] and r[\"filmIlk\"]==\"S1\" and r[\"filmSec\"]==\"S2\",r"' "film: sahne listesi solda, secilen sagda"
ok 'py "assert r[\"notDb\"]==\"ışık daha az\" and r[\"notNokta\"]==1 and r[\"geri\"]==[\"ışık daha az\",\"yarım prompt\"],r"' "sahne degisince not kaydolur, yarim uretim satiri kaybolmaz"
ok 'py "assert r[\"tasi\"]==\"S1|S2,S3,S4\" and r[\"tasiSec\"]==\"S2\" and r[\"git\"]==\"S4\",r[\"filmDetay\"]"' "sira degisir, secim korunur; cizelgeden sahneye gidilir"
ok 'py "assert r[\"yazdir\"]==[0,4] and r[\"dar\"]==1 and r[\"telTek\"]==[1,False],r"' "yazdirmada butun kartlar; dar pencere ve telefonda liste, sahne kapali"
ok 'py "assert r[\"planIlk\"]==\"P2\" and r[\"planGovde\"] and r[\"planOnay\"]==\"Onayladın\",r"' "plan: siradaki yayinlanmamis paylasim acik gelir; onay satirda gorunur"
ok 'py "assert r[\"izgara\"]==0 and r[\"izgaraGit\"]==\"P3\" and r[\"hatirla\"]==\"P3\",r"' "izgaradan secilen paylasim sagda acilir ve hatirlanir"
ok 'py "assert r[\"yazAcik\"]==[True,0] and r[\"yazBitti\"][0]==r[\"yazBitti\"][1]==60 and r[\"yazSonra\"]==0,r"' "yazdirmada cevap ve not tam; Bitti acikken butun kararlar acik"
ok 'py "a=r[\"odakKal\"];assert a[0]==a[1],a"' "ajan yazinca klavye odagi satirda kalir"
ok 'py "assert r[\"acikYok\"]==0 and r[\"tarihsiz\"]==[1,\"Tarihsiz\"] and not r[\"xss\"],r"' "acik madde gunlukte gorunmez; tarihsizler sonda; metin kod calistirmaz"
ok 'py "assert r[\"bag\"]==[\"\",True] and r[\"ezmez\"]==[\"yazdığım başlık\",True],r"' "kapanmis karara baglanti acilir; Yeniden konusalim yaziyi ezmez"
ok 'py "assert r[\"filmYaz\"]==0 and r[\"urKal\"]==\"gerekçem\" and r[\"snOdak\"]==\"S3\",r"' "sahnede yazarken yazdirma tam; eksik uretim kaydi kalir; odak listede"
ok 'py "assert r[\"kSay\"]==\"\" and r[\"kapali\"]==[0,True] and r[\"kIstek\"]==[1,0],r"' "kapaliyken sayisi yazar; Eski kararlari ac ajana istek birakir"
ok 'py "a=r[\"notBek\"];assert a[0]==1 and a[1]==\"note-N1\" and \"nota yaz\" in a[2] and r[\"notGec\"]==0 and r[\"notsuz\"]==0,r"' "nota yaz diyen sik bir kez not bekler; ikinci basis gecer; otekiler beklemez"
ok 'py "assert r[\"enter\"]==[1,0],r[\"enter\"]"' "nottaki Enter de ayni kapidan gecer"
ok 'py "assert r[\"yatay\"] and not r[\"hata\"],r[\"hata\"]"' "yatay tasma ve sayfa hatasi yok"
echo "76: $gec geçti, $kal kaldı"
