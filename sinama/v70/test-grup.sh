#!/bin/bash
KOK=$(cd "$(dirname "$0")/../.." && pwd); S=${S:-$(mktemp -d)}; mkdir -p $S/v70
# Konu gruplari ve okuma sirasi (Atolye D149-D152). Calistir: bash test-grup.sh <playwright-core node_modules klasorunun ustu> [beceri klasoru]
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../../plugins/defter/skills/karar" && pwd)}; G="python3 $B/defter-yap.py"
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri; cd $D; echo '{"ad":"U"}' > docs/defterler/ayar.json
echo '{"id":"g","title":"Grup","ayarlar":{"ikiSutun":false},"agent":"a","date":"2026-12-08","purpose":"p","items":[]}' > docs/defterler/veri/g.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
o=$($G tur docs/defterler/veri/g.json <<'S' 2>&1
@ donanim Donanım [donanim]
+ K1 d Hangi kart? | A* | B | Yapma
  ? Teste bağlı.
  önce: R1
+ R1 r Bellek testi
  > Geçti.
@ kod Kod [kod]
+ K2 d Sürüm? | 1.0* | 0.9 | Yapma
  ? Yayın için.
+ U1 g Sunucuya gir
  ? Dene.
  - Giriş yap => Panel
  => Ekran görüntüsü
@ -
+ K3 t Karar (ajan): Yedek açık
  ? Bilgi.
S
)
J=docs/defterler/veri/g.json
ok 'python3 -c "import json;v=json.load(open(\"$J\"));assert [k[\"id\"] for k in v[\"konular\"]]==[\"donanim\",\"kod\"] and v[\"konular\"][0][\"ikon\"]==\"donanim\""' "'@' konu tanimlar (ad, ikon)"
ok 'python3 -c "import json;v=json.load(open(\"$J\"));m={i[\"id\"]:i for i in v[\"items\"]};assert m[\"K1\"][\"konu\"]==\"donanim\" and m[\"U1\"][\"konu\"]==\"kod\" and \"konu\" not in m[\"K3\"]"' "'+' maddeler aktif konuya girer, '@ -' bitirir"
ok 'python3 -c "import json;v=json.load(open(\"$J\"));m={i[\"id\"]:i for i in v[\"items\"]};assert m[\"K1\"][\"once\"]==[\"R1\"]"' "'önce:' okuma sirasini yazar"
o2=$($G tur $J <<'S' 2>&1
@ x Yanlış [roket]
S
); ok '[[ "$o2" == *"ikon"*"yok"* ]]' "tanimsiz ikon reddedilir"
o3=$($G tur $J <<'S' 2>&1
+ K9 d Soru? | a* | b | Yapma
  ? x.
  önce: Z9
S
); ok '[[ "$o3" == *"K9: once Z9 yok"* ]]' "olmayan maddeye 'önce' uyarilir"
$G tur $J >/dev/null 2>&1 <<'S'
- K9 gereksiz
S
$G $J docs/defterler/g.html --tek >/dev/null 2>&1
C=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)
R=$(cd $T && node "$H0/test-grup-sayfa.cjs" $T $C $D/docs/defterler/g.html 2>&1 | tail -1); echo "$R" > $D/r.json
ok 'python3 -c "import json;r=json.load(open(\"$D/r.json\"));assert r[\"ilk\"]==\"#_gorev #donanim R1 K1 #kod K2 #_diger K3\",r[\"ilk\"]"' "gorevler ustte ve kapali; grup icinde once okunacak (R1 K1'den once)"
ok 'python3 -c "import json;r=json.load(open(\"$D/r.json\"));assert r[\"say\"]==\"1 görev\" and r[\"svg\"]==4 and r[\"ozet\"]"' "gorev sayisi '1 görev'; kapaliyken kisa liste; her ayiricida ikon (emoji degil)"
ok 'python3 -c "import json;r=json.load(open(\"$D/r.json\"));assert r[\"gorevAcik\"].startswith(\"#_gorev U1 #donanim\")"' "gorevler grubu acilir"
ok 'python3 -c "import json;r=json.load(open(\"$D/r.json\"));assert \"#donanim #kod\" in r[\"yenile\"]"' "kapatilan grup sayfa yenilenince kapali kalir"
ok 'python3 -c "import json;r=json.load(open(\"$D/r.json\"));assert r[\"kume\"] and not r[\"once\"] and not r[\"emoji\"] and not r[\"hata\"]"' "rapora bagli karar raporun ardinda kume; tekrar eden 'Önce oku' yok; emoji yok; sayfa hatasi yok"
echo "grup: $gec geçti, $kal kaldı"
