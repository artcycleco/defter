#!/bin/bash
KOK=$(cd "$(dirname "$0")/.." && pwd); S=${S:-$(mktemp -d)}; mkdir -p $S/v70 $S/v53
G=${G:-$KOK/plugins/defter/skills/karar/defter-yap.py}
ORNEK=${ORNEK:-$KOK/plugins/defter/skills/senaryo/ornek-senaryo.json}
D=$(mktemp -d -p $S/v53 t.XXXX) && cd "$D" || exit 1; mkdir veri; cp $ORNEK veri/f.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
u=$(python3 $G veri/f.json out/f.html 2>&1); ok '[[ -f out/ekler/kisa-film/senaryo-0.1.md ]]' "senaryo md disa aktarilir"
ok 'grep -q "\"id\":\"senaryo\"" out/f.html' "Senaryo sayfasi uretilir"
ok 'grep -q "\"tur\":\"senaryo\"" out/f.html && grep -q "\"bolumler\"" out/f.html' "yapilandirilmis senaryo sayfaya gider (sayfa cizer)"
ok 'grep -q "Açık sorular" out/ekler/kisa-film/senaryo-0.1.md' "acik sorular tablosu kendiliginden"
python3 $G sahne veri/f.json S2 Görüntü "Kapıda karşılaşma" >/dev/null; python3 $G sahne veri/f.json S2 bagli "K2" >/dev/null
o=$(python3 $G goster veri/f.json S2); ok '[[ "$o" == *"Kapıda karşılaşma"*"bagli: K2"* ]]' "sahne komutu ve goster"
python3 $G sahne-ekle veri/f.json 2 S4 "Yeni" --sonra S3 >/dev/null; python3 $G surum veri/f.json 0.2 "deneme" >/dev/null
python3 $G veri/f.json out/f.html >/dev/null 2>&1; ok '[[ -f out/ekler/kisa-film/senaryo-0.2.md ]] && grep -q "S4 · Yeni" out/ekler/kisa-film/senaryo-0.2.md' "surum ve yeni sahne yeni md'de"
ok 'grep -q "Değişiklikler" out/f.html' "degisiklikler sayfasi"
e=$(python3 $G sahne veri/f.json S9 Görüntü x 2>&1); ok '[[ "$e" == *"S9 yok"* ]]' "olmayan sahne uyarir"
python3 $G ice-al out/f.html veri/geri.json >/dev/null; ok 'python3 -c "import json;v=json.load(open(\"veri/geri.json\"));assert len(v[\"items\"])==2 and \"merkez\" not in v"' "ice-al sayfadan maddeleri cikarir"
e=$(python3 $G ice-al out/f.html veri/geri.json 2>&1); ok '[[ "$e" == *"ustune yazmam"* ]]' "ice-al var olan kaynagin ustune yazmaz"
# sürüm 55: dışa aktarım, süre, kimler, kare, sıra, üretim, sahne belgesi okuma
ok '[[ -f out/ekler/kisa-film/senaryo-0.2.fountain && -f out/ekler/kisa-film/senaryo-0.2-yazdir.html && -f out/ekler/kisa-film/senaryo-0.2.json && -f out/ekler/kisa-film/senaryo-0.1.json ]]' "Fountain, yazdirilabilir sayfa ve surum dosyalari"
ok 'grep -q "^\.S1 · İLK GÖRÜNTÜ" out/ekler/kisa-film/senaryo-0.2.fountain && grep -q "^\[\[Prompt:" out/ekler/kisa-film/senaryo-0.2.fountain' "Fountain sahne basligi ve prompt notu"
python3 $G sahne veri/f.json S2 sure 12 >/dev/null; python3 $G sahne veri/f.json S2 kimler "Anlatıcı" >/dev/null
mkdir -p out/ekler/kisa-film; printf 'x' > out/ekler/kisa-film/s2.png; python3 $G sahne veri/f.json S2 kare "ekler/kisa-film/s2.png|Kare 1" >/dev/null
u=$(python3 $G veri/f.json out/f.html --yayin 2>&1); ok '[[ "$u" == *"files"*"ekler/kisa-film/s2.png"* ]]' "ajanin koydugu kare yayin haritasinda (--yayin)"
e=$(python3 $G sahne-sira veri/f.json "S1,S2|S3" 2>&1); ok '[[ "$e" == *"eksik: S4"* ]]' "sahne-sira eksik sahneyi reddeder"
python3 $G sahne-sira veri/f.json "S2,S1|S3,S4" >/dev/null; ok 'python3 -c "import json;v=json.load(open(\"veri/f.json\"));assert [x[\"id\"] for x in v[\"senaryo\"][\"bolumler\"][0][\"sahneler\"]]==[\"S2\",\"S1\"]"' "sahne-sira uygular"
python3 $G uretim veri/f.json S1 "Midjourney" "hand, warm light" 3 "en sıcak ışık" >/dev/null
python3 $G veri/f.json out/f.html >/dev/null 2>&1; ok 'grep -q "Midjourney" out/ekler/kisa-film/uretim-gunlugu.md && grep -q "\"id\":\"uretim\"" out/f.html' "uretim gunlugu md ve kapali sayfa"
mkdir -p ham/cevap ham/defter
echo '{"not":"Daha karanlık olsun","sure":10,"kimler":[],"gorseller":[{"id":"a9","url":"/_blob/a9","ad":"Başlangıç karesi","rol":"bas","not":"ışık soldan","igneler":[{"x":0.2,"y":0.3,"not":"burası"}]}],"uretim":[{"arac":"Runway","prompt":"slow pan","deneme":"2","secim":"akıcı","at":"2026-10-14T21:00:00Z"}],"updatedAt":"2026-10-14T21:00:00Z"}' > ham/defter/SN-S1.json
echo '{"bolumler":[["S1","S2"],["S4","S3"]],"updatedAt":"2026-10-14T21:00:00Z"}' > ham/defter/_senaryo_sira.json
o=$(python3 $G oku veri/f.json --url https://claude.ai/artifact/FFF --cevap ham)
ok '[[ "$o" == *"SAHNE   S1"*"not: Daha karanlık olsun"*"sure: 10 sn (kaynakta 8)"*"kimler: - (kaynakta Anlatıcı)"* ]]' "sahne notu, sure ve kimler farki basilir"
ok '[[ "$o" == *"kare Başlangıç karesi [asset a9] | ışık soldan | igne 1: burası"* ]]' "kare, kare notu ve igne basilir"
ok '[[ "$o" == *"uretim: 1 kayit kaynaga islendi"* ]] && grep -q Runway veri/f.json' "sayfadaki uretim kaydi kaynaga kendiliginden islenir"
ok '[[ "$o" == *"SIRA    onerilen sahne sirasi: S1,S2 | S4,S3"*"sahne-sira"* ]]' "onerilen sira ve komutu basilir"
ok '[[ "$o" == *"kapat"*"SN-S1"* ]]' "sahne notu kapat listesinde"
python3 $G kapat veri/f.json SN-S1 "S1 karartıldı" >/dev/null
o2=$(python3 $G oku veri/f.json --url https://claude.ai/artifact/FFF --cevap ham); ok '[[ "$o2" != *"SAHNE   S1"* ]]' "kapatilan sahne notu bir daha basilmaz"
sed -i 's/Daha karanlık olsun/Biraz daha aydınlık/; s/2026-10-14T21:00:00Z"}$/2026-10-14T22:00:00Z"}/' ham/defter/SN-S1.json
o3=$(python3 $G oku veri/f.json --url https://claude.ai/artifact/FFF --cevap ham); ok '[[ "$o3" == *"SAHNE   S1"*"Biraz daha aydınlık"* ]]' "ayni sahneye yeni not yeniden basilir"
ok '[[ "$o3" != *"UYARI   SN-"* && "$o3" != *"Runway"*"Runway"* ]]' "sahne belgesi uyari uretmez, uretim iki kez eklenmez"
# baska oturum canli sayfadan kaynak cikarir: senaryo yapisi ve gunluk geri gelir, uretilmis alanlar gelmez
rm -f veri/geri2.json; python3 $G veri/f.json out/f.html >/dev/null 2>&1; python3 $G ice-al out/f.html veri/geri2.json >/dev/null
ok 'python3 -c "import json;v=json.load(open(\"veri/geri2.json\"));s=v[\"senaryo\"];assert s[\"gunluk\"] and \"dosya\" not in s and \"surumler\" not in s and not any(x[\"id\"]==\"senaryo\" for x in v.get(\"sayfalar\",[]))"' "ice-al senaryoyu gunluguyle geri alir"
u=$(python3 $G veri/geri2.json out/g.html 2>&1); ok '[[ "$u" == *"yazildi"* ]] && grep -q "Değişiklikler" out/g.html' "ice-al edilen kaynak yeniden uretilir"
echo "senaryo: $gec geçti, $kal kaldı"
