#!/bin/bash
# Plan kipi (senaryo.tur = "plan"): uretec ve sayfa. Kullanim: bash test-plan.sh [playwright-core kurulu klasor]
KOK=$(cd "$(dirname "$0")/.." && pwd); B=$KOK/plugins/defter/skills/karar; G="python3 $B/defter-yap.py"; H0=$(cd "$(dirname "$0")" && pwd)/v70
PW=${1:-$PW_KLASOR}; D=$(mktemp -d) && cd "$D" || exit 1
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
mkdir -p docs/defterler/veri ham/defter; J=docs/defterler/veri/sosyal.json
cat > $J <<'E'
{"id":"sosyal","title":"Sosyal; deneme","agent":"a","date":"2026-12-14","purpose":"p","url":"https://claude.ai/artifact/XX",
 "items":[{"id":"K16","priority":2,"type":"design","title":"✎ Renk?","why":"w","options":[{"v":"a","t":"A"},{"v":"b","t":"B"}],"recv":"a","rec":"A"}],
 "senaryo":{"tur":"plan","sekme":"Paylaşım planı","ad":"Açılış","surum":"0.1","tarih":"2026-12-14","ana_fikir":"Sırayı değiştir.",
  "bilgi":{"Yayın":"Salı 19:00","Platform":"Instagram"},
  "bolumler":[{"ad":"Hafta 1","slotlar":["Salı 22 Aralık · 19:00","Çarşamba 23 Aralık · 19:00"],
   "sahneler":[{"id":"P1","ad":"Tanışma","etiket":"Kaydırmalı","ozet":"Biz kimiz.","alanlar":{"Metin":"Merhaba","Etiketler":"#atolye #el","Metin · Threads":"Kısa threads"},"bagli":["K16"],"durum":"onay"},
               {"id":"P2","ad":"Atölye","etiket":"Reels","ozet":"Atölyeden bir gün."}]}]}}
E
$G $J docs/defterler/sosyal.html --yayin >/dev/null 2>&1
ok '[[ -f docs/defterler/ekler/sosyal/senaryo-0.1.md && ! -e docs/defterler/ekler/sosyal/senaryo-0.1.fountain && ! -e docs/defterler/ekler/sosyal/senaryo-0.1-yazdir.html ]]' "plan kipinde film disa aktarimlari uretilmez, md kalir"
ok 'grep -q "\"ad\":\"Paylaşım planı\"" docs/defterler/sosyal.html && grep -q "\"tur\":\"plan\"" docs/defterler/sosyal.html' "sekme adi 'sekme' alanindan; sayfaya tur gider"
C=docs/defterler/veri/.merkez/sosyal/canli.json
$G sahne $J P1 ozet "Yeni özet." >/dev/null; $G sahne $J P1 etiket "Tekli" >/dev/null; $G sahne $J P1 yanit "Yaptım." >/dev/null
ok 'python3 -c "import json;s=json.load(open(\"$J\"))[\"senaryo\"][\"bolumler\"][0][\"sahneler\"][0];assert (s[\"ozet\"],s[\"etiket\"],s[\"yanit\"])==(\"Yeni özet.\",\"Tekli\",\"Yaptım.\")"' "sahne komutu ozet, etiket, yanit yazar"
$G sahne $J P1 yanit - >/dev/null
ok 'python3 -c "import json;s=json.load(open(\"$J\"))[\"senaryo\"][\"bolumler\"][0][\"sahneler\"][0];assert \"yanit\" not in s"' "'-' alani siler"
o=$($G tur $J --durum x <<'T' 2>&1
~ K16 why=Neden.
T
); ok 'python3 -c "import json;c=json.load(open(\"$C\"));assert c[\"senaryo\"][\"bolumler\"][0][\"sahneler\"][0][\"ozet\"]==\"Yeni özet.\""' "tur canli belgeye guncel plani yazar"
# oku: sayfanin temizledigi not (temizlendi == islendi) ve kalan gorsel yeniden gelmez; yeni yazi gelir
python3 - $J <<'E'
import json,sys;p=sys.argv[1];v=json.load(open(p));v["islendi"]=dict(v.get("islendi") or {},**{"SN-P1":"abcd1234"});json.dump(v,open(p,"w"),ensure_ascii=False)
E
echo '{"not":"","gorseller":[{"id":"a1","url":"x.png","ad":"kapak"}],"temizlendi":"abcd1234","updatedAt":"2026-12-14T10:00:00Z"}' > ham/defter/SN-P1.json
o=$($G oku $J --cevap ham 2>&1); ok '[[ "$o" != *"SAHNE   P1"* ]]' "temizlenmis notun kalan gorseli yeniden islenmedi gorunmez"
echo '{"not":"","gorseller":[{"id":"a1","url":"x.png","ad":"kapak"},{"id":"a2","url":"y.png","ad":"yeni"}],"updatedAt":"2026-12-14T11:00:00Z"}' > ham/defter/SN-P1.json
o=$($G oku $J --cevap ham 2>&1); ok '[[ "$o" == *"SAHNE   P1"*"yeni"* ]]' "isaret duserse yeni gorsel gelir"
# not islenip kapaninca islendi, sayfanin belgeye yazdigi ozetle ayni olur (sayfa notu bununla temizler)
echo '{"not":"kapak daha sade","updatedAt":"2026-12-14T12:00:00Z","islenmedi":true,"ozet":"1234abcd"}' > ham/defter/SN-P2.json
$G oku $J --cevap ham >/dev/null 2>&1
$G tur $J --durum x >/dev/null 2>&1 <<'T'
- SN-P2 Kapağı sadeleştirdim.
T
BO(){ python3 -c "import importlib.util as u,json,sys;s=u.spec_from_file_location('g','$B/defter-yap.py');g=u.module_from_spec(s);sys.argv=['g'];s.loader.exec_module(g);print(g.belge_ozeti(json.load(open('$1'))))"; }
ok 'python3 -c "import json;c=json.load(open(\"$C\"));assert c[\"islendi\"].get(\"SN-P2\")==\"$(BO ham/defter/SN-P2.json)\",c[\"islendi\"]"' "kapatilan notun ozeti canli belgede, belge ozetiyle ayni (sayfa bununla temizler)"
# iskelet sosyal defter uretilir, uyarisiz
cp $KOK/plugins/defter/skills/sosyal/ornek-sosyal.json docs/defterler/veri/sosyal-ornek.json
o=$($G docs/defterler/veri/sosyal-ornek.json docs/defterler/sosyal-ornek.html --yayin 2>&1)
ok '[[ "$o" == *"yazildi"* && "$o" != *"uyari"* && "$o" != *"HATA"* ]] && grep -q "Paylaşım planı" docs/defterler/sosyal-ornek.html' "sosyal iskeleti uyarisiz uretilir: $(echo "$o" | head -1 | cut -c1-120)"
# durum: gecerli deger yazilir, gecersizi reddedilir
$G sahne $J P2 durum hazir >/dev/null; o=$($G sahne $J P2 durum bitti 2>&1)
ok 'python3 -c "import json;s=json.load(open(\"$J\"))[\"senaryo\"][\"bolumler\"][0][\"sahneler\"][1];assert s[\"durum\"]==\"hazir\"" && [[ "$o" == *"taslak, onay, hazir"* ]]' "sahne durum gecerli degeri yazar, gecersizi reddeder"
# onay: kullanicinin onayi oku'da gorunur, durum hazirsa gorunmez
echo '{"onay":"2026-12-14T12:30:00Z","updatedAt":"2026-12-14T12:30:00Z"}' > ham/defter/SN-P1.json
o=$($G oku $J --cevap ham 2>&1); ok '[[ "$o" == *"SAHNE   P1"*"onay: metin onaylandi -> sahne P1 durum hazir"* ]]' "onay oku'da isle satiriyla gelir"
$G sahne $J P1 durum hazir >/dev/null; o=$($G oku $J --cevap ham 2>&1); ok '[[ "$o" != *"onay: metin"* ]]' "durum hazir olunca onay yeniden gelmez"
$G sahne $J P1 durum onay >/dev/null
# slotu olmayan satir uyarilir
$G sahne-ekle $J 1 P5 "Fazla" >/dev/null; o=$($G $J docs/defterler/sosyal.html --yayin --ayrinti 2>&1)
ok '[[ "$o" == *"Hafta 1: 1 satirin slotu (tarihi) yok"* ]]' "slotu olmayan satir uyarilir"
python3 - $J <<'P'
import json,sys;p=sys.argv[1];v=json.load(open(p));b=v["senaryo"]["bolumler"][0];b["sahneler"]=[x for x in b["sahneler"] if x["id"]!="P5"];json.dump(v,open(p,"w"),ensure_ascii=False)
P
# paylasim: zamanlayiciya gidecek metin (etiketler eklenir, tekrar yok) ve slot tarihi
o=$($G paylasim $J P1)
ok 'python3 -c "import json,sys;d=json.loads(sys.argv[1]);assert d[\"metin\"]==\"Merhaba\n\n#atolye #el\" and d[\"tarih\"]==\"2026-12-22T19:00\",d" "$o"' "paylasim komutu metni etiketlerle ve ISO tarihle verir"
ok 'python3 -c "import json,sys;d=json.loads(sys.argv[1]);assert d[\"kanallar\"]=={\"ana\":\"Merhaba\n\n#atolye #el\",\"Threads\":\"Kısa threads\n\n#atolye #el\"},d[\"kanallar\"]" "$o"' "paylasim kanal basina metni verir"
echo '{"title":"Fikir: Yılbaşı çekilişi","body":"","from":"kullanici","fikir":"Hafta 1","updatedAt":"2026-12-14T13:00:00Z"}' > ham/defter/UG-fk1.json
o=$($G oku $J --cevap ham 2>&1); ok '[[ "$o" == *"SENDEN  UG-fk1 Fikir: Yılbaşı çekilişi -> fikir (Hafta 1): sahne-ekle"* ]]' "fikir oku'da bolumuyle ve ne yapilacagiyla gelir"
rm -f ham/defter/UG-fk1.json
ok 'grep -q "\"tarihler\":\[\"2026-12-22T19:00\",\"2026-12-23T19:00\"\]" docs/defterler/sosyal.html' "sayfaya slot tarihleri gider (kaynaga yazilmaz)"
ok '! grep -q tarihler $J' "kaynakta tarihler alani yok"
# plan olmayan senaryo eskisi gibi: fountain ve 'Senaryo 0.1' sekmesi
python3 - $J <<'E'
import json,sys;p=sys.argv[1];v=json.load(open(p));v["id"]="film";v["senaryo"].pop("tur");v["senaryo"].pop("sekme");json.dump(v,open(p.replace("sosyal","film"),"w"),ensure_ascii=False)
E
$G docs/defterler/veri/film.json docs/defterler/film.html --yayin >/dev/null 2>&1
ok '[[ -f docs/defterler/ekler/film/senaryo-0.1.fountain ]] && grep -q "\"ad\":\"Senaryo 0.1\"" docs/defterler/film.html && ! grep -q "\"senaryo\"" docs/defterler/veri/.merkez/film/canli.json' "plan olmayan senaryo degismedi (fountain, sekme adi, canlida senaryo yok)"
if [[ -n "$PW" ]]; then
  $G $J docs/defterler/sosyal-tek.html --tek >/dev/null 2>&1
  CH=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
  python3 - $J <<'P'
import json,sys;p=sys.argv[1];v=json.load(open(p));v["id"]="sosyal2";l=v["senaryo"]["bolumler"][0]["sahneler"]
for x in l: x["durum"]="onay"; x.setdefault("alanlar",{})["Metin"]="Taslak metin"
l[0]["kareler"]=[{"url":"ekler/s/kare.png","ad":"Kare"}]; l[0]["etiket"]="Instagram · Tekli"
l[1]["etiket"]="Reels"; l[1]["alanlar"]["Metin"]="Bu reels açıklaması akışta ilk elli beş karakterden sonra kesilir, devamı soluk görünür."
json.dump(v,open(p.replace("sosyal.json","sosyal2.json"),"w"),ensure_ascii=False)
P
  mkdir -p docs/defterler/ekler/s && python3 -c "
import struct,zlib
w=h=120;ham=b''.join(b'\x00'+bytes((200,120,80))*w for _ in range(h))
par=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
open('docs/defterler/ekler/s/kare.png','wb').write(b'\x89PNG\r\n\x1a\n'+par(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+par(b'IDAT',zlib.compress(ham))+par(b'IEND',b''))"
  $G docs/defterler/veri/sosyal2.json docs/defterler/sosyal2-tek.html --tek >/dev/null 2>&1
  (cd $PW && node "$H0/test-plan-sayfa.cjs" $PW $CH $D/docs/defterler/sosyal-tek.html $D/docs/defterler/sosyal2-tek.html 2>&1 | tail -1) > r.json
  R=$D/r.json; py(){ python3 -c "import json;r=json.load(open('$R'));$1" 2>/dev/null; }
  ok 'py "assert r[\"gsekme\"]==\"Paylaşım planı\""' "sayfada sekme adi"
  ok 'py "assert r[\"gilk\"]==\"P1@Salı 22 Aralık · 19:00 | P2@Çarşamba 23 Aralık · 19:00\" and r[\"getiket\"]"' "satirlar slot etiketi ve hapla cizilir"
  ok 'py "assert r[\"tasindi\"]==\"P2@Salı 22 Aralık · 19:00 | P1@Çarşamba 23 Aralık · 19:00\" and r[\"siraDb\"]==json.dumps([[\"P2\",\"P1\"]],separators=(\",\",\":\"))"' "tasininca slot yerinde kalir (tarih degisir), sira ajana gider"
  ok 'py "assert r[\"acik\"] and r[\"yenidenAcik\"]"' "okla acilir, yenilenince acik kalir"
  ok 'py "assert r[\"notDb\"]==\"kapak daha sade\" and r[\"notIsaret\"]"' "not kaydedilir, satirda isaret"
  ok 'py "assert r[\"temizlendi\"]==\"\" and r[\"doc2\"][\"not\"]==\"\" and r[\"doc2\"][\"temizlendi\"]==r[\"doc2\"][\"eski\"] and r[\"doc2\"][\"islenmedi\"] is False"' "islenen not yayinsiz temizlenir, belge islenmis isaretlenir"
  ok 'py "assert \"Kapak sadeleşti\" in r[\"yanit\"] and r[\"ayniSayfa\"]"' "yanit canli belgeyle gelir, sayfa yenilenmez"
  ok 'py "assert r[\"doc3\"][\"not\"]==\"bir de renk\" and r[\"doc3\"][\"temizlendi\"] is None and r[\"doc3\"][\"islenmedi\"] is True"' "yeniden yazilinca isaret duser, ajana gider"
  ok 'py "assert r[\"dTam\"]==[[False,\"P1\",\"1 / 2\"],[True,\"P1\",\"1 / 2\"],True,[True,\"P2\",\"2 / 2\"],[False,\"P2\",\"2 / 2\"],\"P2\"],r[\"dTam\"]"' "telefonda satira dokununca paylasim tam ekran; gezilir, kapaninca odak satirda"
  python3 -c "import json;json.dump(json.load(open('$R'))['docTam'],open('$D/doc.json','w'),ensure_ascii=False)" 2>/dev/null
  ok '[[ "$(BO $D/doc.json)" == "$(py "print(r[\"docTam\"][\"ozet\"])")" ]]' "sayfanin belge ozeti uretecinkiyle ayni (Turkce harfli not)"
  ok 'py "assert r[\"durumIlk\"]==\"Onay bekliyor\" and r[\"sayac\"].startswith(\"20 / 2.200 (Instagram)\") and r[\"etiketSay\"]==\"2 etiket / 5\" and r[\"blok\"]==\"Merhaba\n\n#atolye #el\" and r[\"kopyaBtn\"]==\"Kopyala\" and not r[\"etiketSatiri\"]"' "durum hapi, metin sayaci ve etiket sayisi"
  ok 'py "assert r[\"kopya\"].startswith(\"kopyalandı: Merhaba\") and \"#atolye #el\" in r[\"kopya\"]"' "Kopyala metni etiketleriyle kopyalar"
  ok 'py "assert r[\"gzaman\"]==\"P1:Bugün+onay yok P2:Yarın\",r[\"gzaman\"]"' "bugun ve yarin vurgulu; yaklasan onaysiz paylasim uyarir"
  ok 'py "assert r[\"sonraZaman\"].count(\"gecti\")==2,r[\"sonraZaman\"]"' "gecen paylasimlar soluk"
  ok 'py "assert r[\"izgara\"]==r[\"izgaraBek\"] and r[\"izgaraListeYok\"] and r[\"hucreActi\"]"' "izgara: en yeni sol ustte, kareye dokununca listede acilir"
  ok 'py "assert r[\"onayDb\"] and r[\"onayHap\"]==\"Onayladın\" and r[\"onayBtn\"]==\"Onaylandı\" and r[\"geriDb\"] is False"' "Onayla belgeye yazilir, hap degisir, geri alinir"
  ok 'py "assert r[\"kesik\"]==\"akışta burada kesilir|\" and 33<=r[\"kesikYazi\"]<=55 and r[\"kesikSon\"]",r' "Reels metninde akista gorunen ilk 55 karakter kelime arasinda ayrilir; yazi yerine ince cizgi"
  ok 'py "assert r[\"kanallar\"]==\"Instagram,Threads\" and r[\"thBlok\"]==\"Kısa threads\n\n#atolye #el\" and \"/ 500 (Threads)\" in r[\"thSayac\"] and \"Kısa threads\" in r[\"thKopya\"]",r' "kanal sekmesi: metin, sinir ve kopya kanala gore"
  ok 'py "assert r[\"oran\"]==\"1 görsel 3:4 ya da 4:5 değil (1:1); paylaşırken kırpılır\",r[\"oran\"]"' "orani uymayan gorsel satirda yazilir"
  ok 'py "assert r[\"fikirDb\"]==[\"Fikir: Yılbaşı çekilişi\",\"Hafta 1\"] and \"Yılbaşı çekilişi\" in r[\"fikirListe\"]",r' "fikir kutusu: bolume bagli fikir ajana gider, listede bekler"
  ok 'py "import re;m=re.search(r\"(\\d+) cevap\\).*\\+(\\d+) cevap daha\",r[\"planHaber\"][0]);assert m and int(m[1])>=int(m[2])>=2 and r[\"planHaber\"][1],r[\"planHaber\"]"' "yalniz plan onayi varken Gonder sayiyi soyler, sonra kaybolur"
  ok 'py "assert r[\"haftaBtn\"]==\"Hepsini onayla (2)\" and r[\"haftaOnay\"]==[True,True] and r[\"haftaHap\"]==\"Onayladın,Onayladın\" and not r[\"haftaBtnSonra\"]",r' "Hepsini onayla bolumdeki bekleyen metinleri onaylar"
  ok 'py "assert not r[\"gHata\"] and not r[\"dHata\"]"' "sayfa hatasi yok"
fi
echo "plan: $gec geçti, $kal kaldı"
