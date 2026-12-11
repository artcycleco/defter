#!/bin/bash
KOK=$(cd "$(dirname "$0")/../.." && pwd); S=${S:-$(mktemp -d)}; mkdir -p $S/v70
# 70: haber mesaji cozucu: #h blogu sonda olmasa da, hic olmasa da cevaplar ayri ayri cikar
G=$KOK/plugins/defter/skills/karar/defter-yap.py; gec=0; kal=0
ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
coz(){ python3 -c "
import importlib.util,sys,json
sp=importlib.util.spec_from_file_location('dy','$G'); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
r=m.haber_coz(sys.argv[1]); print(len(r['cevap']), r['ek'][:20])" "$1"; }
M='Defteri doldurdum (f, 3 cevap): K1 ✓ Belgesel, not: kısa. · K2 ✓ b · T1 ? adım 3: kredi bitti'
H=' #h K1=5465b825 K2=a1221a08 T1=93c964c2'
ok '[ "$(coz "$M$H")" = "3 " ]' "blok sonda: 3 cevap"
ok '[ "$(coz "$M$H Bir de logo")" = "3 Bir de logo" ]' "blok ortada, arkasinda not: 3 cevap ve ek not"
ok '[ "$(coz "$M")" = "3 " ]' "blok yok: madde numarasindan 3 cevap"
N=$(printf 'Defteri doldurdum (f, 2 cevap): K1 ✓ a, not: iki\nsatir · K2 ✓ b #h K1=5465b825 K2=a1221a08')
ok '[ "$(coz "$N")" = "2 " ]' "satir sonlu not: 2 cevap"
echo "mesaj70: $gec geçti, $kal kaldı"
