#!/bin/bash
# Sürüm 75: satır listesi, masaüstünde iki sütun, sırayla cevaplama akışı, gönder ekranı, haber düğmesi.
# Çalıştır: bash test-75.sh <playwright-core kurulu klasör> [beceri klasörü]
T=${1:?playwright-core kurulu klasor}; B=${2:-$(cd "$(dirname "$0")/../plugins/defter/skills/karar" && pwd)}; G="python3 $B/defter-yap.py"
H0=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); mkdir -p $D/docs/defterler/veri; cd $D; git init -q; echo '{"ad":"U"}' > docs/defterler/ayar.json
gec=0; kal=0; ok(){ if eval "$1"; then gec=$((gec+1)); echo "GEÇTİ $2"; else kal=$((kal+1)); echo "KALDI $2"; fi; }
python3 - <<'P'
import json
i=[{"id":"K%d"%n,"type":"design","priority":1 if n==1 else 3,"title":"Karar %d"%n,"why":"Neden %d."%n,"options":[{"v":"a","t":"Birinci yol"},{"v":"b","t":"İkinci yol"}],"recv":"a"} for n in range(1,17)]
i+=[{"id":"R1","type":"report","priority":3,"title":"Rapor","body":"\n\n".join(["Uzun rapor metni burada durur. "*8]*20)},{"id":"T1","type":"task","priority":2,"title":"Görev","why":"g","steps":["Bir","İki"],"deliver":"d"}]
json.dump({"id":"s75","title":"Deneme 75","agent":"a","date":"2026-12-24","purpose":"p","items":i},open('docs/defterler/veri/s.json','w'),ensure_ascii=False)
P
$G docs/defterler/veri/s.json docs/defterler/s.html --tek >/dev/null 2>&1
# canlı belge için sayfaya sabit taban
python3 - docs/defterler/s.html <<'P'
import sys,re,json
p=sys.argv[1];t=open(p,encoding='utf-8').read();m=re.search(r'(<script type="application/json" id="defter">\s*)(.*?)(\s*</script>)',t,re.S);v=json.loads(m.group(2).replace('<\\/','</'));v["taban"]="abc12345"
open(p,'w',encoding='utf-8').write(t[:m.start(2)]+json.dumps(v,ensure_ascii=False).replace('</','<\\/')+t[m.end(2):])
P
C=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}
(cd $T && node "$H0/v75/test75-sayfa.cjs" $T $C $D/docs/defterler/s.html 2>&1 | tail -1) > $D/r.json
py(){ python3 -c "import json;r=json.load(open('$D/r.json'));$1" 2>&1 | tail -1 | cut -c1-${KES:-400} | grep -v "^$" >&2; [ ${PIPESTATUS[0]} -eq 0 ]; }
ok 'py "assert r[\"iki\"] and r[\"yanyana\"],r"' "masaustunde liste solda, secili kart sagda"
ok 'py "assert r[\"satirAlt\"]==\"Önerim: Birinci yol\",r[\"satirAlt\"]"' "satirda onerim gorunur"
ok 'py "assert r[\"tikla\"]==\"K3\" and r[\"tekSecili\"]==\"1/1\",r"' "satira dokununca kart sagda acilir, tek secili"
ok 'py "assert r[\"satirSecim\"]==\"İkinci yol\",r[\"satirSecim\"]"' "secim satirda hemen gorunur"
ok 'py "assert r[\"yapisik\"]"' "liste kayarken kart ekranda kalir"
ok 'py "assert r[\"sonraki\"]==\"K4\",r[\"sonraki\"]"' "tamamlayinca siradaki kart secilir"
ok 'py "assert r[\"canli\"]==[True,\"note-K4\",\"yarım cümle\",2,5,1],r[\"canli\"]"' "yazarken ajan yazarsa not, imlec ve kart yerinde"
ok 'py "a=r[\"jk\"];assert a[0]!=a[1] and a[2]==a[0],a"' "j ve k secimi gezdirir"
ok 'py "assert r[\"hash\"]==\"K7\",r[\"hash\"]"' "baglantiyla gelince o kart secilir"
ok 'py "assert r[\"surukle\"]"' "satir surukleyip siralanir"
ok 'py "assert r[\"yazdir\"]==[0,0],r[\"yazdir\"]"' "yazdirirken butun kartlar tam ve tek sutun"
ok 'py "assert r[\"daral\"]==[False,0],r[\"daral\"]"' "pencere daralinca tek sutuna doner"
ok 'py "assert r[\"kapaliAyar\"] is False"' "ayardan iki sutun kapanir"
ok 'py "assert r[\"baslikBir\"]==\"0\" and r[\"ustteAd\"]==\"1\",r"' "defter adi bir kez: ust cubukta ancak kaydirinca"
ok 'py "assert r[\"haberBos\"] and r[\"haberSay\"]==\"1\" and r[\"telHaber\"]==\"none\",r"' "haber dugmesi cevap yokken susar, varken sayisini yazar"
ok 'py "assert r[\"dok\"]==[\"Ajana yaz\",\"Cevapla\"] and r[\"etiket\"]==[\"Atla\",\"Tamam\"],r"' "alt cubukta iki dugme; akista tek dugme: bosken Atla, secince Tamam"
ok 'py "assert r[\"telTek\"] and r[\"ipadTek\"]"' "telefon ve iPad tek sutun"
ok 'py "assert r[\"basparmak\"] and r[\"ipadOrta\"],r"' "akista ana dugme altta, basparmak yerinde"
ok 'py "assert r[\"acilDurur\"]"' "acil karar sik secmeden gecilmez"
ok 'py "assert r[\"gecti\"] and r[\"gecti\"]!=\"K1\" and r[\"sayac\"]==\"2 / 18\",r"' "tamamlayinca siradaki; sayac ilerler"
ok 'py "g=r[\"gez\"];assert len(g)==17 and g[-1]==\"T1\" and len(set(g))==17,g"' "akis her maddeyi bir kez gezer, gorev sonda"
ok 'py "assert r[\"gonder\"]==\"1 cevap hazır|1|17 madde bekliyor.\",r[\"gonder\"]"' "sonda gonder ekrani: cevaplar ve bekleyen sayisi"
ok 'py "assert r[\"degistir\"]==\"K1\" and r[\"degistirAcik\"]"' "Degistir maddeyi akista yeniden acar"
ok 'py "assert r[\"yenile\"]==[True,True]"' "sayfa yenilenince akis surer"
ok 'py "assert r[\"haber\"].startswith(\"Defteri doldurdum (s75, 1 cevap): K1\") and r[\"gitti\"]==\"Ajana gönderildi\",r"' "gonder ekranindan ajana haber gider"
ok 'py "assert r[\"cik\"]"' "Listeye don akisi kapatir"
ok 'py "assert r[\"yatay\"] and r[\"telYatay\"]"' "yatay tasma yok"
ok 'py "a=r[\"akisSabit\"];assert a[0]==a[1]==a[2] and \",\" not in a[1] and a[3]==1,a"' "akista ajan acil madde eklerse ekrandaki kart degismez, tek kart kalir"
ok 'py "assert r[\"basta\"]==[0,True],r[\"basta\"]"' "uzun kart tamamlaninca siradaki basligiyla acilir"
ok 'py "a=r[\"geriAl\"];assert a[0]!=a[1] and a[1]==r[\"akisSabit\"][0],a"' "akista geri al o maddeye doner"
ok 'py "assert r[\"bittiyeGec\"]==[True,True,True],r[\"bittiyeGec\"]"' "akistan Bitti sekmesine gecince sekmeler ve haber dugmesi gorunur"
ok 'py "assert r[\"kucultulen\"]"' "kucultulmus madde akista kaybolmaz"
ok 'py "assert r[\"taslak\"]==[\"yarım soru\",True] and r[\"taslakSil\"]==\"\",r"' "yarim soru baska satira gecince kaybolmaz, gonderince silinir"
ok 'py "assert r[\"okumaYeri\"]==[\"R1\",300],r[\"okumaYeri\"]"' "rapor okurken gelen guncelleme okuma yerini bozmaz"
ok 'py "assert r[\"ekle\"]==[[True,\"ekleBtn\",True],[\"Başlık satırı|ayrıntı\"],True],r[\"ekle\"]"' "ajana yaz: ilk satir baslik; Esc kapatir, yazi durur, odak dugmeye doner"
ok 'py "assert r[\"jEkranda\"] and r[\"odakSatir\"],r"' "j ile secilen satir ekranda, klavye odagi satirda"
ok 'py "assert r[\"rakam\"]==[\"K12\",True],r[\"rakam\"]"' "tiklanan maddede rakam sikki secer"
ok 'py "assert r[\"geriSec\"]==\"K12\",r[\"geriSec\"]"' "Ctrl+Z geri aldigi maddeyi secer"
ok 'py "assert r[\"kapanan\"]==[1,\"note-K3\"],r[\"kapanan\"]"' "yazarken ajan maddeyi kapatirsa yazi ortulmez"
ok 'py "assert not r[\"hata\"],r[\"hata\"]"' "sayfa hatasi yok"
echo "75: $gec geçti, $kal kaldı"
