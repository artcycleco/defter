#!/bin/bash
KOK=$(cd "$(dirname "$0")/../.." && pwd); S=${S:-$(mktemp -d)}; mkdir -p $S/v70
# 70: sahne notu (SN-) ve senden (UG-) belgeleri zaman damgasiyla degil belge ozetiyle suzulur
G=$KOK/plugins/defter/skills/karar/defter-yap.py
D=$S/v70/sahne-$$; mkdir -p $D/ham/defter $D/ham/cevap $D/docs/defterler/veri; cd $D && git init -q
cp $KOK/plugins/defter/skills/senaryo/ornek-senaryo.json docs/defterler/veri/s.json; echo '{"ad":"U"}' > docs/defterler/ayar.json
V=docs/defterler/veri/s.json; gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
say(){ python3 $G oku $V --url https://claude.ai/artifact/X --cevap ham 2>&1 | grep -cE "$1"; }
echo '{"not":"fener daha parlak","islenmedi":true,"updatedAt":"2026-10-15T10:00:00Z"}' > ham/defter/SN-S1.json
echo '{"title":"Logoyu düşün","body":"acil değil","islenmedi":true,"createdAt":"x"}' > ham/defter/UG-a.json
ok '[ "$(say SAHNE)" = 1 ]' "sahne notu ilk okumada gelir"
ok '[ "$(say SENDEN)" = 1 ]' "senden maddesi ilk okumada gelir"
python3 $G kapat $V SN-S1 "uygulandı" UG-a "tamam" >/dev/null
ok '[ "$(say "SAHNE|SENDEN")" = 0 ]' "kapatilan sahne ve senden bir daha gelmez"
echo '{"not":"fener daha parlak, sonra söner","islenmedi":true,"updatedAt":"2026-10-15T09:00:00Z"}' > ham/defter/SN-S1.json
ok '[ "$(say SAHNE)" = 1 ]' "saati geri cihazdan degisen sahne notu yine gelir"
echo '{"title":"Logoyu düşün","body":"acil değil, ama mor","islenmedi":true,"createdAt":"x"}' > ham/defter/UG-a.json
ok '[ "$(say SENDEN)" = 1 ]' "degisen senden maddesi yine gelir"
ok 'python3 -c "import json;v=json.load(open(\"$V\"));assert v[\"islendi\"][\"SN-S1\"]!=\"5465b825\""' "sahne ozeti bos ozet degil"
echo "sahne70: $gec geçti, $kal kaldı"
