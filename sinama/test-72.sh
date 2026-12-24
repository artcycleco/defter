#!/bin/bash
# Surum 72: sade kart, sayfa siralar, oneri seridi, gorsel ekrani ikonlari ve silgi, ice-al canli, grup kodu korumasi, gorev kontrolu.
# Calistir: bash test-72.sh <playwright-core kurulu klasor> [beceri klasoru]
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../plugins/defter/skills/karar" && pwd)}; G="python3 $B/defter-yap.py"
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri; cd $D; git init -q; echo '{"ad":"U"}' > docs/defterler/ayar.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
J=docs/defterler/veri/s.json
echo '{"id":"s","kisaEsik":15,"title":"Sade","agent":"a","date":"2026-12-20","purpose":"p","url":"https://claude.ai/artifact/s","items":[]}' > $J
$G tur $J >/dev/null 2>&1 <<'S'
+ R1 r Rapor
  > Bulgu.
+ K1 d Renk? | Mavi* | Kırmızı | Yapma
  ? Neden.
  önce: R1
+ K2 d Boy? | Büyük* | Küçük | Yapma
  ? Neden.
  önce: R1
+ K3 d!! Ad? | Ada* | Bade | Yapma
  ? Neden.
+ U1 g Uzun iş
  - a => b
  => c
+ U2 g! Acil iş
  - a => b
  => c
+ U3 g Terminli iş
  - a => b
  => c
  kontrol: depo arşivli mi
S
$G tur $J >/dev/null 2>&1 <<'S'
~ U3 due=2026-12-22
S
cp $H0/../plugins/defter/icon.png docs/defterler/a.png 2>/dev/null || python3 -c "
import base64;open('docs/defterler/a.png','wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))"
cp docs/defterler/a.png docs/defterler/b.png
$G tur $J >/dev/null 2>&1 <<'S'
~ K2 ekler=[{"url":"a.png","ad":"A"},{"url":"b.png","ad":"B"}]
S
ok 'python3 -c "import json;v=json.load(open(\"$J\"));m={i[\"id\"]:i for i in v[\"items\"]};assert m[\"U3\"][\"kontrol\"]==\"depo arşivli mi\""' "'kontrol:' satiri goreve yazilir"
o=$($G tur $J 2>&1 <<'S'
@ kod Kod [kod]
S
); o=$($G tur $J 2>&1 <<'S'
@ kod Başka
+ K9 d X? | a* | b
S
); ok '[[ "$o" == *"bu kod zaten"* ]] && ! grep -q K9 $J' "ayni grup kodu baska adla yazilirsa tur durur"
$G tur $J >/dev/null 2>&1 <<'S'
@ kod =Kod ve yayın
S
ok 'grep -q "Kod ve yayın" $J' "'@ kod =Yeni ad' grup adini degistirir"
mkdir -p ham/cevap; echo '{"done":true,"doneAt":"2026-12-20T10:00:00Z","islenmedi":true,"ozet":"q1","q":"Terminli iş","steps":[true]}' > ham/cevap/U3.json
o=$($G oku $J --cevap ham 2>&1); ok '[[ "$o" == *"KONTROL U3 depo arşivli mi"* ]]' "bitti denen kontrollu gorevde oku KONTROL basar"
# ice-al: kaynak kaybolunca canli belgeyle geri kurulur
$G $J docs/defterler/s.html --yayin >/dev/null 2>&1
$G tur $J >/dev/null 2>&1 <<'S'
+ K4 d Yeni? | Evet* | Hayır
S
cp docs/defterler/veri/.merkez/s/canli.json canli.json
python3 - <<'P'
import json;c=json.load(open('canli.json'));c['islendi']={'K1':'abcd1234'};json.dump(c,open('canli.json','w'))
P
mv $J kayip.json; mv docs/defterler/veri/.merkez yedek-merkez
o=$($G ice-al docs/defterler/s.html $J canli.json 2>&1)
ok 'python3 -c "import json;v=json.load(open(\"$J\"));assert \"K4\" in [m[\"id\"] for m in v[\"items\"]] and v[\"islendi\"]=={\"K1\":\"abcd1234\"}"' "ice-al canli ile son maddeyi ve islendi kaydini geri kurar"
o=$($G tur $J 2>&1 <<'S'
= K4 tamam
S
); ok '[[ "$o" != *"taban yok"* && -f docs/defterler/veri/.merkez/s/taban.json ]]' "ice-al sonrasi tur tam yayin istemez (taban kuruldu)"
mv kayip.json $J; rm -rf -- docs/defterler/veri/.merkez; mv yedek-merkez docs/defterler/veri/.merkez
$G $J docs/defterler/s.html --tek >/dev/null 2>&1
C=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
R=$(cd $T && node "$H0/v72/test72-sayfa.cjs" $T $C $D/docs/defterler/s.html 2>&1 | tail -1); echo "$R" > $D/r.json
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1"; }
ok 'py "assert r[\"sira\"]==\"U2 U3 U1 R1 K1 K2 K3 K4\",r[\"sira\"]"' "siralama: rapor ve bagli kararlari tek kume, sonra digerleri"
ok 'py "assert r[\"gorevSira\"]==\"U2 U3 U1\",r[\"gorevSira\"]"' "gorevler: acil, sonra terminli, sonra digerleri"
ok 'py "assert r[\"say\"]==\"3\" and not r[\"dugme\"],r"' "uc goreve kadar grup kapanmaz, hepsi gorunur"
ok 'py "assert r[\"kume\"]==[True,True] and not r[\"onceOku\"]"' "kumedeki kararda 'Önce oku' tekrari yok"
ok 'py "assert not r[\"recSerit\"] and not r[\"hayir\"] and r[\"hizliNot\"]==0,r"' "karar kartinda Önerim seridi ve Hayır yok; hazir not kendiliginden cikmaz"
ok 'py "assert r[\"pill\"]==[\"Acil\",\"22 Ara · geçti\"] or (len(r[\"pill\"])==2 and r[\"pill\"][0]==\"Acil\"),r[\"pill\"]"' "kart basliginda etiket yalniz gerekince"
ok 'py "assert r[\"serit\"]==4 and r[\"seritBitti\"]==4"' "Önerilerle bitir seridi 4 karari onerisiyle tamamlar"
ok 'py "assert r[\"hepsi\"]==\"2\""' "iki gorselli kartta hepsini indir"
ok 'py "assert r[\"ikon\"] and not r[\"kaydetBtn\"] and r[\"kapatYazi\"]==0"' "gorsel ekrani: ikon serit, Şimdi kaydet ve yazili Kapat yok"
ok 'py "assert r[\"silgi\"]==[1,0,1]"' "silgi dokunulan cizgiyi siler; geri al silmeyi geri getirir"
ok 'py "assert r[\"uzanti\"]==\"Kapak.png\""' "uzantisiz gorsel turunden uzanti alir"
ok 'py "assert r[\"paletAcik\"] and r[\"palet\"]==[\"#2F7BFF\",True]",r' "+ ile kalem paleti acilir; secilen renk hizli seride gecer, panel kapanir"
ok 'py "assert r[\"raporHayir\"]==0"' "raporda Hayır dugmesi yok"
ok 'py "assert r[\"ipad\"][0]==\"fixed\" and r[\"ipad\"][1]<=760",r[\"ipad\"]' "iPad dikeyde mobil duzen, icerik okunur genislikte"
ok 'py "assert not r[\"hata\"],r[\"hata\"]"' "sayfa hatasi yok"
# gruplamasiz defter: kume en ondeki uyesinin yerinde; sona atilan kumeden cikar; riskli karar seride girmez
U=docs/defterler/veri/u.json
echo '{"id":"u","kisaEsik":15,"title":"Tek","agent":"a","date":"2026-12-20","purpose":"p","items":[]}' > $U
$G tur $U >/dev/null 2>&1 <<'S'
+ K6 d!! Orta? | a* | b | Yapma
  ? x.
+ R2 r Rapor
  > Bulgu.
+ K5 d! Acil? | a* | b | Yapma
  ? x.
  önce: R2
+ K7 d Sonra? | a* | b | Yapma
  ? x.
  önce: R2
+ K8 d Riskli? | a* | b | Yapma
  ? x.
@ yeni =Yeni grup
S
$G tur $U >/dev/null 2>&1 <<'S'
~ K8 risk=donulmez
S
ok 'python3 -c "import json;v=json.load(open(\"$U\"));assert v[\"konular\"][0][\"ad\"]==\"Yeni grup\""' "yeni grup kodunda '=' ada girmez"
$G $U docs/defterler/u.html --tek >/dev/null 2>&1
R2=$(cd $T && node "$H0/v72/test72-tek.cjs" $T $C $D/docs/defterler/u.html 2>&1 | tail -1); echo "$R2" > $D/r2.json
py2(){ python3 -c "import json;r=json.load(open('$D/r2.json'));$1"; }
ok 'py2 "assert r[\"ilk\"].startswith(\"R2 K5 K7\"),r[\"ilk\"]"' "gruplamasiz: acil karar raporuyla en ustte kume olur"
ok 'py2 "assert r[\"sonra\"].endswith(\"K7\") and r[\"kumeK7\"]==False,r"' "sona atilan karar kumeden cikar, sona gider"
ok 'py2 "assert \"Sonra?\" in r[\"serit\"] and \"Riskli\" not in r[\"serit\"] and \"Acil\" not in r[\"serit\"],r[\"serit\"]"' "riskli ve acil karar Önerilerle bitir seridine girmez"
# ice-al: taban farkli canli da islendi kaydini getirir
python3 - <<'P'
import json;c=json.load(open('canli.json'));c['taban']='baska';json.dump(c,open('canli2.json','w'))
P
mv $J kayip.json; o=$($G ice-al docs/defterler/s.html $J canli2.json 2>&1)
ok 'python3 -c "import json;v=json.load(open(\"$J\"));assert v[\"islendi\"]=={\"K1\":\"abcd1234\"}" && [[ "$o" == *"taban farkli"* ]]' "taban farkli canli: maddeler uygulanmaz, islendi kaydi gelir"
mv kayip.json $J
# dosya deposu: /_blob/ adresli ek tam yayin istemez, uretec hata vermez
o=$($G tur $J 2>&1 <<'S'
~ K3 ekler=[{"url":"/_blob/9f56d1fbf5c25385617604a9e982bc9a","ad":"Varlık","tur":"resim"}]
S
); ok '[[ "$o" != *"tam yayin gerekli"* ]] && $G $J docs/defterler/s2.html --tek >/dev/null 2>&1' "varlik adresli ek canli belgeyle gider, uretec kabul eder"
echo "72: $gec geçti, $kal kaldı"
