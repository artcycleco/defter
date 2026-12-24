#!/bin/bash
# 76 sade arayüz: akışta klavye ve kendi maddesi, yapraklar, süzgeç, not çubuğu, liste yeri. bash test-sade.sh <playwright-core klasörü>
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../plugins/defter/skills/karar" && pwd)}
C=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri; cd $D; git init -q; export PYTHONDONTWRITEBYTECODE=1
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); else kal=$((kal+1)); echo "KALDI $2"; fi; }
python3 - <<'P'
import json
o=[{"v":"a","t":"Birinci yol"},{"v":"b","t":"İkinci yol"}]
d=lambda n,**k:dict({"id":"K%d"%n,"type":"design","priority":2,"title":"Soru %d"%n,"why":"w","options":o,"recv":"a"},**k)
it=[d(1),d(2),d(3),d(4,coklu=True,recv=["a"]),d(5,options=[o[0],{"v":"b","t":"Değişsin","d":"Ne değişeceğini nota yaz"}],recv="b")]+[d(n) for n in range(6,41)]
it+=[{"id":"T%d"%n,"type":"task","priority":3,"title":"Görev %d"%n,"why":"w","steps":["Adım"]} for n in range(1,6)]
it+=[{"id":"R1","type":"report","priority":2,"title":"Uzun rapor","body":"\n\n".join("Paragraf %d; "%n+"kelime "*40 for n in range(1,14))}]
json.dump({"id":"sade","title":"Sade","agent":"a","date":"2026-12-24","purpose":"p","sinir":80,"url":"https://claude.ai/artifact/sade","items":it},open('docs/defterler/veri/sade.json','w'),ensure_ascii=False)
P
python3 $B/defter-yap.py docs/defterler/veri/sade.json docs/defterler/sade.html --tek >/dev/null 2>&1
(cd $T && node "$H0/v76/test-sade-sayfa.cjs" $T $C $D/docs/defterler/sade.html 2>&1 | tail -1) > $D/r.json
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1" 2>&1 | tail -1 | cut -c1-${KES:-400} | grep -v "^$" >&2; [ ${PIPESTATUS[0]} -eq 0 ]; }
ok 'py "a=r[\"klavye\"];assert a[0]==a[1]!=\"K1\" and a[2]==1 and a[3]==0,a"' "akista rakam ve Enter ekrandaki maddeye isler"
ok 'py "assert r[\"jk\"][0]==r[\"jk\"][2]!=r[\"jk\"][1],r[\"jk\"]"' "akista j ve k maddeyi gezdirir"
ok 'py "assert r[\"arka\"]==[0,False],r[\"arka\"]"' "yaprak acikken kisayol arkadaki sayfaya islemez"
ok 'py "assert r[\"gorev\"]==1,r[\"gorev\"]"' "iki sutun kapaliyken gorev satiri acilir"
ok 'py "assert r[\"tab\"],r"' "Tab yapragin disina cikmaz"
ok 'py "assert r[\"palet\"]==[True,False],r[\"palet\"]"' "Ctrl+K yapragi kapatip acilir"
ok 'py "assert r[\"kendi\"][0]==r[\"kendi\"][1],r[\"kendi\"]"' "kendi maddene dokununca o acilir"
ok 'py "a=r[\"yer\"];assert abs(a[0]-a[1])<=80 and a[2]==\"K20\",a"' "akistan cikinca liste ayni yerde, odak o satirda"
ok 'py "assert r[\"cubuk\"],r"' "uzun notta kartin sonu cubugun ustune kaydirilabilir"
ok 'py "assert r[\"serit\"],r"' "geri al seridi buyuyen not cubugunu ortmez"
ok 'py "a=r[\"suz\"];assert a[0]==[0,1] and a[1]==1 and a[2]>30,a"' "bos suzgec soylenir; Cevapla suzgeci kaldirir"
ok 'py "assert r[\"sonra\"][1]!=r[\"sonra\"][0] and r[\"sonra\"][2]==1,r[\"sonra\"]"' "Sonra akista bir sonraki maddeye gecer, madde atlamaz"
ok 'py "assert r[\"kaydir\"]==[1,1,0],r[\"kaydir\"]"' "saga kaydirma nota yaz ve coklu kapisindan gecer"
ok 'py "assert r[\"bag\"]==[\"K3\",True],r[\"bag\"]"' "telefonda baglanti maddeyi tam ekranda acar, basligi gorunur"
ok 'py "assert r[\"toplu\"][0]>=0 and r[\"toplu\"][1]>=36,r[\"toplu\"]"' "320 pikselde toplu cevaptan cikis dugmesi gorunur"
ok 'py "assert r[\"tepe\"],r"' "en uste cik dugmesi Cevapla dugmesini ortmez"
ok 'py "assert r[\"yazdir\"]==5,r[\"yazdir\"]"' "yazdirmada butun gorevler cikar"
ok 'py "assert r[\"oneri\"]==[\"Öneriyle\",\"a\",\"K3\",\"Atla\"],r[\"oneri\"]"' "onerisi olan karar tek dokunusla biter; coklu secimde Atla"
ok 'py "assert r[\"cek\"]==[False,True],r[\"cek\"]"' "yaprak asagi cekilince kapanir, az cekince durur"
ok 'py "assert not r[\"hata\"],r[\"hata\"]"' "sayfa hatasi yok"
echo "sade: $gec geçti, $kal kaldı"; [ $kal = 0 ]
