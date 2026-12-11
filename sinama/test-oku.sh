#!/bin/bash
KOK=$(cd "$(dirname "$0")/.." && pwd); S=${S:-$(mktemp -d)}; mkdir -p $S/v70
# oku / kapat / uret kapanis denetimi sinamasi
G=$KOK/plugins/defter/skills/karar/defter-yap.py
D=$S/v52/oku; rm -rf $D; mkdir -p $D/veri $D/ham/cevap $D/ham/defter; cd $D && git init -q
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
cat > veri/t.json <<'J'
{"id":"t","title":"Deneme; oku","agent":"A","date":"2026-10-12","purpose":"p","items":[
 {"id":"K1","priority":2,"type":"design","title":"✎ Renk","why":"w","options":[{"v":"a","t":"Mavi"},{"v":"b","t":"Kırmızı"}],"rec":"a","recv":"a"},
 {"id":"K2","priority":2,"type":"info","title":"ⓘ Bilgi","why":"w"},
 {"id":"K3","priority":2,"type":"design","title":"✎ Ad","why":"w","options":[{"v":"a","t":"X"},{"v":"b","t":"Y"}]},
 {"id":"K4","priority":2,"type":"report","title":"▤ Rapor","why":"w","body":"b"}]}
J
echo '{"q":"Renk","choice":"b","label":"Kırmızı","note":"ama koyu olsun","doneAt":"2026-10-12T10:00:00Z"}' > ham/cevap/K1.json
echo '{"q":"Bilgi","doneAt":"2026-10-12T10:01:00Z"}' > ham/cevap/K2.json
echo '{"q":"Rapor","acik":true,"sorular":[{"q":"neden?","at":"x"}]}' > ham/cevap/K4.json
echo '{"note":"henüz karar vermedim, Z de olur mu?","updatedAt":"x"}' > ham/defter/K3.json
echo '{"title":"Logoyu da düşün","body":"acil değil","from":"kullanici","createdAt":"2026-10-12T09:00:00Z","updatedAt":"2026-10-12T09:00:01Z"}' > ham/defter/UG-abc.json
echo '{"acik":3,"bitti":2}' > ham/defter/_ozet.json
echo '{"q":"Eski","doneAt":"'$(date -u +%Y-%m-%dT%H:%M:%SZ)'","label":"x"}' > ham/cevap/Z9.json  # tarih bugun: iki haftadan eski 70 oncesi cevap islenmis sayilir
o=$(python3 $G oku veri/t.json --url https://claude.ai/artifact/AAA --cevap ham)
echo "$o" | sed 's/^/    | /'
ok '[[ "$o" == *"YENI    K1"*"ama koyu olsun"* ]]' "islenmemis cevap notuyla basilir"
ok '[[ "$o" == *"Kırmızı (onerin degil; onerin: Mavi)"* ]]' "secim onerinle karsilastirilir (madde acilmadan)"
ok '[[ "$o" == *"sonraki okuma: list (islenmedi alani olmayan eski belge"* && "$o" != *"updatedAt"* ]]' "sonraki okuma ipucu: eski belge varken tam liste, updatedAt imleci yok"
ok '[[ "$o" == *"TASLAK  K3"*"Z de olur mu"* ]]' "tamamlanmamis not (defter koleksiyonu) taslak olarak basilir"
ok '[[ "$o" == *"SENDEN  UG-abc Logoyu"* ]]' "kullanicinin ekledigi madde basilir"
ok '[[ "$o" == *"SORU    K4"* ]]' "yanitsiz soru basilir"
ok '[[ "$o" == *"UYARI   Z9"* ]]' "maddesi kaynakta olmayan yeni cevap uyarilir"
o2=$(python3 $G oku veri/t.json --url https://claude.ai/artifact/AAA --cevap ham)
ok '[[ "$o2" == *"BEKLIYOR K1"*"ama koyu olsun"* ]]' "ikinci okumada da islenmemis cevap tam basilir (gizlenmez)"
ok '[[ "$o2" != *"TASLAK  K3"* ]] && python3 -c "import json;assert \"K3\" in json.load(open(\"veri/t.json\"))[\"islendi\"]"' "gorulen taslak haritaya yazilir, degismedikce bir daha basilmaz"
ok 'python3 -c "import json;k={x[\"id\"]:x for x in json.load(open(\"veri/t.json\"))[\"kararlar\"]};assert k[\"K1\"][\"l\"]==\"Kırmızı · ama koyu olsun\",k" ' "karar kaydinda secim ve not birlikte"
python3 $G sil veri/t.json K1 >/dev/null
u=$(python3 $G veri/t.json out/t.html 2>&1); ok '[[ "$u" == *"HATA"*"K1"*"kapat"* ]]' "notlu cevap kapat olmadan silinirse uretec durur"
ok '[[ ! -f out/t.html ]]' "hata varken sayfa yazilmaz"
k=$(python3 $G kapat veri/t.json K1 "koyu kırmızı uygulandı" K2 "okundu" UG-abc "logo maddesi açıldı")
ok '[[ "$k" != *delete* ]]' "kapat silme istemez (karar kaydi yeter)"
ok 'python3 -c "import json;v=json.load(open(\"veri/t.json\"));k={x[\"id\"]:x for x in v[\"kararlar\"]};assert k[\"K1\"][\"y\"]==\"koyu kırmızı uygulandı\" and k[\"UG-abc\"][\"y\"] and \"K2\" not in [m[\"id\"] for m in v[\"items\"]]"' "kapat karar kaydina y yazar, maddeyi cikarir"
u=$(python3 $G veri/t.json out/t.html 2>&1); ok '[[ "$u" == *"yazildi"* && "$u" != *"HATA"* ]]' "kapattiktan sonra uretim gecer"
python3 $G oku veri/t.json --url https://claude.ai/artifact/AAA --cevap ham >/dev/null
ok 'python3 -c "import json;k={x[\"id\"]:x for x in json.load(open(\"veri/t.json\"))[\"kararlar\"]};assert k[\"K1\"][\"y\"]==\"koyu kırmızı uygulandı\""' "yeniden okumada y korunur"
ok 'python3 $KOK/sinama/yardim/ince-kontrol.py' "ince sayfa: maddeler sayfada, kod ve stil ayri dosyada"
ok '[[ "$o" != *"Merkez"* && "$o" != *"MERKEZ"* ]]' "71: oku Merkez sorgusu ya da yazmasi istemez"
ok 'grep -qx ".merkez/" .gitignore' "oku .merkez/ klasorunu .gitignore'a ekler"
echo '{"id":"K4","yanitlar":[{"q":"neden?","a":"cunku"}]}' | python3 $G ekle veri/t.json - >/dev/null
ok 'python3 $KOK/sinama/yardim/kontrol.py birles' "ekle kismi girdiyi birlestirir, madde silinmez"
e=$(echo '{"id":"K9","why":"x"}' | python3 $G ekle veri/t.json - 2>&1); ok '[[ "$e" == *"title ve type sart"* ]]' "yeni maddede title yoksa ekle durur"
python3 $G yanitla veri/t.json K3 "Z de olur mu?" "Olur, ama Y daha okunakli" >/dev/null
ok 'python3 $KOK/sinama/yardim/kontrol.py yanitla' "yanitla acik maddeye yanit ekler"
g=$(python3 $G goster veri/t.json K3); ok '[[ "$g" == *"a) X"*"yanit: Z de olur mu?"* ]]' "goster tek maddeyi kisa basar"
# sürüm 54: kendin karar ver, komut çıktısı, ortak defter, ajan rozeti
echo '{"id":"K6","priority":2,"type":"task","title":"☐ Kur","why":"w","steps":["`npm i` çalıştır"]}' | python3 $G ekle veri/t.json - >/dev/null
echo '{"turler":["Renk tonu ve küçük görsel ayar","Klasör adları"],"updatedAt":"x"}' > ham/defter/_kendin.json
printf '%s' '{"q":"Kur","doneAt":"2026-10-12T11:00:00Z","note":"hata verdi","ciktilar":[{"k":"npm i","m":"satir1\nERR! eksik paket"}],"ortak":[{"kim":"sahip","label":"X"},{"kim":"arkadas","note":"bence Y"}]}' > ham/cevap/K6.json
o6=$(python3 $G oku veri/t.json --url https://claude.ai/artifact/AAA --cevap ham --durum "sürüm 54 yapılıyor")
ok '[[ "$o6" == *"KENDIN"*"Renk tonu"*"Klasör adları"* ]]' "Ajan kendisi karar versin listesi okunur"
ok '[[ "$o6" == *"cikti [npm i]:"*"ERR! eksik paket"* ]]' "komut ciktisi komutuyla basilir"
ok '[[ "$o6" == *"ortak sahip: X"*"ortak arkadas: bence Y"* ]]' "ortak defterde kim ne dedi basilir"
python3 $G veri/t.json out/t.html >/dev/null 2>&1; r6=$(printf '' | python3 $G tur veri/t.json)
ok '[[ "$r6" == *"collection ajan doc_id canli"* ]] && grep -q "sürüm 54 yapılıyor" veri/.merkez/t/canli.json' "ajan rozeti canli belgede, durum okudan gelir"
# sürüm 56: baska adla yazilmis sik duzelir, bos sik durur
echo '{"id":"K7","priority":2,"type":"design","title":"✎ E-posta","why":"w","rec":"a","recv":"a","options":[{"id":"a","label":"merhaba@x"},"info@x"]}' | python3 $G ekle veri/t.json - >/dev/null
u=$(python3 $G veri/t.json out/t.html --ayrinti 2>&1); ok '[[ "$u" == *"K7: sik 1 alan adi"* ]] && python3 -c "import json;m={i[\"id\"]:i for i in json.load(open(\"veri/t.json\"))[\"items\"]};o=m[\"K7\"][\"options\"];assert o[0]=={\"v\":\"a\",\"t\":\"merhaba@x\"} and o[1][\"t\"]==\"info@x\" and m[\"K7\"][\"rec\"]==\"merhaba@x\""' "baska adla sik kaynakta duzelir"
echo '{"id":"K8","priority":2,"type":"design","title":"✎ Bos","why":"w","rec":"x","options":[{"v":"a"},{"v":"b","t":"B"}]}' | python3 $G ekle veri/t.json - >/dev/null
u=$(python3 $G veri/t.json out/t.html 2>&1); ok '[[ "$u" == *"K8: bos sik var"* ]]' "bos sikta uretec durur"
python3 $G sil veri/t.json K8 >/dev/null
echo "oku: $gec geçti, $kal kaldı"
