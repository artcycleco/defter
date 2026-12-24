#!/bin/bash
# 76 telefon: gerçek dokunuşla (CDP) her yazı kutusu klavyenin üstünde mi, her kaydırma parmağı izliyor mu. bash test-telefon.sh <playwright-core klasörü>
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../plugins/defter/skills/karar" && pwd)}
C=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri $D/docs/defterler/ekler/t; cd $D; git init -q; export PYTHONDONTWRITEBYTECODE=1
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); else kal=$((kal+1)); echo "KALDI $2"; fi; }
python3 - <<'P'
import json,zlib,struct
def png(ad,r):
    w,h=300,200;v=b''.join(b'\0'+bytes(r)*w for _ in range(h));p=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open('docs/defterler/ekler/t/%s.png'%ad,'wb').write(b'\x89PNG\r\n\x1a\n'+p(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+p(b'IDAT',zlib.compress(v))+p(b'IEND',b''))
png('a',(190,80,40));png('b',(40,90,160))
o=[{"v":"a","t":"Birinci yol"},{"v":"b","t":"İkinci yol"}]
d=lambda n,**k:dict({"id":"K%d"%n,"type":"design","priority":2,"title":"Soru %d"%n,"why":"w","options":o,"recv":"a"},**k)
it=[d(1),d(2),d(3),d(4,priority=1),d(5,ekler=[{"url":"ekler/t/a.png","ad":"Bir"},{"url":"ekler/t/b.png","ad":"İki"}])]+[d(n) for n in range(6,20)]
it+=[{"id":"T1","type":"task","priority":3,"title":"Görev","why":"w","steps":["Adım","Adım iki"]},{"id":"R1","type":"report","priority":2,"title":"Uzun rapor","body":"\n\n".join("Paragraf %d; "%n+"kelime "*40 for n in range(1,14))}]
ort={"agent":"a","date":"2026-12-24","purpose":"p"}
json.dump(dict(ort,id="t",title="T",sinir=80,url="https://claude.ai/artifact/t",items=it),open('docs/defterler/veri/t.json','w'),ensure_ascii=False)
sh=lambda n:{"id":"S%d"%n,"ad":"Sahne %d"%n,"sure":8,"alanlar":{"Görüntü":"Karanlık bir mağara."}}
json.dump(dict(ort,id="f",title="F",items=[],senaryo={"ad":"Film","surum":"1","bolumler":[{"ad":"Bölüm 1","sahneler":[sh(1),sh(2),sh(3)]}]}),open('docs/defterler/veri/f.json','w'),ensure_ascii=False)
P
for n in t f; do python3 $B/defter-yap.py docs/defterler/veri/$n.json docs/defterler/$n.html --tek >$D/$n.log 2>&1; done
(cd $T && node "$H0/v76/test-telefon-sayfa.cjs" $T $C $D/docs/defterler 2>&1 | tail -1) > $D/r.json
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1" 2>&1 | tail -1 | cut -c1-${KES:-400} | grep -v "^$" >&2; [ ${PIPESTATUS[0]} -eq 0 ]; }
ok 'py "k={a:v for a,v in r[\"kutu\"].items() if v};assert not k and len(r[\"kutu\"])>=13,(k,len(r[\"kutu\"]))"' "her yazi kutusu yazarken ekranin ust yarisinda, ortusuz, 16 punto"
ok 'py "assert r[\"kisa\"]==[70,True,\"Öneriyle\",True,0,0],r[\"kisa\"]"' "satir parmagi izler, etiket ekranda, sayfa tasmaz; kisa cekis hicbir sey yapmaz"
ok 'py "assert r[\"kesik\"]==0,r[\"kesik\"]"' "kesilen hareket is yapmaz"
ok 'py "assert r[\"uzun\"]==[1,\"a\",\"\"],r[\"uzun\"]"' "uzun cekis oneriyi kabul eder"
ok 'py "assert r[\"acil\"]==[\"Aç\",\"K4\",0],r[\"acil\"]"' "acil maddede saga cekis tamamlamaz, maddeyi acar"
ok 'py "a=r[\"madde\"];assert a[0]<=-60 and a[1]!=a[2] and a[3]==a[2] and a[4]==0,a"' "madde ekrani parmagi izler, siradaki gelir; kisa cekis yerinde birakir, tasma yok"
ok 'py "a=r[\"sahne\"];assert a[0]<=-60 and a[1:]==[\"S2\",\"S1\"],a"' "sahne parmakla kayar, geri gelinir"
ok 'py "a=r[\"gorsel\"];assert a[0]<=-60 and a[1:]==[\"2 / 2\",False],a"' "gorsel parmakla kayar; nota dokununca gorsel kapanmaz"
ok 'py "assert r[\"gonder\"]==[False,0,1,True],r[\"gonder\"]"' "Gonder once sorar; yalniz secilince mesaj gider"
ok 'py "assert r[\"soru\"]==0,r[\"soru\"]"' "Soru sor sohbete kendiliginden mesaj atmaz"
ok 'py "assert r[\"cift\"]==[1,True],r[\"cift\"]"' "cift dokunus tek maddeyi cevaplar"
ok 'py "assert r[\"geri\"]==[True,0],r[\"geri\"]"' "Geri al secimi de geri alir"
ok 'py "assert r[\"tutamac\"]==[False,True],r[\"tutamac\"]"' "menu tutamactan cekince kapanir, kisa cekiste kalir"
ok 'py "assert r[\"acilSon\"]==[1,1],r[\"acilSon\"]"' "Yalniz acil bitince bos ekran yok"
ok 'py "assert r[\"punto\"]==[True,True],r[\"punto\"]"' "Buyuk yazi satirlari buyutur, dokunus kendiliginden istek acmaz"
ok 'py "assert r[\"kalem\"]==[True,True] and r[\"kapat\"],(r[\"kalem\"],r[\"kapat\"])"' "gorsel bakmak icin acilir, kalem istenince cizer; kapatma dugmesi ekranda"
ok 'py "assert r[\"ikinci\"]==[0,0,0],r[\"ikinci\"]"' "ikinci parmak kaydirmayi yerine birakir"
ok 'py "assert r[\"kopya\"],r[\"kopya\"]"' "kopyalamak gonderilmis sayilmaz, Gonder durur"
ok 'py "assert r[\"igne\"]==[False,True],r[\"igne\"]"' "igne koyunca gorsel kapanmaz, notu yazilir"
ok 'py "assert not r[\"hata\"],r[\"hata\"]"' "sayfa hatasi yok"
echo "telefon: $gec geçti, $kal kaldı"; [ $kal = 0 ]
