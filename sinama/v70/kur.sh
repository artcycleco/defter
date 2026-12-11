#!/bin/bash
# Sayfa sinamalari icin deneme siteleri: d70 (taban gomulu), d70b (tabansiz: canli maddeler uygulanmaz). Kullanim: bash kur.sh <calisma klasoru>
# Siteler <calisma>/site altina yazilir ve localhost:8797'den sunulur (sunucu yoksa baslatilir; sabit baglanti uzerinden).
KOK=$(cd "$(dirname "$0")/../.." && pwd); S=${1:?calisma klasoru}; G=$KOK/plugins/defter/skills/karar/defter-yap.py
mkdir -p $S/site && cp "$(dirname "$0")/d70.json" $S/d70.json
for a in d70 d70b; do rm -rf $S/site/$a; mkdir -p $S/site/$a; python3 $G $S/d70.json $S/site/$a/index.html >/dev/null || echo "HATA $a"; done
python3 - "$S/site" <<'PY'
import re,json,sys,io
for a,taban in (("d70",True),("d70b",False)):
    p=sys.argv[1]+"/"+a+"/index.html";h=io.open(p,encoding="utf-8").read()
    m=re.search(r'(<script type="application/json" id="defter">)(.*?)(</script>)',h,re.S);d=json.loads(m.group(2))
    d["id"]=a
    if taban: d.setdefault("taban","abc12345")
    else: d.pop("taban",None)
    h=h[:m.start(2)]+"\n"+json.dumps(d,ensure_ascii=False).replace("</","<\\/")+"\n"+h[m.end(2):]
    io.open(p,"w",encoding="utf-8").write('<meta charset="utf-8">\n'+h)   # yayindaki iskelet de utf-8 bildirir
    if taban: io.open(sys.argv[1]+"/"+a+"/taban.txt","w").write(d["taban"])
PY
# Sunucu her istekte sabit bir baglantiyi izler; eski kosudan kalan sunucu da yeni klasoru sunar
L=${TMPDIR:-/tmp}/defter-sinama-site; ln -sfn "$S/site" "$L"
curl -s -o /dev/null http://localhost:8797/ || (setsid nohup python3 -m http.server 8797 --directory "$L" >/dev/null 2>&1 < /dev/null &) >/dev/null 2>&1; sleep 1
