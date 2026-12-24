#!/bin/bash
# Sürüm 74 (D209-D218): kısa kart, tek ayak düğmesi, tek satır gerekçe, sahne canlı yazma, kalıp yardımı.
# Çalıştır: bash test-74.sh <playwright-core kurulu klasör> [beceri klasörü]
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../plugins/defter/skills/karar" && pwd)}; G="python3 $B/defter-yap.py"
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri; cd $D; git init -q; echo '{"ad":"U"}' > docs/defterler/ayar.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
madde(){ python3 - $1 $2 <<'P'
import sys,json
n=int(sys.argv[2]);uzun="Bu gerekçe kasıtlı olarak uzun yazıldı; tek satıra sığmaz ve kartta kırpılmış görünmesi gerekir. "*4
v={"id":sys.argv[1].split('/')[-1][:-5],"title":"T","agent":"a","date":"2026-12-24","purpose":"p","ayarlar":{"ikiSutun":False},
   "items":[{"id":"K%d"%i,"type":"design","priority":3,"title":"Karar %d"%i,"why":uzun,"options":["Bir","İki"],"rec":"Bir"} for i in range(1,n+1)]}
json.dump(v,open(sys.argv[1],'w'),ensure_ascii=False)
P
}
madde docs/defterler/veri/b.json 20; madde docs/defterler/veri/k.json 10
$G docs/defterler/veri/b.json docs/defterler/b.html --tek >/dev/null 2>&1; $G docs/defterler/veri/k.json docs/defterler/k.html --tek >/dev/null 2>&1
C=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
(cd $T && node "$H0/v74/test74-sayfa.cjs" $T $C $D/docs/defterler/b.html $D/docs/defterler/k.html 2>&1 | tail -1) > $D/r.json
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1" 2>&1 | tail -1 | grep -v "^$" >&2; [ ${PIPESTATUS[0]} -eq 0 ]; }
ok 'py "assert r[\"kisa\"]==20,r[\"kisa\"]"' "15'ten fazla maddede kartlar kisa (baslik satiri) gelir"
ok 'py "assert r[\"kisaSecimYok\"]"' "kisa kartta secenek ve not kutusu yok"
ok 'py "assert r[\"acildi\"] and r[\"kisaSonra\"]==19,r"' "kisa karta dokununca yalniz o kart acilir"
ok 'py "assert r[\"ayakHizliYok\"]"' "kart ayaginda hizli dugmeler yok"
ok 'py "assert len(r[\"ayakDugme\"])==1,r[\"ayakDugme\"]"' "kart ayaginda tek dugme (Tamamla)"
ok 'py "assert r[\"menudeSoru\"]"' "Soru sor ⋯ menusunde"
ok 'py "assert r[\"detailsWhyYok\"]"' "gerekce acilir kutu degil, satir"
ok 'py "assert r[\"whyKapali\"] and r[\"whyAcik\"],r"' "gerekce tek satir; dokununca tamami"
ok 'py "assert r[\"whyTek\"],r"' "kapali gerekce tam bir satir (24px hedef, ikinci satir sizmaz)"
ok 'py "assert r[\"whyEnter\"] and r[\"kartDurdu\"],r"' "gerekcede Enter kart tamamlamaz, gerekceyi kapatir"
ok 'py "assert r[\"odak\"] and r[\"okla\"],r"' "menu acilinca odak ilk dugmede, oklarla gezilir"
ok 'py "assert r[\"menuKapandi\"]"' "Soru sor tiklaninca menu kapanir"
ok 'py "assert r[\"whyAria\"] and r[\"menuOge\"],r"' "gerekce satiri dugme rolunde (aria-expanded), menu ogeleri menuitem"
ok 'py "assert r[\"klavyeAcar\"] and r[\"klavyeTamamlamaz\"],r"' "klavyede Enter kisa karti acar, cevapsiz tamamlamaz"
ok 'py "assert r[\"yazdirTam\"]==0 and r[\"yazdirSonra\"]>0,r"' "yazdirirken kartlar tam, sonra yine kisa"
ok 'py "assert r[\"topluKisa\"]==0 and r[\"topluKutu\"]>=20,r"' "toplu cevapta kisa kart yok, her kartta secim kutusu"
ok 'py "assert r[\"kucukKisa\"]==0 and r[\"kucukKart\"]==10,r"' "15 ve alti maddede kartlar tam"
ok 'py "assert not r[\"hata\"],r[\"hata\"]"' "sayfa hatasi yok"
# D217: senaryo sahne komutu canli belgeyi yazar
cat > docs/defterler/veri/f.json <<'J'
{"id":"f","title":"Film","agent":"a","date":"2026-12-24","purpose":"p","url":"https://claude.ai/artifact/abc","items":[],
"senaryo":{"tur":"film","surum":1,"bolumler":[{"ad":"B1","sahneler":[{"id":"S1","ad":"Mağara","sure":8,"alanlar":{"Görüntü":"karanlık"}},{"id":"S2","ad":"Çıkış","sure":5}]}]}}
J
$G docs/defterler/veri/f.json docs/defterler/f.html --yayin >/dev/null 2>&1
o=$($G sahne docs/defterler/veri/f.json S1 Görüntü "fener ışığı" 2>&1)
ok '[[ "$o" == *"yaz: ArtifactData set"*"canli"* ]]' "sahne komutu canli belge yazmasini basar (tam yayin yok)"
ok 'python3 -c "
import json;d=json.load(open(\"docs/defterler/veri/.merkez/f/canli.json\"));s=json.dumps(d,ensure_ascii=False)
assert \"senaryo\" in d and \"fener ışığı\" in s,s[:300]"' "film kipinde canli belge senaryo degisikligini tasir"
o=$($G sahne-sira docs/defterler/veri/f.json "S2,S1" 2>&1); ok '[[ "$o" == *"yaz: ArtifactData"* ]]' "sahne sirasi da canli yazilir"
# D218: yardim ve kural
ok 'grep -q "Yardımda yoksa kodu okuma" $B/SKILL.md' "SKILL: yardimda yoksa kodu okuma, sor"
ok '$G yardim Kalıplar 2>&1 | grep -q "@"' "yardim Kaliplar tur kaliplarini (@renk) gosterir"
ok '[ $(wc -c < $B/SKILL.md) -le 5632 ]' "SKILL.md boyut tavaninda"
echo "74: $gec geçti, $kal kaldı"
