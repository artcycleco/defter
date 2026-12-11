#!/bin/bash
KOK=$(cd "$(dirname "$0")/../.." && pwd); S=${S:-$(mktemp -d)}; mkdir -p $S/v70
# Surum 70 uretec sinamasi (SURUM-70.md 3. bolum, uretec maddeleri). Gercek defter-yap.py calisir.

R=${R:-$KOK}
G=${G:-$R/plugins/defter/skills/karar/defter-yap.py}
D=$S/v70/t; rm -rf $D; mkdir -p $D/veri $D/ham/cevap $D/ham/defter $D/bos/cevap; cd $D && git init -q
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
# ozet: uretecin kendi cevap_ozeti fonksiyonu (gercek kaynak ice aktarilir)
OZ="import importlib.util as u,json,sys;sp=u.spec_from_file_location('d','$G');d=u.module_from_spec(sp);sp.loader.exec_module(d)"
oz(){ python3 -c "$OZ;print(d.cevap_ozeti(json.load(open(sys.argv[1]))))" "$1"; }
satir(){ printf '%s\n' "$1" | grep -c .; }
V=veri/t.json; URL=https://claude.ai/artifact/AID

# ── 1. ozet ornekleri (kur/ozet-ornekleri.json)
ok 'python3 -c "$OZ
o=json.load(open(\"$R/kur/ozet-ornekleri.json\"))[\"ornekler\"]
assert len(o)>=11
for x in o: assert d.ozet_nesnesi(x[\"girdi\"])==x[\"nesne\"] and d.cevap_ozeti(x[\"girdi\"])==x[\"ozet\"], x"' "ozet ornekleri: nesne ve 8 hane ozet hepsi birebir"
ok 'python3 -c "$OZ
assert d.fnv1a(\"\")==\"811c9dc5\" and d.cevap_ozeti({\"choice\":\"a\",\"islenmedi\":True,\"ozet\":\"x\",\"updatedAt\":\"y\"})==d.cevap_ozeti({\"choice\":\"a\"})"' "ozet islenmedi, ozet, updatedAt alanlarini saymaz; FNV-1a tabani dogru"

cat > $V <<'J'
{"id":"t","title":"Deneme; 70","agent":"A","date":"2026-10-15","purpose":"p","url":"https://claude.ai/artifact/AID","items":[
 {"id":"K1","priority":2,"type":"design","title":"✎ Tür","why":"w","options":[{"v":"a","t":"Belgesel","d":"x"},{"v":"b","t":"Kurmaca","d":"y"}],"rec":"Belgesel","recv":"a"},
 {"id":"K2","priority":2,"type":"design","title":"✎ Süre","why":"w","options":[{"v":"a","t":"60 sn","d":"x"},{"v":"b","t":"90 sn","d":"y"}],"rec":"60","recv":"a"},
 {"id":"K3","priority":2,"type":"design","title":"✎ Müzik","why":"w","options":[{"v":"a","t":"Var","d":"x"},{"v":"b","t":"Yok","d":"y"}],"rec":"Var","recv":"a"},
 {"id":"K6","priority":3,"type":"design","title":"✎ Oyuncu","why":"w","options":[{"v":"a","t":"Ali","d":"x"},{"v":"b","t":"Deniz","d":"y"}],"rec":"Ali","recv":"a","kosul":{"madde":"K1","sik":"b"}},
 {"id":"K7","priority":3,"type":"design","title":"✎ Arşiv","why":"w","options":[{"v":"a","t":"TRT","d":"x"},{"v":"b","t":"Kendi","d":"y"}],"rec":"TRT","recv":"a","kosul":{"madde":"K1","sik":["a","c"]}},
 {"id":"R1","priority":3,"type":"report","title":"▤ Rapor","body":"b"},
 {"id":"I1","priority":3,"type":"info","title":"ⓘ Bilgi","body":"b"},
 {"id":"T1","priority":2,"type":"task","title":"☐ Kredi","why":"w","steps":[{"do":"a"},{"do":"b"}],"deliver":"d"},
 {"id":"F1","priority":2,"type":"form","title":"▦ Kısa","alanlar":[{"id":"K4","soru":"Logo?","options":[{"v":"a","t":"Lacivert"},{"v":"b","t":"Siyah"}],"recv":"a"},{"id":"K5","soru":"Yazı?","options":[{"v":"a","t":"Serif"},{"v":"b","t":"Sans"}]}]}]}
J
# ── tam yayin: taban
u=$(python3 $G $V out/t.html --yayin 2>&1)
ok '[[ -f veri/.merkez/t/taban.json ]] && python3 -c "import json,re;h=open(\"out/t.html\").read();g=json.loads(re.search(r\"id=\\\"defter\\\">\\n(.*?)\\n</script>\",h,re.S).group(1));t=json.load(open(\"veri/.merkez/t/taban.json\"));assert g[\"taban\"]==t[\"taban\"] and \"islendi\" not in g and len(t[\"maddeler\"])==9"' "uret: D.taban sayfaya gomulur, taban.json ayni ozet"
ok '[[ $(satir "$u") -le 2 && "$u" == *"files {"*"defter-"*".js"* && "$u" == *"ArtifactData set url $URL collection ajan doc_id canli"* ]]' "uret --yayin: en cok iki satir, harita ve canli yazmasi ayni mesajda"
u2=$(python3 $G $V out/t.html --yayin 2>&1); u3=$(python3 $G $V out/t.html 2>&1)
ok 'echo "$u2" | python3 -c "import sys,re,json;m=re.search(r\"files (\{.*?\});\",sys.stdin.read());k=json.loads(m.group(1));assert k and all(re.match(r\"^defter-[0-9a-f]+\.(js|css)$\",x) for x in k)" && [[ "$u3" != *"files"* && $(satir "$u3") -eq 1 ]]' "yayin haritasi yalniz --yayin ile; degismeyen ek gitmez, sayfanin kodu hep gider"
ok 'python3 -c "import json;c=json.load(open(\"veri/.merkez/t/canli.json\"));t=json.load(open(\"veri/.merkez/t/taban.json\"));assert c[\"items\"]==[] and c[\"sil\"]==[] and c[\"taban\"]==t[\"taban\"]"' "tam yayin canli birikimi sifirlar"

# ── 2. haber mesaji, belge cekmeden (oku --mesaj)
echo '{"choice":"a","label":"Belgesel","note":"kısa olsun","done":true}' > ham/cevap/K1.json
echo '{"done":true}' > ham/cevap/R1.json
echo '{"acik":true,"sorular":[{"q":"adım 2: kredi bitti"}]}' > ham/cevap/T1.json
h1=$(oz ham/cevap/K1.json); h2=$(oz ham/cevap/R1.json); h3=$(oz ham/cevap/T1.json)
M="Defteri doldurdum (t, 3 cevap): K1 ✓ Belgesel, not: kısa olsun · R1 okundu · T1 ? adım 2: kredi bitti #h K1=$h1 R1=$h2 T1=$h3"
o=$(python3 $G oku $V --mesaj "$M"); rc=$?
echo "$o" | sed 's/^/    | /'
ok '[[ $rc -eq 0 && "$o" == *"YENI    K1 ✎ Tür -> secim: Belgesel (= onerin) | not: kısa olsun"* && "$o" == *"SORU    T1"*"kredi bitti"* ]]' "oku --mesaj: cevaplar mesajdan dogrudan basilir (belge cekmeden)"
ok '[[ "$o" == *"OKUNDU  R1"* ]] && python3 -c "import json;v=json.load(open(\"$V\"));assert \"R1\" not in [m[\"id\"] for m in v[\"items\"]] and v[\"islendi\"][\"R1\"]==\"$h2\""' "notsuz rapor oku'da kendiliginden okundu kapanir, ozeti haritaya"
o=$(echo "$M" | python3 $G oku $V --mesaj-dosya -)
ok '[[ "$o" == *"BEKLIYOR K1"* && "$o" != *"OKUNDU"* ]]' "--mesaj-dosya - stdin; islenmemis cevap ikinci okumada BEKLIYOR"
# kapat haritayi gunceller; kosulu tutmayan cocuk kendiliginden kapanir
r=$(python3 $G tur $V <<'T'
- K1 belgesel secildi, kisa kurgu
= T1 Kredi yuklendi, devam et
T
)
ok '[[ $(satir "$r") -le 2 && "$r" == *"kapandi (1 kendiliginden)"*"1 yanitlandi"* ]]' "tur: kapat ve yanitla tek satir ozet"
ok 'python3 -c "import json;v=json.load(open(\"$V\"));i=[m[\"id\"] for m in v[\"items\"]];k={x[\"id\"]:x for x in v[\"kararlar\"]};assert v[\"islendi\"][\"K1\"]==\"$h1\" and v[\"islendi\"][\"T1\"]==\"$h3\" and \"K6\" not in i and \"K7\" in i and k[\"K6\"][\"gereksiz\"] and \"kosul tutmadi\" in k[\"K6\"][\"y\"], (i,k.get(\"K6\"))"' "kapat ve yanitla islendi haritasina ozet yazar; kosulu tutmayan K6 gereksiz kapanir, tutan K7 kalir"
o=$(python3 $G oku $V --mesaj "$M"); rc=$?
ok '[[ $rc -eq 0 && "$o" == *"hepsi islendi"* ]]' "ayni haber ikinci kez: hepsi islendi, cikis 0"

# ── EKSIK: mesajda olup cekilmeyen belge (gec kaydolan belge)
echo '{"choice":"b","label":"90 sn","done":true,"islenmedi":true}' > $S/v70/K2.json; h4=$(oz $S/v70/K2.json)
M2="Defteri doldurdum (t, 1 cevap): K2 ✓ 90 sn #h K2=$h4"
o=$(python3 $G oku $V --cevap ham --mesaj "$M2"); rc=$?
ok '[[ $rc -eq 3 && "$o" == *"EKSIK   K2"*"list"* ]]' "mesajda olup cekilmeyen ID: EKSIK, tam liste talimati, cikis 3"
cp $S/v70/K2.json ham/cevap/K2.json
o=$(python3 $G oku $V --cevap ham --mesaj "$M2"); rc=$?
ok '[[ $rc -eq 0 && "$o" == *"YENI    K2"*"90 sn"* && "$o" != *EKSIK* ]]' "gec kaydolan belge gelince oku onu basar"
# saati 10 dk geri belge: zaman damgasi degil ozet karar verir
eski=$(date -u -d '-10 min' +%Y-%m-%dT%H:%M:%SZ)
printf '{"choice":"a","label":"Var","done":true,"doneAt":"%s","updatedAt":"%s","islenmedi":true}' $eski $eski > ham/cevap/K3.json
o=$(python3 $G oku $V --cevap ham)
ok '[[ "$o" == *"YENI    K3"*"Var"* && "$o" == *'"'"'query where [["islenmedi","==",true]]'"'"'* ]]' "saati 10 dk geri belge de basilir; sonraki sorgu sabit islenmedi"
# iki cihaz ayni madde: son yazan tek satirda; eski cihazin mesaji EKSIK ile tam listeye gider
echo '{"choice":"a","label":"60 sn","note":"telefondan","done":true,"islenmedi":true}' > ham/cevap/K2.json
o=$(python3 $G oku $V --cevap ham)
ok '[[ $(echo "$o" | grep -cE "^  (YENI|BEKLIYOR) +K2 ") -eq 1 && "$o" == *"YENI    K2"*"60 sn"*"telefondan"* ]]' "iki cihazdan ayni madde: son yazilan tek satir, yeniden YENI"
o=$(python3 $G oku $V --cevap ham --mesaj "$M2"); rc=$?
ok '[[ $rc -eq 3 && "$o" == *"EKSIK   K2"* ]]' "eski cihazin mesajindaki ozet belgede yoksa EKSIK (tam liste yolu)"
# islendikten sonra degisen cevap yeniden cikar
python3 $G tur $V >/dev/null <<'T'
- K2 60 sn uygulandi
- K3 muzik eklendi
T
echo '{"choice":"b","label":"Yok","done":true,"islenmedi":true}' > ham/cevap/K3.json
o=$(python3 $G oku $V --cevap ham)
ok '[[ "$o" == *"DEGISTI K3"*"Yok"* && "$o" != *" K2 "* ]]' "islendikten sonra degisen cevap DEGISTI ile yeniden cikar; degismeyen cikmaz"
echo '{"acik":true,"sorular":[{"q":"adım 2: kredi bitti"},{"q":"hangi kart?"}]}' > ham/cevap/T1.json
o=$(python3 $G oku $V --cevap ham)
ok '[[ "$o" == *"SORU    T1"*"hangi kart?"* ]]' "yanitlanan soruya yeni soru eklenince yeniden basilir"

# ── sifir bekcisi
o=$(python3 $G oku $V --cevap bos --tetik); rc=$?
ok '[[ $rc -eq 3 && "$o" == *"SIFIR: "*"tam liste"* ]]' "sifir bekcisi: --tetik ve islenecek cevap yok: SIFIR, cikis 3"

# ── form alanlari ayri karar
echo '{"choice":"b","label":"Siyah","done":true,"islenmedi":true}' > ham/cevap/K4.json
echo '{"choice":"a","label":"Serif","note":"ince","done":true,"islenmedi":true}' > ham/cevap/K5.json
o=$(python3 $G oku $V --cevap ham)
ok '[[ "$o" == *"YENI    K4 Logo?"*"Siyah"* && "$o" == *"YENI    K5 Yazı?"*"ince"* ]]' "form: her alan ayri cevap gibi basilir"
python3 $G tur $V >/dev/null <<< "- K4 siyah logo"
ok 'python3 -c "import json;v=json.load(open(\"$V\"));f=[m for m in v[\"items\"] if m[\"id\"]==\"F1\"][0];assert [a[\"id\"] for a in f[\"alanlar\"]]==[\"K5\"]"' "form alani kapaninca formdan cikar, form kalir"
python3 $G tur $V >/dev/null <<< "- K5 serif ince"
ok 'python3 -c "import json;v=json.load(open(\"$V\"));assert \"F1\" not in [m[\"id\"] for m in v[\"items\"]]"' "son alan kapaninca form kapanir"

# ── 71: Merkez yok. Ayarda merkez olsa da oku ona dokunmaz; eski bayraklar yok sayilir; oturum-sonu yok
echo '{"ad":"Kullanıcı","merkez":"https://claude.ai/artifact/MRK"}' > veri/ayar.json
o=$(python3 $G oku $V --cevap ham); rc=$?
ok '[[ $rc -eq 0 && "$o" != *"MERKEZ"* && "$o" != *"MRK"* ]]' "71: Merkez ayari olsa da oku biter, Merkez'e dokunmaz"
o=$(python3 $G oku $V --cevap ham --merkez-yok --merkez mrk); rc=$?
ok '[[ $rc -eq 0 ]]' "71: eski --merkez ve --merkez-yok bayraklari yok sayilir"
python3 $G oturum-sonu $V --durum x >/dev/null 2>&1; rc=$?
ok '[[ $rc -ne 0 ]]' "71: oturum-sonu komutu yok"
rm veri/ayar.json

# ── 5. tur dilbilgisi
r=$(python3 $G tur $V --durum "tur deneniyor" <<'T'
# yorum satiri
+ N1 d! Hangi film türü? | Belgesel* :: gerçek | Kurmaca | Yapma
  ? Film türü bütçeyi belirler.
+ N2 ✎!! ?N1=b,c Kurmacada oyuncu? | Ali | Deniz*
+ N3 ⚙ Karar (ajan): webp kullanıyorum
+ N4 r Hafta raporu
  > #### Yaptım
  > Şunu yaptım.
+ N5 g Kredi yükle
  - Ayarlar > Fatura => bakiye görünür
  - 10 $ yükle
  => bakiye ekran görüntüsü
+ N6 ▦ Kısa sorular
  N7 Logo rengi? | Lacivert* | Siyah
  N8 Yazı tipi? | Serif | Sans*
+ N9 d @metin Ana başlık "Sanat burada" -> "Sanat, burada ve şimdi"
+ N10 d @ad Defterin adı | Atölye* | Kulis | Masa
+ N11 d @evethayir Yayına alayım mı?
+ N12 d @renk Vurgu rengi | #1d3557* | #e63946
+ N13 i Bilgi notu
  > tek satır
+ N14 d Barındırma
  ölçüt: Fiyat, Hız
  Vercel* | 20 $ | hızlı
  Netlify | 19 $ | orta
~ N3 priority=1
~ N13 due=2026-10-20
T
)
echo "$r" | sed 's/^/    | /'
J70='import json;v=json.load(open("veri/t.json"));m={x["id"]:x for x in v["items"]}'
ok '[[ $(satir "$r") -le 2 && "$r" == *"12 eklendi"*"2 degisti"* ]]' "tur ciktisi tek satir sayilar"
ok 'python3 -c "$J70;n=m[\"N1\"];assert n[\"type\"]==\"design\" and n[\"priority\"]==1 and n[\"recv\"]==\"a\" and n[\"options\"][0]=={\"v\":\"a\",\"t\":\"Belgesel\",\"d\":\"gerçek\"} and n[\"why\"].startswith(\"Film\") and n[\"title\"]==\"✎ Hangi film türü?\" and n[\"rec\"]"' "tur +: tur harfi, ! acil, sik, * onerilen, :: aciklama, ? neden"
ok 'python3 -c "$J70;n=m[\"N2\"];assert n[\"priority\"]==2 and n[\"kosul\"]=={\"madde\":\"N1\",\"sik\":[\"b\",\"c\"]} and n[\"recv\"]==\"b\""' "tur: !! bu hafta, ?N1=b,c kosul"
ok 'python3 -c "$J70;assert m[\"N3\"][\"type\"]==\"tech\" and m[\"N3\"][\"priority\"]==1 and m[\"N4\"][\"type\"]==\"report\" and m[\"N4\"][\"body\"]==\"#### Yaptım\nŞunu yaptım.\" and m[\"N13\"][\"type\"]==\"info\" and m[\"N13\"][\"due\"]==\"2026-10-20\""' "tur: ⚙ teknik, rapor ve bilgi govdesi (> satirlari), ~ alan=deger"
ok 'python3 -c "$J70;n=m[\"N5\"];assert n[\"type\"]==\"task\" and n[\"steps\"]==[{\"do\":\"Ayarlar > Fatura\",\"see\":\"bakiye görünür\"},{\"do\":\"10 $ yükle\"}] and n[\"deliver\"]==\"bakiye ekran görüntüsü\""' "tur: gorev adimlari (- adim => gorulen) ve => teslim"
ok 'python3 -c "$J70;n=m[\"N6\"];assert n[\"type\"]==\"form\" and n[\"alanlar\"]==[{\"id\":\"N7\",\"soru\":\"Logo rengi?\",\"options\":[{\"v\":\"a\",\"t\":\"Lacivert\"},{\"v\":\"b\",\"t\":\"Siyah\"}],\"recv\":\"a\"},{\"id\":\"N8\",\"soru\":\"Yazı tipi?\",\"options\":[{\"v\":\"a\",\"t\":\"Serif\"},{\"v\":\"b\",\"t\":\"Sans\"}],\"recv\":\"b\"}]"' "tur: form alanlari (ID Soru? | a* | b)"
ok 'python3 -c "$J70;n=m[\"N14\"];assert n[\"tablo\"]=={\"olcutler\":[\"Fiyat\",\"Hız\"],\"satirlar\":{\"a\":[\"20 $\",\"hızlı\"],\"b\":[\"19 $\",\"orta\"]}} and n[\"recv\"]==\"a\" and [o[\"t\"] for o in n[\"options\"]]==[\"Vercel\",\"Netlify\"]"' "tur: karsilastirma (olcut: ve Sik* | hucre satirlari)"
ok 'python3 -c "$J70;n=m[\"N9\"];assert n[\"title\"]==\"✎ Ana başlık\" and \"| Sanat burada | Sanat, burada ve şimdi |\" in n[\"body\"] and [o[\"t\"] for o in n[\"options\"]]==[\"Böyle kalsın\",\"Önerilen\",\"Kendi metnim\"] and n[\"options\"][0][\"yapma\"] and n[\"recv\"]==\"b\""' "kalip @metin: simdiki ve onerilen tablo, uc sik, Böyle kalsın = yapma"
ok 'python3 -c "$J70;a=m[\"N10\"][\"options\"];e=m[\"N11\"][\"options\"];r=m[\"N12\"][\"options\"];assert len(a)==4 and a[-1][\"yapma\"] and [o[\"t\"] for o in e]==[\"Evet\",\"Hayır\"] and e[1][\"yapma\"] and r[0][\"d\"]==\"Renk kodu #1d3557\" and r[-1][\"yapma\"]"' "kaliplar @ad, @evethayir, @renk: Yapma sikki korunur"
u=$(python3 $G $V out/t.html --ayrinti 2>&1)
ok '[[ "$u" == *yazildi* && "$u" != *"N10: 4 secenek"* && "$u" != *HATA* ]]' "tur maddeleri uretilir; yapma sikki uc sik sinirina sayilmaz"
e=$(python3 $G tur $V 2>&1 <<'T'
+ X1 d Bir soru | a | b
? yanlis girinti
T
); rc=$?
ok '[[ $rc -ne 0 && "$e" == *"hicbir sey yazilmadi"*"taninmadi"* ]] && ! grep -q "\"X1\"" $V' "tur: taninmayan satir varsa hicbir sey yazilmaz"
e=$(printf '+ X2 d Soru — uzun tire\n' | python3 $G tur $V 2>&1); rc=$?
ok '[[ $rc -ne 0 && "$e" == *"uzun tire"* ]]' "tur: uzun tire reddedilir"
e=$(printf '+ K1 d Eski id yeniden\n' | python3 $G tur $V 2>&1); rc=$?
ok '[[ $rc -ne 0 && "$e" == *"daha once kullanildi"* ]]' "tur: kapanmis id yeniden kullanilamaz"

# ── rapor tur'da da kendiliginden kapanir; kosullu cocuk tur ile kapanir
echo '{"done":true,"islenmedi":true}' > ham/cevap/N4.json
echo '{"choice":"a","label":"Belgesel","done":true,"islenmedi":true}' > ham/cevap/N1.json
python3 $G oku $V --cevap ham --kuru >/dev/null
ok '! [[ -f ham/x ]] && python3 -c "$J70;assert \"N4\" in m"' "oku --kuru hicbir sey yazmaz (tarama icin)"
python3 $G oku $V --cevap ham >/dev/null; echo '{"done":true,"islenmedi":true}' > ham/cevap/N13.json
python3 -c "import json;p='veri/.merkez/t/cevaplar.json';c=json.load(open(p));c['N13']={'done':True,'islenmedi':True};json.dump(c,open(p,'w'))"
r=$(python3 $G tur $V <<< "- N1 belgesel")
ok 'python3 -c "$J70;k={x[\"id\"]:x for x in v[\"kararlar\"]};assert \"N2\" not in m and k[\"N2\"][\"gereksiz\"] and \"N13\" not in m and k[\"N13\"][\"y\"]==\"okundu\" and \"N4\" not in m"' "tur: kosulu tutmayan cocuk (N2) gereksiz, notsuz bilgi (N13) okundu kapanir"

# ── canli.json birikim ve taban
python3 $G $V out/t.html --yayin >/dev/null 2>&1
TB=$(python3 -c "import json;print(json.load(open('veri/.merkez/t/taban.json'))['taban'])")
printf '+ C1 d Yeni soru bir | x* | y\n' | python3 $G tur $V >/dev/null
printf '+ C2 d Yeni soru iki | x* | y\n~ N9 priority=1\n- N3 webp tamam\n' | python3 $G tur $V >/dev/null
ok 'python3 -c "import json;c=json.load(open(\"veri/.merkez/t/canli.json\"));i=[m[\"id\"] for m in c[\"items\"]];assert i==[\"N9\",\"C1\",\"C2\"] or sorted(i)==[\"C1\",\"C2\",\"N9\"], i;assert c[\"sil\"]==[\"N3\"] and c[\"taban\"]==\"$TB\" and c[\"surum\"]>=3 and c[\"islendi\"][\"K1\"]"' "canli.json birikimli: yeni ve degisen maddeler, sil, taban, islendi"
ok 'python3 -c "import json;c=json.load(open(\"veri/.merkez/t/canli.json\"));r=c[\"rozet\"];assert r[\"durum\"] and isinstance(r[\"bekleyen\"],list) and r[\"at\"]"' "canli rozet: durum, bekleyen, at"
r=$(printf '~ C1 ekler=[{"url":"ekler/t/yeni.pdf","ad":"Yeni"}]\n' | python3 $G tur $V)
ok '[[ "$r" == *"yeni dosya"*"tam yayin gerekli"* ]]' "yeni dosya canli belgeyle gitmez: tam yayin gerekli"
printf '~ C1 ekler=-\n' | python3 $G tur $V >/dev/null
python3 -c "print('+ B1 r Buyuk rapor'); [print('  > ' + 'x'*150) for _ in range(1100)]" > $S/v70/buyuk.txt
r=$(python3 $G tur $V $S/v70/buyuk.txt)
ok '[[ "$r" == *"150 KB"*"tam yayin gerekli"* ]]' "birikim 150 KB'i gecince tam yayin gerekli"
printf -- '- B1 silindi\n' | python3 $G tur $V >/dev/null
# taban yoksa (70 ile yayinlanmamis defter) canli yazilmaz
mv veri/.merkez/t/taban.json $S/v70/taban.yedek; r=$(printf '+ C3 d Bir | a | b\n' | python3 $G tur $V)
ok '[[ "$r" == *"taban yok"*"tam yayin gerekli"* && "$r" != *"doc_id canli"* ]]' "taban yoksa canli yazmasi istenmez, tam yayin istenir"
mv $S/v70/taban.yedek veri/.merkez/t/taban.json

# ── 20 uyarisi
python3 -c "[print('+ Z%d d Dolgu soru %d | a* | b' % (i, i)) for i in range(25)]" | python3 $G tur $V > $S/v70/yirmi.txt
ok 'grep -q "acik karar [0-9]* > 20" $S/v70/yirmi.txt && [[ $(grep -c . $S/v70/yirmi.txt) -le 2 ]]' "acik karar 20'yi gecince uyari (ikinci satir)"

# ── sessiz cikti: komutlar basarida en cok iki satir
c1=$(python3 $G kapat $V Z1 "tamam"); c2=$(python3 $G yanitla $V Z2 "soru" "yanit"); c3=$(echo '{"id":"Z3","priority":3}' | python3 $G ekle $V -)
c4=$(python3 $G $V out/t.html 2>&1); c5=$(printf -- '- Z4 tamam\n' | python3 $G tur $V)
ok '[[ $(satir "$c1") -le 2 && $(satir "$c2") -le 2 && $(satir "$c3") -le 2 && $(satir "$c4") -le 2 && $(satir "$c5") -le 2 ]]' "sessiz cikti: kapat, yanitla, ekle, uret, tur en cok iki satir"
c6=$(python3 $G $V out/t.html --ayrinti 2>&1)
ok '[[ $(satir "$c6") -gt 2 && "$c6" == *"uyari:"* ]]' "--ayrinti eski uzun ciktiyi verir"

# ── toplu sahne
cp $R/plugins/defter/skills/senaryo/ornek-senaryo.json veri/f.json
r=$(python3 $G sahne veri/f.json --toplu - <<'T'
S3 sure 25
S2 kimler Ali,Deniz
S1 not Daha karanlık olsun
S2 kare ekler/kisa-film/s2.png|Başlangıç
T
)
ok '[[ $(satir "$r") -eq 1 ]] && python3 -c "import json;v=json.load(open(\"veri/f.json\"));s={x[\"id\"]:x for b in v[\"senaryo\"][\"bolumler\"] for x in b[\"sahneler\"]};assert s[\"S3\"][\"sure\"]==25 and s[\"S2\"][\"kimler\"]==[\"Ali\",\"Deniz\"] and s[\"S1\"][\"alanlar\"][\"Not\"]==\"Daha karanlık olsun\" and s[\"S2\"][\"kareler\"][-1]=={\"url\":\"ekler/kisa-film/s2.png\",\"ad\":\"Başlangıç\"}"' "toplu sahne: sure, kimler, not, kare tek cagrida"
cp veri/f.json $S/v70/f.once; e=$(printf 'S3 sure 30\nS9 sure 5\n' | python3 $G sahne veri/f.json --toplu - 2>&1); rc=$?
ok '[[ $rc -ne 0 && "$e" == *"S9 yok"* ]] && cmp -s veri/f.json $S/v70/f.once' "toplu sahne: hatali satir varsa hicbiri yazilmaz"

# ── isci istemleri
for is in tam-okuma yukselt; do eval "i_${is//-/_}=\$(python3 $G isci $is $V)"; done; i_t=$(python3 $G isci tarama veri)
ok '[[ "$i_tam_okuma" == *"ArtifactData list url $URL collection cevap"*"collection defter"*"oku $V --cevap .merkez/ham/t"*"Don:"* && "$i_tam_okuma" == *"15 satir"* ]]' "isci tam-okuma: list, oku, en cok 15 satir donus"
ok '[[ "$i_yukselt" == *"oku $V"*"--yayin"*"paralel"*"Artifact publish"*"ArtifactData set"* ]]' "isci yukselt: once oku, uret --yayin, publish ile canli yazmasi paralel"
ok '[[ "$i_t" == *"t: ArtifactData query where [[\"islenmedi\",\"==\",true]]"*"--kuru"* && "$i_t" == *"15 satir"* ]]' "isci tarama: butun defterlerde islenmedi sorgusu, --kuru oku"
ok '! python3 $G isci merkez $V >/dev/null 2>&1 && ! python3 $G isci yok >/dev/null 2>&1' "71: isci merkez yok; bilinmeyen is reddedilir"

# ── geri uyum: surum 56 kaynagi ve mesaji
mkdir -p eski/ham/cevap
cat > eski/e.json <<'J'
{"id":"e","title":"Eski","agent":"A","date":"2026-10-01","purpose":"p","url":"https://claude.ai/artifact/EID","items":[
 {"id":"D2","priority":2,"type":"design","title":"✎ Açık","why":"w","options":[{"v":"a","t":"A","d":"x"},{"v":"b","t":"B","d":"y"}],"rec":"A","recv":"a"}],
 "kararlar":[{"id":"D1","t":"Kapalı","l":"A","at":"2026-10-14T10:00:00Z","y":"yapildi"}]}
J
echo '{"q":"Kapalı","choice":"a","label":"A","doneAt":"2026-10-14T10:00:00Z"}' > eski/ham/cevap/D1.json
echo '{"q":"Açık","choice":"b","label":"B","doneAt":"2026-10-14T11:00:00Z"}' > eski/ham/cevap/D2.json
o=$(python3 $G oku eski/e.json --mesaj "Defteri doldurdum: D2 tamamlandı. Defteri oku ve işle."); rc=$?
ok '[[ $rc -eq 3 && "$o" == *"ESKI MESAJ"*"list"* ]]' "eski sayfa mesaji (ozetsiz): tam liste yolu, cikis 3"
o=$(python3 $G oku eski/e.json --cevap eski/ham --mesaj "Defteri doldurdum: D2 tamamlandı.")
ok '[[ "$o" == *"YENI    D2"* && "$o" != *"D1"* && "$o" == *"sonraki okuma: list"* ]] && python3 -c "import json;v=json.load(open(\"eski/e.json\"));assert \"D1\" in v[\"islendi\"] and \"D2\" not in v[\"islendi\"]"' "ilk 70 okumasi: kapali cevap haritaya islenmis yazilir, acik cevap basilir, eski belge icin list"
u=$(python3 $G eski/e.json eski/e.html 2>&1); python3 $G ice-al eski/e.html eski/geri.json >/dev/null
ok '[[ "$u" == *yazildi* ]] && python3 -c "import json;v=json.load(open(\"eski/geri.json\"));assert \"taban\" not in v and v[\"items\"][0][\"id\"]==\"D2\""' "surum 56 kaynagi uretilir; ice-al taban'i kaynaga almaz"

# ── duzeltme sinamalari: form dogrudan kapanir, eslesmeyen sik cocuklara dokunmaz, mesajla baslayan eski defter
mkdir -p uc/ham/cevap
cat > uc/u.json <<'J'
{"id":"u","title":"Uc","agent":"A","date":"2026-10-01","purpose":"p","url":"https://claude.ai/artifact/UID","items":[
 {"id":"P1","priority":2,"type":"design","title":"✎ Ana","why":"w","options":[{"v":"a","t":"Bir","d":"x"},{"v":"b","t":"İki","d":"y"}],"rec":"Bir","recv":"a"},
 {"id":"P2","priority":3,"type":"design","title":"✎ Çocuk","why":"w","options":[{"v":"a","t":"X","d":"x"},{"v":"b","t":"Y","d":"y"}],"rec":"X","recv":"a","kosul":{"madde":"P1","sik":"b"}},
 {"id":"F9","priority":2,"type":"form","title":"▦ Form","alanlar":[{"id":"A1","soru":"S1?","options":[{"v":"a","t":"E"}]},{"id":"A2","soru":"S2?","options":[{"v":"a","t":"E"}]}]}],
 "kararlar":[{"id":"P0","t":"Eski","l":"x","at":"2026-10-10T10:00:00Z","y":"yapildi"}]}
J
echo '{"q":"Eski","choice":"a","doneAt":"2026-10-10T10:00:00Z"}' > uc/ham/cevap/P0.json
python3 $G oku uc/u.json --mesaj "Defteri doldurdum (u, 1 cevap): P1 ✓ Bambaşka bir a… #h P1=0000abcd" >/dev/null
printf -- '- P1 uygulandi\n- F9 form toptan kapandi\n' | python3 $G tur uc/u.json >/dev/null
ok 'python3 -c "import json;v=json.load(open(\"uc/u.json\"));i=[m[\"id\"] for m in v[\"items\"]];k={x[\"id\"]:x for x in v[\"kararlar\"]};assert \"P2\" in i and \"F9\" not in i and k[\"A1\"][\"y\"] and k[\"A2\"][\"y\"], (i, list(k))"' "mesajdaki sik adi eslesmezse kosullu cocuk kapanmaz; form dogrudan kapaninca alanlari da kapanir"
o=$(python3 $G oku uc/u.json --cevap uc/ham)
ok '[[ "$o" != *"DEGISTI P0"* && "$o" != *"UYARI   P0"* ]]' "ilk okuma mesajla basladiysa da eski kapali belge DEGISTI sayilmaz"

# ── beceri: SKILL.md cekirdegi
SK=$R/plugins/defter/skills/karar/SKILL.md
ok '[[ $(wc -c < $SK) -le 5632 ]] && ! grep -q "—" $SK && grep -q "oku" $SK && grep -q " tur " $SK && grep -q "ajan/canli" $SK && grep -q "haiku" $SK' "SKILL.md cekirdegi en cok 5,5 KB, uzun tire yok, tur akisi ve isci var"
ok '! grep -q "—" $R/plugins/defter/skills/karar/AYRINTI.md $R/plugins/defter/skills/senaryo/SKILL.md && ( for k in tur mesaj canli isci ayar risk kisisel yukselt; do python3 $G yardim $k | grep -q "^## " || exit 1; done )' "yardim konulari (tur, mesaj, canli, isci, ayar, risk, kisisel, yukselt) AYRINTI.md'de"
echo "uretec70: $gec geçti, $kal kaldı"
