#!/bin/bash
# Sürüm 73 (Ar-Ge 4): dosya türleri. Ses kartta çalar, zaman notu, tablo, Word, kod, açılmayan görsel, üreteç uyarısı.
# Çalıştır: bash test-73.sh <playwright-core kurulu klasör> [beceri klasörü]
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../plugins/defter/skills/karar" && pwd)}; G="python3 $B/defter-yap.py"
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri $D/docs/defterler/ekler/d; cd $D; git init -q; echo '{"ad":"U"}' > docs/defterler/ayar.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
E=docs/defterler/ekler/d
ffmpeg -loglevel error -f lavfi -i "sine=frequency=440:duration=3" -q:a 9 $E/a.mp3 -y; ffmpeg -loglevel error -f lavfi -i "sine=frequency=660:duration=3" -q:a 9 $E/b.mp3 -y
printf 'Ad;Puan;Not\nKırmızı Maske;9;"çok ""iyi"""\nFener;7;güzel\nPlak;12" vinyl;;fazla\n' > $E/t.csv
printf 'INT. ATÖLYE - GECE\n\nAli fenerin ışığına bakar.\n' > $E/s.fountain
printf '{"ad": "deneme", "sayi": 3}\n' > $E/v.json
printf 'bu bir heic degil' > $E/f.heic
printf 'sunum' > $E/s.pptx
python3 - $E/w.docx <<'P'
import sys,zipfile
z=zipfile.ZipFile(sys.argv[1],'w')
z.writestr('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
z.writestr('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
z.writestr('word/document.xml','<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Merhaba belge</w:t></w:r></w:p></w:body></w:document>')
z.close()
P
python3 - $E/x.xlsx <<'P'
import sys,zipfile
def sayfa(satirlar):
    rows="".join('<row r="%d">%s</row>'%(i+1,"".join('<c r="%s%d" t="inlineStr"><is><t>%s</t></is></c>'%(chr(65+j),i+1,v) for j,v in enumerate(r))) for i,r in enumerate(satirlar))
    return '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>%s</sheetData></worksheet>'%rows
z=zipfile.ZipFile(sys.argv[1],'w')
z.writestr('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
z.writestr('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
z.writestr('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Bütçe" sheetId="1" r:id="rId1"/><sheet name="Takvim" sheetId="2" r:id="rId2"/></sheets></workbook>')
z.writestr('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>')
z.writestr('xl/worksheets/sheet1.xml',sayfa([["Kalem","Tutar"],["Çekim","1200"]]))
z.writestr('xl/worksheets/sheet2.xml',sayfa([["Gün","İş"],["Pazartesi","Kurgu"]]))
z.close()
P
J=docs/defterler/veri/s.json
echo '{"id":"s","title":"Dosya","agent":"a","date":"2026-12-24","purpose":"p","items":[]}' > $J
$G tur $J >/dev/null 2>&1 <<'S'
+ K1 d Hangi müzik? | Birinci* | İkinci | Yapma
  ? Dinleyip seç.
+ R1 r Ekler
  > Tablo, belge, veri.
S
$G tur $J >/dev/null 2>&1 <<'S'
~ K1 ekler=[{"url":"ekler/d/a.mp3","ad":"Birinci müzik"},{"url":"ekler/d/b.mp3","ad":"İkinci müzik"}]
~ R1 ekler=[{"url":"ekler/d/t.csv","ad":"Puanlar"},{"url":"ekler/d/v.json","ad":"Veri"},{"url":"ekler/d/s.fountain","ad":"Senaryo"}]
S
o=$($G tur $J 2>&1 <<'S'
+ R2 r Sunum
  > Ekte.
~ R2 ekler=[{"url":"ekler/d/s.pptx","ad":"Sunum"}]
S
); o2=$($G $J docs/defterler/s2.html --tek 2>&1)
ok '[[ "$o2" == *"s.pptx turu yayinlanamaz; PDF"* ]]' "uretec: yayinlanamayan pptx icin PDF'e cevir onerisi"
$G tur $J >/dev/null 2>&1 <<'S'
- R2 kaldirildi
S
$G $J docs/defterler/s.html --tek >/dev/null 2>&1
# platformun yayinlamadigi turler (docx, heic) baska yoldan gelirse sayfa yine acar: sayfadaki veriye eklenir
python3 - docs/defterler/s.html <<'P'
import sys,re,json
p=sys.argv[1];t=open(p,encoding='utf-8').read()
m=re.search(r'(<script type="application/json" id="defter">\s*)(.*?)(\s*</script>)',t,re.S);v=json.loads(m.group(2).replace('<\\/','</'))
for it in v['items']:
    if it['id']=='R1':it['ekler']+= [{"url":"ekler/d/w.docx","ad":"Belge"},{"url":"ekler/d/f.heic","ad":"Fotoğraf"},{"url":"ekler/d/x.xlsx","ad":"Excel"}]
t=t[:m.start(2)]+json.dumps(v,ensure_ascii=False).replace('</','<\\/')+t[m.end(2):];open(p,'w',encoding='utf-8').write(t)
P
ok 'python3 -c "
import importlib.util;s=importlib.util.spec_from_file_location(\"d\",\"$B/defter-yap.py\");m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
assert [m.medya_turu(x) for x in [\"a.mp3\",\"t.csv\",\"w.docx\",\"v.json\",\"m.glb\",\"s.pptx\",\"a.fountain\",\"b.markdown\"]]==[\"ses\",\"tablo\",\"belge\",\"kod\",\"3d\",\"dosya\",\"kod\",\"metin\"]"' "uretec yeni turleri taniyor (ses, tablo, belge, kod, 3d)"
C=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
PORT=$(python3 -c "import socket;s=socket.socket();s.bind(('127.0.0.1',0));print(s.getsockname()[1])")
(cd $D/docs/defterler && exec python3 "$H0/v73/sunucu.py" $PORT) & SV=$!; sleep 1
R=$(cd $T && node "$H0/v73/test73-sayfa.cjs" $T $C http://127.0.0.1:$PORT/s.html 2>&1 | tail -1); echo "$R" > $D/r.json; kill $SV 2>/dev/null
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1"; }
ok 'py "assert r[\"sesKart\"]==2"' "kartta iki ses oynaticisi (indirmeden dinlenir)"
ok 'py "assert r[\"tekSes\"]==[True,False]",r' "ikinci ses calinca birincisi durur"
ok 'py "assert r[\"korundu\"]==[True,True],r[\"korundu\"]"' "dinlerken sik secmek sesi kesmez (oynatici yerinde kalir)"
ok 'py "assert r[\"zamanNot\"].startswith(\"[0:01]\"),r[\"zamanNot\"]"' "zaman notu o anki saniyeyi nota yazar"
ok 'py "assert r[\"hiz\"]==1.5"' "goruntuleyicide sesin hizi degisir"
ok 'py "assert r[\"tablo\"]==[\"Ad\",\"Puan\",\"Not\",\"\",\"Kırmızı Maske\",\"9\",\"çok \\\"iyi\\\"\",\"\"],r[\"tablo\"]"' "noktali virgullu CSV tablo olarak acilir (tirnak ve Turkce)"
ok 'py "assert r[\"tabloSon\"]==[\"Plak\",\"12\\\" vinyl\",\"\",\"fazla\"] and r[\"sutun\"]==4,r"' "duzensiz CSV: sutunlar kaybolmaz, alan icindeki tirnak bozmaz"
ok 'py "assert r[\"fountain\"].startswith(\"INT. ATÖLYE\"),r[\"fountain\"]"' "fountain senaryo duz metin olarak acilir"
ok 'py "assert r[\"enterSes\"]"' "oynaticida Enter karti tamamlamaz"
ok 'py "assert r[\"kod\"].startswith(\"{\\\"ad\\\"\")"' "JSON duz metin olarak acilir"
ok 'py "assert \"Merhaba belge\" in r[\"belge\"],r[\"belge\"]"' "Word belgesi okunur metin olarak acilir"
ok 'py "assert r[\"excel\"]==[[\"Bütçe\",\"Takvim\"],[\"Kalem\",\"Tutar\",\"Çekim\",\"1200\"],[\"Gün\",\"İş\",\"Pazartesi\",\"Kurgu\"]],r[\"excel\"]"' "Excel sayfa sayfa tablo olarak acilir"
ok 'py "assert r[\"heic\"]"' "acilmayan gorsel (HEIC) kirik simge yerine adini yazar"
ok 'py "assert not r[\"hata\"],r[\"hata\"]"' "sayfa hatasi yok"
echo "73: $gec geçti, $kal kaldı"
