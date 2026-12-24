#!/bin/bash
# Butun sinamalar. Kullanim: bash sinama/hepsi.sh <playwright-core kurulu klasor> [chrome yolu]
# Ornek klasor: npm i playwright-core (tarayici indirmeden); CHROME verilmezse /opt/pw-browsers altindaki chromium aranir.
B=$(cd "$(dirname "$0")" && pwd); PW=${1:?playwright-core kurulu klasor}
export CHROME=${2:-${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}}
S=$(mktemp -d)   # her betik kendi gecici klasorunu acar; sayfa sinamalari bunu paylasir
for t in test-oku.sh test-senaryo.sh test-goc.sh v70/test-uretec70.sh v70/test-tur70.sh v70/test-mesaj70.sh v70/test-sahne70.sh; do env -u S bash $B/$t 2>&1 | tail -1; done
bash $B/v70/kur.sh $S
(cd $PW && node $B/v70/test70.js $S $PW 2>&1 | tail -1; node $B/v70/test71.js $S $PW 2>&1 | tail -1)
bash $B/v70/test-grup.sh $PW 2>&1 | tail -1
env -u S bash $B/test-plan.sh $PW 2>&1 | tail -1
bash $B/test-yakinlas.sh $PW 2>&1 | tail -1
bash $B/test-72.sh $PW 2>&1 | tail -1
bash $B/test-73.sh $PW 2>&1 | tail -1
bash $B/test-olcum.sh $PW 2>&1 | tail -1
bash $B/test-74.sh $PW 2>&1 | tail -1
bash $B/test-75.sh $PW 2>&1 | tail -1
