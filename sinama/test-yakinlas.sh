#!/bin/bash
# Telefonda yakinlastirma (gorunteleyici ve kartlar). Kullanim: bash test-yakinlas.sh <playwright-core kurulu klasor>
KOK=$(cd "$(dirname "$0")/.." && pwd); G="python3 $KOK/plugins/defter/skills/karar/defter-yap.py"; H0=$(cd "$(dirname "$0")" && pwd)/v70
PW=${1:?playwright-core kurulu klasor}; D=$(mktemp -d) && cd "$D" || exit 1
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
mkdir -p docs/defterler/veri docs/defterler/ekler/y
python3 - <<'E'
import json, struct, zlib
def png(w, h):
    satir = lambda y: b"\x00" + b"".join(bytes(((x * 7) % 256, (y * 5) % 256, 120)) for x in range(w))
    ham = b"".join(satir(y) for y in range(h))
    par = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + par(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + par(b"IDAT", zlib.compress(ham)) + par(b"IEND", b"")
open("docs/defterler/ekler/y/foto.png", "wb").write(png(300, 400))
v = {"id": "y", "title": "Yakınlaştırma", "agent": "a", "date": "2026-12-14", "purpose": "p",
     "items": [{"id": "K1", "priority": 2, "type": "design", "title": "✎ Hangisi?", "why": "w", "options": [{"v": "a", "t": "A"}, {"v": "b", "t": "B"}],
                "recv": "a", "rec": "A", "ekler": [{"url": "ekler/y/foto.png", "ad": "Foto"}]}]
     + [{"id": "B%d" % i, "priority": 3, "type": "info", "title": "ⓘ Bilgi %d" % i, "why": "Uzun sayfa için. " * 8} for i in range(1, 13)]}
json.dump(v, open("docs/defterler/veri/y.json", "w"), ensure_ascii=False)
E
$G docs/defterler/veri/y.json docs/defterler/y.html --tek >/dev/null 2>&1
# yayindaki iskelet gibi: telefon gorunumu icin viewport (artifact sarmalayicisi ekler)
python3 -c "p='docs/defterler/y.html';h=open(p,encoding='utf-8').read();open(p,'w',encoding='utf-8').write('<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">'+h)"
CH=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
(cd $PW && node "$H0/test-yakinlas.cjs" $PW $CH $D/docs/defterler/y.html 2>&1 | tail -1) > r.json
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1" 2>/dev/null; }
ok 'py "assert \"pinch-zoom\" in r[\"kart\"]"' "kartlarda sayfa yakinlastirmasi serbest (geri kucultulebilir)"
ok 'py "assert r[\"acik\"] and r[\"tuval\"]==\"pan-x pan-y\""' "goruntuleyicide sayfa yakinlasmaz, kaydirma serbest"
ok 'py "assert r[\"z1\"]!=r[\"z0\"] and int(r[\"z1\"].rstrip(\"%\"))>int(r[\"z0\"].rstrip(\"%\")),r"' "iki parmak gorseli buyutur"
ok 'py "assert r[\"sayfaOlcek\"]==1,r"' "sayfa olcegi 1 kalir"
ok 'py "assert abs(r[\"haberOrta\"]-195)<3 and r[\"altBosluk\"]>=72,r"' "telefonda haber dugmesi altta ortada; sayfa sonu altinda kalmaz"
ok 'py "assert r[\"kaydirGizli\"] and not r[\"durGizli\"],r"' "asagi kaydirirken gizlenir, durunca geri gelir"
ok 'py "assert not r[\"hata\"]"' "sayfa hatasi yok"
echo "yakinlas: $gec geçti, $kal kaldı"
