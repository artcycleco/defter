#!/bin/bash
# 71 goc: eski kopya, Merkez, eski kanca temizlenir; eski sablonla yayinlanmis defter listelenir. Kullanim: bash test-goc.sh
KOK=$(cd "$(dirname "$0")/.." && pwd); B=$KOK/plugins/defter/skills; G=$B/karar/defter-yap.py
P=$(mktemp -d) && cd "$P" || exit 1
g=0; k=0; ok(){ if eval "$1"; then g=$((g+1)); else k=$((k+1)); echo "KALDI $2"; fi; }
# eski proje: 70 kopyasi (eski sablon, guncelle.py, merkez/), eski arastirma becerisi, kanca, Merkez ayari
mkdir -p .claude/skills/defter/merkez .claude/skills/arastirma docs/defterler/veri
cp $B/karar/* .claude/skills/defter/ 2>/dev/null; sed -i '2s/şablon sürümü: [0-9]*/şablon sürümü: 70/' .claude/skills/defter/karar-defteri.html
printf -- '---\nname: defter\ndescription: proje aciklamasi\n---\n> Kaynak: karar-defteri (özel)\nMerkez satiri: isci merkez\n' > .claude/skills/defter/SKILL.md
echo "eski" > .claude/skills/defter/guncelle.py; echo x > .claude/skills/defter/merkez/merkez-yap.py
printf -- '---\nname: arastirma\ndescription: proje arastirma\n---\n3. git clone --depth 1 https://ornek\n' > .claude/skills/arastirma/SKILL.md
echo '{"hooks":{"SessionStart":[{"hooks":[{"type":"command","command":"python3 .claude/skills/defter/guncelle.py"}]},{"hooks":[{"type":"command","command":"echo baska"}]}]}}' > .claude/settings.json
echo '{"ad":"Kullanıcı","merkez":"https://claude.ai/artifact/MRK"}' > docs/defterler/ayar.json
echo '{"id":"x","title":"X","agent":"a","date":"2026-01-01","purpose":"p","items":[{"id":"K1","priority":3,"type":"info","title":"ⓘ Bil","why":"w"}],"url":"https://claude.ai/artifact/XX","sablon":70}' > docs/defterler/veri/x.json
echo '{"id":"y","title":"Y","agent":"a","date":"2026-01-01","purpose":"p","items":[],"kapandi":"2026-01-02"}' > docs/defterler/veri/y.json
o=$(python3 $G goc .)
ok '[[ "$o" == *"ESKI sil"*guncelle.py* && "$o" == *"ESKI sil"*merkez* ]]' "guncelle.py ve merkez/ bulunur"
ok '[[ "$o" == *"ESKI kopya"* && "$o" == *"ESKI beceri"* && "$o" == *"ESKI kanca"* && "$o" == *"ESKI ayar"* ]]' "eski kopya, beceri, kanca, ayar bulunur"
ok '[[ "$o" == *"YUKSELT x (a): sablon 70"* && "$o" != *"YUKSELT y"* ]]' "eski sablonlu acik defter listelenir, kapanmis listelenmez"
ok '[[ -f .claude/skills/defter/guncelle.py ]]' "goc --uygula olmadan hicbir sey silinmez"
python3 $G goc . --uygula >/dev/null
ok '[[ ! -e .claude/skills/defter/guncelle.py && ! -e .claude/skills/defter/merkez ]]' "--uygula guncelle.py ve merkez/ siler"
ok 'grep -q "şablon sürümü: 71" .claude/skills/defter/karar-defteri.html && cmp -s $G .claude/skills/defter/defter-yap.py' "eski kopya yeni surumle degisir"
ok 'head -3 .claude/skills/defter/SKILL.md | grep -q "proje aciklamasi" && ! grep -q "isci merkez" .claude/skills/defter/SKILL.md' "SKILL.md: projedeki ad ve aciklama kalir, govde yenilenir"
ok 'grep -q "proje arastirma" .claude/skills/arastirma/SKILL.md && ! grep -q "git clone" .claude/skills/arastirma/SKILL.md' "eski arastirma becerisinde indirme talimati kalkar"
ok '! grep -q guncelle.py .claude/settings.json && grep -q "echo baska" .claude/settings.json' "guncelle.py kancasi kalkar, baska kanca kalir"
ok 'python3 -c "import json;v=json.load(open(\"docs/defterler/ayar.json\"));assert \"merkez\" not in v and v[\"ad\"]==\"Kullanıcı\""' "ayardan merkez kalkar, ad kalir"
o=$(python3 $G goc .)
ok '[[ "$o" != *ESKI* && "$o" == *"YUKSELT x"* ]]' "ikinci goc: yerel iz yok, yalniz yukseltme"
python3 $G docs/defterler/veri/x.json docs/defterler/x.html --yayin >/dev/null 2>&1
ok 'python3 -c "import json;v=json.load(open(\"docs/defterler/veri/x.json\"));assert v[\"sablon\"]==71 and v[\"items\"][0][\"id\"]==\"K1\""' "tam yayin kaynaga sablon yazar, maddeler aynen kalir"
o=$(python3 $G goc .)
ok '[[ "$o" == "goc: temiz"* ]]' "yukseltmeden sonra goc temiz: $o"
# kendi klasorundeki eski kanca dosyasi da silinir (eski kanca yeni surumu kopyalayinca)
Q=$(mktemp -d) && mkdir -p $Q/.claude/skills/defter && cp $B/karar/defter-yap.py $B/karar/karar-defteri.html $Q/.claude/skills/defter/ && echo x > $Q/.claude/skills/defter/guncelle.py
o=$(python3 $Q/.claude/skills/defter/defter-yap.py goc $Q --uygula)
ok '[[ ! -e $Q/.claude/skills/defter/guncelle.py && -f $Q/.claude/skills/defter/defter-yap.py ]]' "ureteçin kendi klasorundeki guncelle.py silinir, kendisi kalir"
echo "goc: $g geçti, $k kaldı"
