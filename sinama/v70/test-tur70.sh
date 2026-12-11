#!/bin/bash
KOK=$(cd "$(dirname "$0")/../.." && pwd); S=${S:-$(mktemp -d)}; mkdir -p $S/v70
# 70: mesajli tur (ayri oku cagrisi yok) ve senaryo disa aktariminda alinan kararlar
G=$KOK/plugins/defter/skills/karar/defter-yap.py; S=$S
D=$S/v70/tur-$$; mkdir -p $D/docs/defterler/veri; cd $D && git init -q; echo '{"ad":"U"}' > docs/defterler/ayar.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
cp $KOK/plugins/defter/skills/senaryo/ornek-senaryo.json docs/defterler/veri/f.json
V=docs/defterler/veri/f.json
python3 - <<P
import json;v=json.load(open("$V"));v["id"]="f";v["items"]=[{"id":"K1","priority":1,"type":"design","title":"✎ Toplam süre","why":"w","options":[{"v":"a","t":"60 sn"},{"v":"b","t":"2,5 dk"}]},{"id":"K2","priority":1,"type":"design","title":"✎ Dil","why":"w","options":[{"v":"a","t":"Türkçe"},{"v":"b","t":"İngilizce"}]}];v["senaryo"].setdefault("bilgi",{})["Dil"]="Türkçe";json.dump(v,open("$V","w"),ensure_ascii=False)
P
M='Defteri doldurdum (f, 2 cevap): K1 ✓ 2,5 dk, not: tam 2 dakika 30 saniye · K2 ✓ Türkçe #h K1=11111111 K2=22222222'
o=$(python3 $G tur $V --mesaj "$M" <<'T'
- K1 süre 150 sn yapıldı
T
); c=$?
ok '[ $c = 0 ]' "mesajli tur calisir"
ok 'echo "$o" | grep -q "islenmeden kalan: K2"' "islenmeyen mesaj cevabi uyarilir"
ok 'python3 -c "import json;v=json.load(open(\"$V\"));assert v[\"islendi\"][\"K1\"]==\"11111111\""' "islendi haritasina mesajdaki ozet yazilir"
ok 'python3 -c "import json;v=json.load(open(\"$V\"));k=[x for x in v[\"kararlar\"] if x[\"id\"]==\"K1\"][0];assert \"2,5 dk\" in k.get(\"l\",\"\")"' "karar kaydina mesajdaki cevap yazilir"
o2=$(python3 $G oku $V --url https://claude.ai/artifact/X --mesaj "Defteri doldurdum (f, 1 cevap): K1 ✓ 2,5 dk, not: tam 2 dakika 30 saniye #h K1=11111111" 2>&1)
ok 'echo "$o2" | grep -q "hepsi islendi"' "ayni cevap ikinci kez gelince hepsi islendi"
cp $V $D/once.json
python3 $G tur $V --mesaj 'Defteri doldurdum (f, 1 cevap): K2 ✓ Türk… #h K2=22222222' <<'T' >/dev/null 2>&1
- K2 tamam
T
c=$?
ok '[ $c = 3 ]' "kirpik mesajda cikis 3"
ok 'cmp -s $V $D/once.json' "kirpik mesajda hicbir sey yazilmaz"
python3 $G tur $V --mesaj 'Defteri doldurdum (f, 1 cevap): K2 ✓ Türkçe #h K2=22222222' <<'T' >/dev/null 2>&1
- K2 Türkçe ses
T
python3 $G $V docs/defterler/f.html >/dev/null 2>&1
F=$(ls docs/defterler/ekler/f/*.fountain 2>/dev/null | head -1); MD=$(ls docs/defterler/ekler/f/senaryo-*.md 2>/dev/null | head -1)
ok '[ -n "$F" ] && grep -q "Alınan kararlar" "$F" && grep -q "Toplam süre: 2,5 dk" "$F"' "fountain alinan kararlari tasir"
ok 'grep -q "^Dil: Türkçe" "$F"' "fountain baslik sayfasinda bilgi alanlari"
ok '[ -n "$MD" ] && grep -q "## Alınan kararlar" "$MD"' "md alinan kararlari tasir"
python3 $G tur $V <<'T' >/dev/null 2>&1
~ url=https://claude.ai/artifact/YENI
T
ok 'python3 -c "import json;assert json.load(open(\"$V\"))[\"url\"]==\"https://claude.ai/artifact/YENI\""' "'~ url=' defterin kendi alanini yazar"
python3 - <<P
import json;v=json.load(open("$V"));v["items"].append({"id":"U9","priority":2,"type":"task","title":"☐ PDF al","why":"w","ekler":[{"url":"${F#docs/defterler/}","ad":"senaryo"}]});json.dump(v,open("$V","w"),ensure_ascii=False)
P
o3=$(python3 $G $V docs/defterler/f.html --yayin 2>&1)
ok 'echo "$o3" | grep -q "fountain" && ! echo "$o3" | grep -q "yayinlanamaz"' "fountain eki duz metin olarak yayinlanir"
o4=$(python3 $G $V docs/defterler/f.html --yayin 2>&1)
ok 'echo "$o4" | grep -q "defter-[0-9a-f]*\.js"' "ikinci yayinda da sayfanin kodu files icinde (reddedilen yayina karsi)"
python3 $G tur $V <<'T' >/dev/null 2>&1
+ K7 d Afiş rengi? | Turuncu* | Mavi | Yapma
  ? Renk lazım.
T
o5=$(python3 $G tur $V <<'T' 2>&1
~ K7 why=Renk afişin tamamını belirler.
T
)
ok 'python3 -c "import json;v=json.load(open(\"$V\"));m=[x for x in v[\"items\"] if x[\"id\"]==\"K7\"][0];assert m.get(\"duzenlendi\")"' "'~' duzenlendi damgasi koyar (sayfa tamamlanmisi geri acar)"
o6=$(python3 $G tur $V <<'T' 2>&1
+ K7 d Afiş rengi? | Turuncu* | Mavi | Yapma
  ? Renk bu kez başka.
T
)
ok 'echo "$o6" | grep -q "K7: yalniz why degisti"' "'+' ile tek alan degisince '~ yeter' ipucu"
o7=$(python3 $G tur $V <<'T' 2>&1
+ K8 d Yazı tipi? | Serif* | Sans | Yapma
  ? Birinci cümle. İkinci cümle.
T
)
ok 'echo "$o7" | grep -q "K8: why tek cumle"' "yeni maddede why iki cumleyse kisa kip uyarisi"
mkdir -p $D/hamoz/cevap; python3 - <<P
import json;v=json.load(open("$V"));v["items"].append({"id":"R7","priority":3,"type":"report","title":"▤ Rapor","why":"w","body":"b"});json.dump(v,open("$V","w"),ensure_ascii=False)
json.dump({"q":"Rapor","doneAt":"2026-10-22T05:00:00Z","updatedAt":"2026-10-22T05:00:00Z","islenmedi":True,"ozet":"c050bff3"},open("$D/hamoz/cevap/R7.json","w"))
P
python3 $G oku $V --cevap $D/hamoz --merkez-yok >/dev/null 2>&1
ok 'python3 -c "import json;v=json.load(open(\"$V\"));assert v[\"islendi\"][\"R7\"]==\"c050bff3\""' "tam okumada islendi sayfanin yazdigi ozeti kullanir (isaret kalkar)"
echo "tur70: $gec geçti, $kal kaldı"
