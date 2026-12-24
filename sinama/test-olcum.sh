#!/bin/bash
# Ölçüm bekçisi (D214): sabit defterle ölçer, olcum/esik.json eşiklerini aşan ölçü sınamayı düşürür.
# Çalıştır: bash test-olcum.sh <playwright-core kurulu klasör> [beceri klasörü]
T=${1:?playwright-core kurulu klasor}; H0=$(cd "$(dirname "$0")" && pwd); O=$(mktemp -d)/olcum.json
bash "$H0/olcum/olc.sh" "$T" "$O" ${2:-} >/dev/null 2>&1
[ -s "$O" ] || { echo "olcum: 0 geçti, 1 kaldı (olc.sh sonuc yazmadi)"; exit 1; }
python3 - "$O" "$H0/olcum/esik.json" <<'P'
import json,sys
r=json.load(open(sys.argv[1]));e=json.load(open(sys.argv[2]));gec=kal=0
def bak(ad,v,s):
    global gec,kal
    if v is None or v>s: kal+=1;print("KALDI %s: %s > %s"%(ad,v,s))
    else: gec+=1;print("GEÇTİ %s: %s <= %s"%(ad,v,s))
for k,s in e["yapi"].items(): bak(k,r["yapi"].get(k),s)
for c,d in e["arayuz"].items():
    for k,s in d.items(): bak(c+": "+k,r["arayuz"].get(c,{}).get(k),s)
print("olcum: %d geçti, %d kaldı"%(gec,kal))
P
