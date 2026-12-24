#!/bin/bash
# Bütün sınamalar; birbirine bağlı olmayanlar aynı anda koşar, ölçüm en sonda tek başına (süre ölçer).
# Kullanım: bash sinama/hepsi.sh <playwright-core kurulu klasör> [chrome yolu]     IS=4 aynı anda koşan iş sayısı
# Örnek klasör: npm i playwright-core (tarayıcı indirmeden); CHROME verilmezse /opt/pw-browsers altındaki chromium aranır.
B=$(cd "$(dirname "$0")" && pwd); PW=$(cd "${1:?playwright-core kurulu klasor}" && pwd)
export CHROME=${2:-${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}}
S=$(mktemp -d); O=$(mktemp -d); bash $B/v70/kur.sh $S   # sayfa sınamaları (70, 71) bu siteyi paylaşır
{ echo "test70 cd $PW && GENISLIK=1280 node $B/v70/test70.js $S $PW"; echo "test70-390 cd $PW && GENISLIK=390 node $B/v70/test70.js $S $PW"
  echo "test71 cd $PW && node $B/v70/test71.js $S $PW"; echo "plan bash $B/test-plan.sh $PW"
  for t in 73 72 74 75 76 sade telefon yakinlas; do echo "$t bash $B/test-$t.sh $PW"; done; echo "grup bash $B/v70/test-grup.sh $PW"
  for t in v70/test-uretec70 test-oku test-senaryo test-goc v70/test-tur70 v70/test-mesaj70 v70/test-sahne70; do echo "$(basename $t) bash $B/$t.sh"; done
} | O=$O env -u S xargs -P ${IS:-4} -d '\n' -I{} bash -c 'x="{}"; bash -c "${x#* }" > $O/${x%% *}.txt 2>&1'
bash $B/test-olcum.sh $PW > $O/olcum.txt 2>&1
kal=0
for f in $O/*.txt; do s=$(tail -n1 $f); echo "$s"; case "$s" in *" 0 kaldı"*) ;; *) kal=1; grep -h "^KALDI\|Error" $f | head -12 | sed 's/^/   /';; esac; done
[ $kal = 0 ] && echo "HEPSİ GEÇTİ: $(tail -qn1 $O/*.txt | sed 's/.*: *\([0-9]*\) geçti.*/\1/' | awk '{s+=$1} END{print s}') sınama" || { echo "KALAN VAR ($O)"; exit 1; }
