#!/bin/bash
# Defter ölçümü: aynı sabit defterle yapı (ajan tarafı) ve arayüz (sayfa) sayıları. Geliştirmeden önce ve sonra
# çalıştırılır, karsilastir.py iki sonucu yan yana koyar. Model çağrısı yok, ücretsiz.
# Zaman (ms) makinenin o anki yüküne göre oynar: iki sürümü karşılaştırırken ikisini art arda, aynı koşulda ölç; bayt ve sayılar kararlıdır.
# Kullanım: bash olc.sh <playwright-core klasörü> <çıktı.json> [beceri klasörü]
T=${1:?playwright-core klasoru}; CIK=$(realpath -m ${2:?cikti json}); B=${3:-$(cd "$(dirname "$0")/../../plugins/defter/skills/karar" && pwd)}
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); cd $D; git init -q; mkdir -p docs/defterler/veri; echo '{"ad":"U"}' > docs/defterler/ayar.json
G="python3 $B/defter-yap.py"; V=docs/defterler/veri/o.json
echo '{"id":"o","title":"Ölçüm; sabit defter","agent":"a","date":"2026-12-21","purpose":"Kırk kararlık sabit defter: dört konu, iki rapor, dört görev, iki bilgi.","url":"https://claude.ai/artifact/olcum","items":[]}' > $V
python3 "$H0/fikstur.py" tur > tur-ac.txt; python3 "$H0/fikstur.py" kapat > tur-kapat.txt; python3 "$H0/fikstur.py" cevap ham
ms(){ python3 -c "import time;print(int(time.time()*1000))"; }
t0=$(ms); $G tur $V < tur-ac.txt > o-ac.txt 2>&1; t1=$(ms)
$G $V docs/defterler/o.html --yayin > o-yayin.txt 2>&1; t2=$(ms)
$G $V docs/defterler/o-tek.html --tek > /dev/null 2>&1
$G oku $V --cevap ham > o-oku.txt 2>&1; t3=$(ms)
$G tur $V < tur-kapat.txt > o-kapat.txt 2>&1; t4=$(ms)
CANLI=$(ls docs/defterler/veri/.merkez/o/canli.json)
JS=$(ls docs/defterler/defter-*.js | head -1); CSS=$(ls docs/defterler/defter-*.css | head -1)
YT=$($G yardim tur 2>&1 | wc -c)
SAYFA=$(cd $T && node "$H0/olc-sayfa.cjs" $T ${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)} $D/docs/defterler/o-tek.html 2>&1 | tail -1)
python3 - "$CIK" <<P
import json,sys,os
b=lambda p:os.path.getsize(p)
r={"yapi":{
 "SKILL.md bayt":b("$B/SKILL.md"),"AYRINTI.md bayt":b("$B/AYRINTI.md"),"yardim tur çıktısı bayt":$YT,
 "tur açılış çıktısı bayt":b("o-ac.txt"),"tur açılış ms":$t1-$t0,
 "yayın ms":$t2-$t1,"ince sayfa bayt":b("docs/defterler/o.html"),"sayfa kodu (js) bayt":b("$JS"),"stil (css) bayt":b("$CSS"),
 "oku çıktısı bayt (40 cevap)":b("o-oku.txt"),"oku ms":$t3-$t2,
 "tur kapatma çıktısı bayt (40)":b("o-kapat.txt"),"tur kapatma ms":$t4-$t3,"canlı belge bayt":b("$CANLI")},
 "arayuz":json.loads('''$SAYFA''')}
json.dump(r,open(sys.argv[1],"w"),ensure_ascii=False,indent=1);print("yazildi",sys.argv[1])
P
