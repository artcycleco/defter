#!/usr/bin/env python3
"""Karar defteri uretici (surum 71).

Ajan yalniz JSON (ya da tur satirlari) yazar; sablon HTML'i hic acmaz, uretilen sayfayi okumaz.
Basarida her komut en cok iki satir basar; --ayrinti eski uzun ciktiyi verir.

Tur:     python3 defter-yap.py tur VERI.json [--durum "tek satir"] <<'T' ... T     (tek cagrida ekle, kapat, yanitla, degistir;
         canli belgeyi .merkez/AD/canli.json olarak hazirlar. Dilbilgisi: yardim tur)
Oku:     python3 defter-yap.py oku VERI.json --mesaj "Defteri doldurdum (...)"   (mesajdaki cevaplar; --mesaj-dosya F ya da - stdin)
         python3 defter-yap.py oku VERI.json --cevap KLASOR [--mesaj M | --tetik]
         KLASOR: cevap ve defter koleksiyonlarinin out_dir'i; sorgu sabit: query where [["islenmedi","==",true]].
         Cevap yalniz ozeti kaynaktaki "islendi" haritasindakinden farkliysa basilir. Cikis: 0 tamam,
         3 EKSIK ya da SIFIR (tam liste al). --kuru: hicbir sey yazmaz (tarama icin). --url kaynakta url yoksa gerekir.
Uret:    python3 defter-yap.py VERI.json docs/defterler/AD.html [--yayin]
         -> AD.html (ince sayfa) + defter-<ozet>.css + defter-<ozet>.js; sayfaya D.taban gomulur, canli birikim sifirlanir.
         --yayin: degisen yayin dosyalarinin haritasi ve ajan/canli yazmasi (yayinla ayni mesajda, paralel)
         --tek  : maddeler ve kod tek dosyada (yerelde acmak icin) · --yayinda : ek dosyalari yerelde yoksa uyari
Kapat:   python3 defter-yap.py kapat VERI.json D31 "ne yaptin" [D32 "ne yaptin" ...]   (karar kaydina y, islendi haritasina ozet;
         kosulu tutmayan cocuk maddeler kendiliginden gereksiz kapanir)
Yanitla: python3 defter-yap.py yanitla VERI.json D31 "soru" "yanit"   (acik maddeye yanit; madde acik kalir)
Ekle:    python3 defter-yap.py ekle VERI.json MADDE.json   (ya da - ile stdin; nesne ya da liste; ayni id varsa degistirir)
Sil:     python3 defter-yap.py sil VERI.json D31 D32
Liste:   python3 defter-yap.py liste VERI.json            (id, tur, oncelik, baslik; JSON'u okumadan)
Goster:  python3 defter-yap.py goster VERI.json D31 [S4]  (tek maddeyi ya da senaryo sahnesini kisa basar)
Paylasim: python3 defter-yap.py paylasim VERI.json P3   (plan kipi: zamanlayiciya gidecek metin, tarih, gorseller; JSON)
Goc:     python3 defter-yap.py goc [PROJE] [--uygula]   (71: Merkez, eski kopya, eski kanca; eski sablonla yayinlanmis defterler)
Isci:    python3 defter-yap.py isci tam-okuma|yukselt|tarama [VERI.json]   (kucuk model icin hazir istem)
Yardim:  python3 defter-yap.py yardim [konu]               (AYRINTI.md'den tek bolum; konusuz: bolum listesi)
Senaryo: python3 defter-yap.py sahne VERI.json S4 Alan "metin"      (Alan: ad, bagli, sure, kimler, kare ya da Goruntu, Ses...; "-" siler)
         python3 defter-yap.py sahne VERI.json --toplu - <<'T'      (satirlar: "S3 sure 25", "S4 kimler Ali,Deniz", "S5 not metin", "S2 kare yol")
         python3 defter-yap.py sahne-ekle VERI.json BOLUM S11 "Ad" [--sonra S10]
         python3 defter-yap.py surum VERI.json 0.3 "ne degisti"      (senaryo surumu ve degisiklik gunlugu)
         python3 defter-yap.py sahne-sira VERI.json "S1,S2|S4,S3"   (bolum bolum yeni sira; | bolum ayirir)
         python3 defter-yap.py uretim VERI.json S4 "arac" "prompt" DENEME "secim gerekcesi"   (uretim gunlugu kaydi)
Ice al:  python3 defter-yap.py ice-al SAYFA.html VERI.json [CANLI.json]   (yayindaki sayfanin maddelerini kaynaga cikarir; canli belgeyle islendi kaydi ve son degisiklikler de gelir)
Sablon:  bu dosyanin yanindaki karar-defteri.html (degismez; kaynak: karar-defteri reposu)
"""
import datetime, html, io, json, re, shutil, sys, pathlib

SABLON = pathlib.Path(__file__).resolve().parent / "karar-defteri.html"   # beceri klasorunde, ureteçle yan yana


def _sablon_no(yol):
    """HTML'deki 'karar-defteri şablon sürümü: N' yorumundan N; yoksa 0."""
    try:
        m = re.search(r"şablon sürümü: (\d+)", io.open(yol, encoding="utf-8").read(4096))
    except OSError:
        return 0
    return int(m.group(1)) if m else 0
def sablon_metni(yol=None):
    """Sablon uc dosya (Dizin'in dosya basina 256 KiB siniri): karar-defteri.html icindeki /*@x.css*/ ve //@x.js
    isaretleri yanindaki dosyanin icerigiyle doldurulur. Eski tek dosyali sablon da okunur."""
    yol = pathlib.Path(yol or SABLON)
    s = io.open(yol, encoding="utf-8").read()
    for m in re.findall(r"/\*@([\w.-]+\.css)\*/|//@([\w.-]+\.js)", s):
        ad = m[0] or m[1]
        isaret = ("/*@%s*/" % ad) if m[0] else ("//@%s" % ad)
        icerik = io.open(yol.parent / ad, encoding="utf-8").read().rstrip("\n")
        if m[0]:
            icerik = re.sub(r"/\*.*?\*/\n?", "", icerik, flags=re.S)   # aciklamalar yalniz kaynakta kalir
        s = s.replace(isaret, icerik, 1)
    return s


BAS = '<script type="application/json" id="defter">'
SON = '</script>'


ID_DESEN = re.compile(r"^[A-Za-z0-9_.-]{1,60}$")   # ArtifactData doc_id deseniyle uyumlu
TURLER = {"design", "tech", "info", "report", "task", "form"}
MEDYA_TURLERI = {"resim", "video", "pdf", "html", "metin", "kod", "ses", "tablo", "belge", "3d", "dosya", "paket"}
# 73: sayfanin acabildigi uzantilar (karar-defteri.js UZ_TUR ile ayni); tanimsiz uzanti "dosya" (indir karti)
UZ_TUR = [("pdf", r"pdf"), ("html", r"html?"), ("metin", r"md|markdown|txt"),
          ("kod", r"json|ya?ml|xml|srt|vtt|fountain|py|js|mjs|ts|tsx|jsx|css|scss|sh|toml|ini|log|sql|tex|bib"),
          ("video", r"mp4|webm|mov|m4v|ogv"), ("ses", r"mp3|wav|m4a|aac|ogg|oga|opus|flac|weba"), ("tablo", r"csv|tsv|xlsx|xls|ods"),
          ("belge", r"docx"), ("3d", r"glb|gltf"), ("resim", r"jpe?g|png|gif|webp|avif|svg|bmp|heic|heif|tiff?|ico")]
# yayinlanamayan tur icin cevirme onerisi (Artifact yalniz standart web turlerini sunar)
CEVIR = {".docx": "PDF ya da md", ".doc": "PDF", ".xlsx": "CSV", ".xls": "CSV", ".ods": "CSV", ".pptx": "PDF", ".ppt": "PDF", ".key": "PDF",
         ".heic": "JPEG", ".heif": "JPEG", ".tif": "PNG", ".tiff": "PNG", ".psd": "PNG", ".ai": "PNG ya da SVG", ".m4a": "mp3", ".aac": "mp3",
         ".flac": "mp3", ".opus": "ogg", ".mov": "mp4", ".m4v": "mp4", ".glb": "ekran goruntusu (model ayri artifact ya da baglanti)", ".gltf": "ekran goruntusu"}
SUNULAN = {".html", ".css", ".js", ".mjs", ".json", ".txt", ".md", ".csv", ".xml", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".ico",
           ".woff", ".woff2", ".ttf", ".otf", ".mp3", ".wav", ".ogg", ".mp4", ".webm", ".pdf"}
DUZ_METIN = {".fountain", ".fdx", ".srt", ".vtt", ".tex", ".bib", ".py", ".sh", ".ps1", ".toml", ".yaml", ".yml", ".ini", ".cfg", ".ts", ".tsx", ".jsx", ".sql", ".env.example"}
GORSEL_SORU = re.compile(r"g\u00f6r\u00fcn|renk|tasar\u0131m|g\u00f6rsel|ekran|logo|yerle\u015fim|tipografi|yaz\u0131 tipi|font|ikon|d\u00fczen|g\u00f6r\u00fcnt\u00fc", re.I)
YAYIN_SINIR_MB = 15   # Artifact files: ikili dosya basina 15 MB


def medya_turu(url):
    u = url.split("?")[0].split("#")[0].lower()
    m = re.search(r"\.([a-z0-9]{1,10})$", u)
    if not m:
        return "resim"
    for tur, desen in UZ_TUR:
        if re.fullmatch(desen, m.group(1)):
            return tur
    return "dosya"


def yayin_girdisi(dosya):
    """Artifact files haritasi icin girdi; sunulmayan duz metinler text/plain ile."""
    try:
        yol = str(dosya.resolve().relative_to(pathlib.Path.cwd().resolve()))
    except ValueError:
        yol = str(dosya.resolve())
    if dosya.suffix.lower() in DUZ_METIN:
        return {"from": yol, "contentType": "text/plain"}
    return yol


VARLIK = re.compile(r"^/_blob/[0-9a-f]{16,64}$")   # Artifact asset adresi (dosya deposu)


def medya_denetle(veri, cikti_yolu):
    """gorseller ve ekler: dosya var mi, yol guvenli mi, boyut sinirda mi. Yayin haritasini dondurur."""
    hata, uyari, harita = [], [], {}
    # --yayinda: baska oturumun yayinladigi defteri yukseltirken ek dosyalari yerelde yok ama sunucuda duruyor;
    # eksik dosya hata degil uyari olur ve haritaya girmez (yayinda olan dosya korunur)
    eksik = (lambda m: uyari.append(m + " (yayinda varsayildi)")) if YAYINDA else hata.append
    kok = pathlib.Path(cikti_yolu).resolve().parent
    # okuma sayfalarindaki gorseller: ![ad](ekler/x.png)
    for sf in veri.get("sayfalar") or []:
        for url in re.findall(r"!\[[^\]]*\]\(([^\s)]+)\)", str((sf or {}).get("body", ""))):
            if re.match(r"^[a-z]+:", url, re.I):
                continue
            dosya = kok / url
            if url.startswith("/") or ".." in url.split("/") or not dosya.is_file():
                (eksik if not url.startswith("/") and ".." not in url.split("/") else hata.append)("sayfa %s: gorsel yok ya da yol goreli degil: %s" % ((sf or {}).get("id"), url))
                continue
            harita[url] = yayin_girdisi(dosya)
    for it in veri.get("items", []):
        iid = it.get("id", "?")
        for alan in ("gorseller", "ekler", "karsilastir"):
            liste = it.get(alan) or []
            if not isinstance(liste, list):
                hata.append("%s: %s liste olmali" % (iid, alan))
                continue
            for g in liste:
                url = str((g or {}).get("url", ""))
                if not url:
                    hata.append("%s: %s ogesinde url yok" % (iid, alan))
                    continue
                if alan == "ekler" and url.startswith("https://"):
                    continue   # baglanti eki: dosya yok, yayina gitmez (buyuk uretimler ayri artifact olarak)
                if alan in ("ekler", "karsilastir") and VARLIK.match(url):   # 72: dosya deposundaki varlik (Artifact asset); yayina gitmez
                    if not g.get("tur"):
                        uyari.append("%s: %s varlik adresinde tur yok; resim sayilir (ses, video, tablo icin \"tur\" ve dosya uzantisini \"uz\" olarak yaz)" % (iid, url))
                    continue
                if re.match(r"^[a-z]+:", url, re.I) or url.startswith("/") or ".." in url.split("/"):
                    hata.append("%s: %s yolu goreli olmali (ornek/x.jpg, ekler/rapor.pdf): %s" % (iid, alan, url))
                    continue
                tur = g.get("tur") or medya_turu(url)
                if tur == "paket":
                    dosyalar = g.get("dosyalar") or []
                    if not dosyalar:
                        hata.append("%s: paket ekinde dosyalar listesi yok" % iid)
                    for f in dosyalar:
                        yol = kok / url.rstrip("/") / f
                        if not yol.is_file():
                            eksik("%s: paket dosyasi yok: %s (dosyalar, url klasorune goreli ad)" % (iid, yol))
                            continue
                        harita[url.rstrip("/") + "/" + f] = yayin_girdisi(yol)
                    continue
                if tur not in MEDYA_TURLERI:
                    hata.append("%s: tur %r gecersiz (%s)" % (iid, tur, ", ".join(sorted(MEDYA_TURLERI))))
                if alan == "gorseller" and tur in ("pdf", "html", "metin"):
                    uyari.append("%s: %s gorseller yerine ekler alanina yazilir" % (iid, url))
                dosya = kok / url
                if not dosya.is_file():
                    eksik("%s: dosya yok: %s" % (iid, dosya))
                    continue
                mb = dosya.stat().st_size / 1048576
                if mb > YAYIN_SINIR_MB:
                    hata.append("%s: %s %.1f MB; yayin siniri %d MB. Sikistir ya da ayri artifact olarak yayinla ve baglantisini ekler'e https adresiyle koy" % (iid, url, mb, YAYIN_SINIR_MB))
                if dosya.suffix.lower() not in SUNULAN and dosya.suffix.lower() not in DUZ_METIN:
                    sf = dosya.suffix.lower()
                    hata.append("%s: %s turu yayinlanamaz; %s" % (iid, url, ("%s'e cevirip ekle" % CEVIR[sf]) if sf in CEVIR else "zip'i acip dosyalarini paket eki olarak koy"))
                    continue
                harita[url] = yayin_girdisi(dosya)
        # gorunusle ilgili soruya kanit: ek, gorsel ya da canli baglanti
        if it.get("type") == "design" and GORSEL_SORU.search(str(it.get("title", "")) + " " + str(it.get("why", ""))):
            metin = json.dumps(it, ensure_ascii=False)
            if not (it.get("gorseller") or it.get("ekler") or "https://" in metin or "http://localhost" in metin):
                uyari.append("%s: gorunusle ilgili soru; ekran goruntusu (gorseller) ya da canli baglanti koy" % iid)
    return hata, uyari, harita


def cumle_say(metin):
    return len([c for c in re.split(r"(?<=[.!?])\s+", metin.strip()) if c])


def secenek_duzelt(veri):
    """Sik baska adla yazildiysa (text, label, ad; ya da duz metin) dogru alana tasir; oneri yalniz harfse sikkin adini yazar.
    Sayfada bos sik cikmasin (eski surumlerde ajan baska ad yazinca siklar bos gorunuyordu)."""
    notlar = []
    for it in veri.get("items") or []:
        if not isinstance(it.get("options"), list):
            continue
        yeni = []
        for i, o in enumerate(it["options"]):
            harf = chr(97 + i)
            if not isinstance(o, dict):
                yeni.append({"v": harf, "t": str(o or "")})
                notlar.append("%s: sik %d duz metin; {v, t} olarak yazildi" % (it.get("id"), i + 1))
                continue
            v = next((o[k] for k in ("v", "id", "value", "key", "deger") if o.get(k) not in (None, "")), harf)
            t = next((o[k] for k in ("t", "text", "label", "ad", "baslik", "title", "name", "secenek") if isinstance(o.get(k), str) and o[k].strip()), "")
            d = next((o[k] for k in ("d", "desc", "description", "aciklama") if isinstance(o.get(k), str) and o[k].strip()), None)
            if (o.get("t") or "") != t or o.get("v") != v:
                notlar.append("%s: sik %d alan adi \"t\"/\"v\" degil; duzeltildi" % (it.get("id"), i + 1))
            n = {k: x for k, x in o.items() if k not in ("id", "value", "key", "deger", "text", "label", "ad", "baslik", "title", "name", "secenek", "desc", "description", "aciklama")}
            n.update({"v": str(v), "t": t})
            if d:
                n["d"] = d
            yeni.append(n)
        it["options"] = yeni
        rec = str(it.get("rec") or "").strip().lower()
        sec = next((o for o in yeni if rec and rec == str(o["v"]).lower()), None)
        if sec and sec["t"]:
            it["rec"] = sec["t"]
            notlar.append("%s: rec yalniz sik harfiydi; onerinin cumlesini yaz" % it.get("id"))
    return notlar


def yapisal(veri):
    """Kural ihlallerini bulur: ağır olanlar hata (liste 1), hafifler uyarı (liste 2)."""
    hata, uyari = [], []
    if not ID_DESEN.match(str(veri.get("id", ""))):
        hata.append("defter id gecersiz: yalniz harf, rakam, _ . - (Turkce harf yok)")
    gorulen = set()
    items = veri.get("items", [])
    sinir = int(veri.get("sinir") or 20)  # kullanici onaylarsa kaynakta "sinir": 30; defter bolunmez
    if len(items) > sinir:
        uyari.append("madde sayisi %d; sinir %d. Asmak gerekiyorsa kullaniciya bir kez sor, onaylarsa kaynaga \"sinir\" yaz" % (len(items), sinir))
    acil = [it for it in items if it.get("priority") == 1]
    if len(acil) > 5:
        uyari.append("%d acil madde; besten cogu acil degildir" % len(acil))
    for sf in veri.get("sayfalar") or []:
        if not (isinstance(sf, dict) and sf.get("id") and sf.get("ad")):
            hata.append("sayfalar: her sayfa {id, ad, body} olmali")
        elif sf.get("durum") not in (None, "acik", "kapali"):
            hata.append("sayfalar %s: durum yalniz \"acik\" ya da \"kapali\"" % sf.get("id"))
        elif sf.get("durum") == "kapali" and not sf.get("kosul"):
            uyari.append("sayfalar %s: kapali sayfanin \"kosul\"u yok (ne zaman acilacagini yaz)" % sf.get("id"))
    for k in veri.get("kaynakca") or []:
        if not (isinstance(k, dict) and k.get("baslik")):
            hata.append("kaynakca: her kaynakta en az baslik olmali")
    for it in items:
        iid = str(it.get("id", ""))
        if not ID_DESEN.match(iid):
            hata.append("madde id gecersiz: %r" % iid)
        if iid in gorulen:
            hata.append("madde id tekrar: %s" % iid)
        gorulen.add(iid)
        if it.get("type") not in TURLER:
            hata.append("%s: type %r gecersiz (%s)" % (iid, it.get("type"), ", ".join(sorted(TURLER))))
        if it.get("priority") not in (1, 2, 3):
            hata.append("%s: priority 1, 2 ya da 3 olmali" % iid)
        if not str(it.get("title", "")).strip():
            hata.append("%s: title bos" % iid)
        secenek = it.get("options") or []
        if it.get("type") == "design":
            if not it.get("rec"):
                uyari.append("%s: design maddesinde 'rec' (oneri) yok" % iid)
            if secenek and not it.get("recv"):
                uyari.append("%s: secenekli design maddesinde 'recv' yok" % iid)
        if any(not str(o.get("t") or "").strip() for o in secenek if isinstance(o, dict)):
            hata.append("%s: bos sik var; her sikka \"t\" (gorunen metin) yaz" % iid)
        vler = [o.get("v") for o in secenek]
        recv = it.get("recv")
        if recv and secenek and any(v not in vler for v in (recv if isinstance(recv, list) else [recv])):
            hata.append("%s: recv %r seceneklerde yok" % (iid, recv))
        if isinstance(recv, list) and not it.get("coklu"):
            hata.append("%s: recv liste ise madde coklu olmali" % iid)
        say = len([o for o in secenek if not (isinstance(o, dict) and o.get("yapma"))])   # "Yapma" sikki sinira sayilmaz
        if say > (10 if it.get("coklu") else 3):
            uyari.append("%s: %d secenek; en fazla %d" % (iid, say, 10 if it.get("coklu") else 3))
        if it.get("type") == "design" and len(secenek) > 1 and not any(o.get("d") for o in secenek):
            uyari.append("%s: seceneklerde 'd' yok; anlami ya da farki belirsiz sik varsa 'd' yaz (acikla dugmesi)" % iid)
        ter = it.get("terimler")
        if ter is not None:
            if not isinstance(ter, dict) or not all(isinstance(a, str) and isinstance(b, str) and a.strip() and b.strip() for a, b in ter.items()):
                hata.append("%s: terimler {\"terim\": \"tanim\"} olmali" % iid)
            else:
                if len(ter) > 6:
                    uyari.append("%s: %d terim; en fazla 6, gerisini sade yaz" % (iid, len(ter)))
                for a, b in ter.items():
                    if cumle_say(b) > 2:
                        uyari.append("%s: '%s' tanimi %d cumle; en fazla 2" % (iid, a, cumle_say(b)))
        if it.get("risk") not in (None, "dis", "icerik", "geri", "donulmez"):
            hata.append("%s: risk dis, icerik, geri ya da donulmez olmali" % iid)
        if it.get("yerine") is not None and not ID_DESEN.match(str(it.get("yerine"))):
            hata.append("%s: yerine eski maddenin id'si olmali" % iid)
        daci = it.get("daci")
        if daci is not None and not (isinstance(daci, dict) and set(daci) <= {"karar", "danis", "haber"}):
            hata.append("%s: daci {karar, danis, haber} olmali" % iid)
        if it.get("acildi") is not None and not re.match(r"^\d{4}-\d{2}-\d{2}", str(it.get("acildi"))):
            hata.append("%s: acildi tarih olmali (uretici kendisi yazar)" % iid)
        k = it.get("karsilastir")
        if k is not None and (not isinstance(k, list) or len(k) != 2):
            hata.append("%s: karsilastir tam iki gorsel olmali: [{url, ad}, {url, ad}]" % iid)
        why = it.get("why")
        if isinstance(why, str) and cumle_say(why) > 2:
            uyari.append("%s: why %d cumle; en fazla 2" % (iid, cumle_say(why)))
        if it.get("type") == "task" and not it.get("deliver"):
            uyari.append("%s: gorev maddesinde 'deliver' yok" % iid)
        hata += _yeni_alan_denetle(it, iid, gorulen)
    # tekrar soru: yeni madde eskiden sorulmus bir seye benziyorsa ajan once eski karara bakar
    bugun = datetime.date.today().isoformat()
    eskiler = [(str(m.get("id")), kelimeler(m.get("title"))) for m in (veri.get("arsiv") or []) + [x for x in items if x.get("acildi") and str(x.get("acildi"))[:10] < bugun]]
    for it in items:
        if it.get("acildi") and str(it.get("acildi"))[:10] != bugun:
            continue
        k = kelimeler(it.get("title"))
        if len(k) < 3:
            continue
        for eid, ek in eskiler:
            if eid != str(it.get("id")) and len(ek) >= 3 and len(k & ek) / len(k | ek) >= 0.6:
                uyari.append("%s: basligi %s'e cok benziyor; daha once karara baglandiysa sorma, eski karari bildir" % (it.get("id"), eid))
                break
    return hata, uyari


def _yeni_alan_denetle(it, iid, gorulen):
    """Surum 70 alanlari: form (alanlar), karsilastirma (tablo), kosullu madde (kosul)."""
    hata = []
    if it.get("type") == "form":
        alanlar = it.get("alanlar")
        if not isinstance(alanlar, list) or not alanlar:
            hata.append("%s: form maddesinde alanlar listesi yok" % iid)
        for a in alanlar if isinstance(alanlar, list) else []:
            aid = str((a or {}).get("id", "")) if isinstance(a, dict) else ""
            if not ID_DESEN.match(aid) or not str(a.get("soru", "")).strip():
                hata.append("%s: her form alani {id, soru, options} olmali" % iid)
                continue
            if aid in gorulen:
                hata.append("%s: form alani id'si %s baska madde ya da alanla ayni" % (iid, aid))
            gorulen.add(aid)
            vl = [o.get("v") for o in a.get("options") or [] if isinstance(o, dict)]
            if any(not str(o.get("t") or "").strip() for o in a.get("options") or [] if isinstance(o, dict)):
                hata.append("%s: %s alaninda bos sik var" % (iid, aid))
            if a.get("recv") and a["recv"] not in vl:
                hata.append("%s: %s alaninda recv seceneklerde yok" % (iid, aid))
    t = it.get("tablo")
    if t is not None:
        ol = t.get("olcutler") if isinstance(t, dict) else None
        sat = t.get("satirlar") if isinstance(t, dict) else None
        vl = {str(o.get("v")) for o in it.get("options") or [] if isinstance(o, dict)}
        if not (isinstance(ol, list) and ol and isinstance(sat, dict)):
            hata.append("%s: tablo {olcutler: [..], satirlar: {sik: [..]}} olmali" % iid)
        else:
            for v, hucre in sat.items():
                if v not in vl:
                    hata.append("%s: tablo satiri %s seceneklerde yok" % (iid, v))
                elif not isinstance(hucre, list) or len(hucre) != len(ol):
                    hata.append("%s: tablo satiri %s %d hucre olmali" % (iid, v, len(ol)))
    k = it.get("kosul")
    if k is not None:
        sik = k.get("sik") if isinstance(k, dict) else None
        if not (isinstance(k, dict) and ID_DESEN.match(str(k.get("madde", ""))) and (isinstance(sik, str) and sik or isinstance(sik, list) and sik)):
            hata.append("%s: kosul {madde: \"K3\", sik: \"a\" ya da [..]} olmali" % iid)
        elif str(k.get("madde")) == iid:
            hata.append("%s: kosul kendine bagli olamaz" % iid)
    return hata


def kelimeler(metin):
    return {w for w in re.findall(r"\w+", str(metin or "").lower()) if len(w) > 2}


def denetle(veri):
    """YAZIM-KURALI.md denetimi; oldurmez, uyari listesi dondurur."""
    uyari = []
    for it in veri["items"]:
        for alan in ("why", "body", "rec", "deliver", "title"):
            metin = it.get(alan)
            if not isinstance(metin, str):
                continue
            for blok in re.split(r"\n\s*\n", metin):
                if blok.lstrip().startswith(("- ", "#### ", "|", "> ")) or re.match(r"^\d+[.)] ", blok.lstrip()):
                    continue
                if len(blok) > 420:
                    uyari.append("%s.%s: paragraf %d karakter; bol (kural 1, 9)" % (it["id"], alan, len(blok)))
                if re.search(r"[a-z\u00e7\u011f\u0131\u00f6\u015f\u00fc.,] - [A-Z\u00c7\u011e\u0130\u00d6\u015e\u00dc*]", blok):
                    uyari.append("%s.%s: satir ici ' - ' ayirici; liste yap (kural 2, 8)" % (it["id"], alan))
                kalin = re.findall(r"\*\*(.+?)\*\*", blok)
                if len(kalin) > 2:
                    uyari.append("%s.%s: paragrafta %d kalin; en fazla 2 (kural 3)" % (it["id"], alan, len(kalin)))
                for k in kalin:
                    if len(k) > 60:
                        uyari.append("%s.%s: kalin parca %d karakter; yalniz terim kalin (kural 3)" % (it["id"], alan, len(k)))
    return uyari


def oku(yol):
    return json.loads(io.open(yol, encoding="utf-8").read())


def yaz(yol, veri):
    io.open(yol, "w", encoding="utf-8").write(json.dumps(veri, ensure_ascii=False, indent=1) + "\n")


# ── surum 70: cevap ozeti (kur/ozet-ornekleri.json; sayfadaki JS ile ayni tanim)
JS_BOSLUK = " \t\n\r\v\f                 　﻿"


def _kirp(t):
    """JS String.prototype.trim ile ayni bosluk kumesi."""
    return str(t if t is not None else "").strip(JS_BOSLUK)


def fnv1a(metin):
    """FNV-1a 32 bit, UTF-8 baytlari; 8 hane kucuk hex."""
    h = 0x811c9dc5
    for b in metin.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & 0xffffffff
    return "%08x" % h


def _json_ozet(x):
    t = json.dumps(x, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    # JSON.stringify gibi: tek kalmis vekil karakter \udXXX olarak kacirilir (UTF-8'e cevrilemez)
    return fnv1a(re.sub("[\ud800-\udfff]", lambda m: "\\u%04x" % ord(m.group()), t))


def ozet_nesnesi(c):
    """Cevabin ozete giren alanlari; bos, false ve eksik alan yazilmaz."""
    c = c if isinstance(c, dict) else {}
    n = {}
    ch = c.get("choice")
    if isinstance(ch, list):
        if ch:
            n["choice"] = ch
    elif ch is not None and ch != "" and ch is not False:
        n["choice"] = ch
    if _kirp(c.get("note")):
        n["note"] = _kirp(c.get("note"))
    st = c.get("steps")
    if isinstance(st, list) and any(st):
        n["steps"] = [bool(x) for x in st]
    sq = [x for x in (_kirp(q.get("q") if isinstance(q, dict) else q) for q in c.get("sorular") or []) if x]
    if sq:
        n["sorular"] = sq
    if _kirp(c.get("ret")):
        n["ret"] = _kirp(c.get("ret"))
    if c.get("gereksiz"):
        n["gereksiz"] = True
    ck = [("" if x.get("m") is None else str(x["m"])) if isinstance(x, dict) else ("null" if x is None else str(x)) for x in c.get("ciktilar") or []]
    if ck:
        n["ciktilar"] = ck
    nl = [dict({"ad": x["ad"]} if "ad" in x else {}, **{"not": x.get("not")})
          for x in c.get("notlar") or [] if isinstance(x, dict) and _kirp(x.get("not"))]
    if nl:
        n["notlar"] = nl
    if c.get("done"):
        n["done"] = True
    return n


def cevap_ozeti(c):
    """Cevabin 8 haneli ozeti; dogruluk olcutu (islendi haritasi ve haber mesaji #h blogu)."""
    return _json_ozet(ozet_nesnesi(c))


BELGE_META = ("updatedAt", "createdAt", "doneAt", "islenmedi", "ozet", "yazanlar", "kim", "temizlendi")


def belge_ozeti(d):
    """SN- (sahne), UG- (senden) ve _ belgelerinin ozeti: meta alanlar disinda butun belge (sayfa ayni tanimi kullanir)."""
    x = {k: v for k, v in (d or {}).items() if k not in BELGE_META}
    b = json.dumps(x, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    h = 0x811c9dc5
    for c in b:
        h = ((h ^ c) * 0x01000193) & 0xffffffff
    return "%08x" % h


def _ozet(c):
    # sayfanin belgeye yazdigi ozet esastir: sayfa islendi'yi onunla karsilastirir (cevap belgesinde 'done' alani yok)
    c = c or {}
    return c.get("_ozet") or (c.get("ozet") if isinstance(c.get("ozet"), str) and re.fullmatch(r"[0-9a-f]{8}", c.get("ozet")) else None) or cevap_ozeti(c)


def _simdi():
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _maddeler(veri):
    """id -> madde; form alanlari ayri karar gibi (cevap/<alan id>) ve formuna bagli."""
    mm = {}
    for m in veri.get("items") or []:
        mm[str(m.get("id"))] = m
        if m.get("type") == "form":
            for a in m.get("alanlar") or []:
                if isinstance(a, dict) and a.get("id"):
                    mm[str(a["id"])] = {"id": a["id"], "type": "design", "title": a.get("soru") or a["id"], "options": a.get("options") or [],
                                        "recv": a.get("recv"), "_form": str(m.get("id"))}
    return mm


DURUM_ISARET = {"✓": "tamam", "?": "soru", "✎": "taslak", "✗": "ret"}


def haber_coz(metin):
    """Haber mesaji (0.3): 'Defteri doldurdum (<id>, N cevap): K1 ✓ x, not: y · T1 ? z · +2 cevap daha (oku ile) #h K1=.. T1=..'.
    Dondurur: {"id", "n", "ozet": {id: 8hex}, "cevap": {id: cevap}, "kalan": n} ya da None (eski bicim)."""
    t = re.sub(r"\s*\n\s*", " ", str(metin or "")).strip()
    m = re.search(r"Defteri doldurdum\s*\(\s*([^,()]+?)\s*,\s*(\d+)\s*cevap\s*\)\s*:?\s*(.*)$", t)
    if not m:
        return None
    govde = m.group(3)
    # #h blogu sonda olmayabilir (kopyalanan mesajin arkasina yazilan not): her yerde aranir, arkasindaki metin ek nottur
    h = re.search(r"(?:^|\s)#h((?:\s+[^\s=]+=[0-9a-f]{8})+)", govde)
    ozet = dict(re.findall(r"([^\s=]+)=([0-9a-f]{8})", h.group(1))) if h else {}
    ek = govde[h.end():].strip() if h else ""
    govde = govde[:h.start()].strip() if h else govde.strip()
    sonuc = {"id": m.group(1), "n": int(m.group(2)), "ozet": ozet, "cevap": {}, "kalan": 0, "ek": ek}
    if not govde:
        return sonuc
    ids = sorted(ozet, key=len, reverse=True)
    # ozet yoksa (blok kayip) madde numarasi biciminden bolunur: ' · K12 ✓', ' · T1 ?'
    kimlik = "".join("|%s\\s" % re.escape(i) for i in ids) if ids else r"|[A-Za-z][A-Za-z0-9_-]*\s[✓?✎✗]"
    sinir = r"\s·\s(?=\+\d+ cevap daha" + kimlik + ")"
    for p in re.split(sinir, govde):
        p = p.strip()
        k = re.match(r"^\+(\d+) cevap daha", p)
        if k:
            sonuc["kalan"] = int(k.group(1))
            continue
        iid, _, geri = p.partition(" ")
        isaret = geri[:1] if geri[:1] in DURUM_ISARET else ""
        icerik = geri[1:].strip() if isaret else geri.strip()
        durum = DURUM_ISARET.get(isaret, "tamam")
        c = {"q": iid, "_mesaj": True}
        if iid in ozet:
            c["_ozet"] = ozet[iid]
        if durum == "soru":
            c.update(acik=True, sorular=[icerik] if icerik else [])
        elif durum == "ret":
            c.update(done=True, ret=icerik or "ret")
        else:
            secim, ayrac, notu = icerik.partition("not: ")
            if ayrac and (not secim or secim.rstrip().endswith(",")):
                secim = secim.rstrip().rstrip(",").strip()
            else:
                secim, notu = icerik, ""
            if secim and secim != "okundu":
                c["label"] = secim
            if notu.strip():
                c["note"] = notu.strip()
            if durum == "taslak":
                c.update(acik=True, taslak=True)
            else:
                c["done"] = True
        c["_kirpik"] = icerik.endswith("…")
        sonuc["cevap"][iid] = c
    return sonuc


def ekle(veri_yolu, madde_yolu):
    veri = oku(veri_yolu)
    yeni = json.loads(sys.stdin.read() if madde_yolu == "-" else io.open(madde_yolu, encoding="utf-8").read())
    yeni = yeni if isinstance(yeni, list) else [yeni]
    ids = [str(m.get("id")) for m in yeni]
    var = {str(m.get("id")): m for m in veri["items"]}
    birles, tam = [], []
    for m in yeni:
        eski = var.get(str(m.get("id")))
        if eski is not None and not m.get("title"):
            # kismi girdi (ornegin yalniz yanitlar): var olan maddeyle birlestirilir, madde silinmez
            eski.update(m)
            birles.append(str(m.get("id")))
        else:
            tam.append(m)
    tam_ids = [str(m.get("id")) for m in tam]
    veri["items"] = [m for m in veri["items"] if str(m.get("id")) not in tam_ids] + tam
    hata = [str(m.get("id")) for m in tam if not (m.get("title") and m.get("type"))]
    if hata:
        sys.exit("ekle: yeni maddede title ve type sart: %s (var olan maddeyi guncellemek icin yalniz degisen alanlari ver)" % ", ".join(hata))
    yaz(veri_yolu, veri)
    print("eklendi: %s%s  (toplam %d madde)" % (", ".join(tam_ids) or "-", ("; birlestirildi: " + ", ".join(birles)) if birles else "", len(veri["items"])))


def goster(veri_yolu, ids):
    """Tek maddeyi kisa basar (kaynak JSON'u butun okumadan): baslik, neden, sik, oneri, govde basi, adimlar."""
    veri = oku(veri_yolu)
    mm = {str(m.get("id")): m for m in veri["items"]}
    for iid in ids:
        m = mm.get(iid)
        if not m:
            b, sh = _sahne_bul(veri.get("senaryo") or {}, iid)
            if sh is None:
                print("%s: yok" % iid)
                continue
            print("%s · %s  (%s)" % (iid, sh.get("ad", ""), b.get("ad", "")))
            for k, v in (sh.get("alanlar") or {}).items():
                print("  %s: %s" % (k, _kisa(v, 300)))
            if sh.get("bagli"):
                print("  bagli: " + ", ".join(sh["bagli"]))
            continue
        print("%s | %s | %s | %s" % (iid, m.get("type"), m.get("priority"), m.get("title")))
        if m.get("why"):
            print("  neden: " + _kisa(m["why"], 300))
        for o in m.get("options") or []:
            print("  %s) %s%s%s" % (o.get("v"), o.get("t"), " [onerin]" if o.get("v") == m.get("recv") or (isinstance(m.get("recv"), list) and o.get("v") in m["recv"]) else "", (" : " + _kisa(o["d"], 160)) if o.get("d") else ""))
        if m.get("rec"):
            print("  oneri: " + _kisa(m["rec"], 200))
        for s in m.get("steps") or []:
            print("  adim: " + (_kisa(" / ".join(str(s.get(k)) for k in ("go", "do", "see") if s.get(k)), 200) if isinstance(s, dict) else _kisa(s, 200)))
        if m.get("deliver"):
            print("  getirecegi: " + _kisa(m["deliver"], 160))
        if m.get("body"):
            print("  govde: " + _kisa(m["body"], 400))
        for y in m.get("yanitlar") or []:
            print("  yanit: %s -> %s" % (_kisa(y.get("q"), 80), _kisa(y.get("a"), 120)))
        if m.get("ekler"):
            print("  ekler: " + ", ".join(e.get("ad") or e.get("url") for e in m["ekler"]))


def yanitla(veri_yolu, iid, soru, cevap):
    """Acik maddeye (SORU ya da TASLAK) yanit ekler; madde acik kalir. Kaynak JSON'u okumadan."""
    veri = oku(veri_yolu)
    m = next((x for x in veri["items"] if str(x.get("id")) == iid), None)
    if m is None:
        sys.exit("yanitla: %s maddesi yok" % iid)
    m.setdefault("yanitlar", []).append({"q": soru, "a": cevap})
    c = _onbellek(veri_yolu, veri.get("id"), "cevaplar.json").get(iid)
    if c:   # yanitlanan soru islendi; kullanici yeni bir sey yazarsa ozet degisir, yeniden basilir
        veri.setdefault("islendi", {})[iid] = _ozet(c)
    yaz(veri_yolu, veri)
    print("yanitlandi: %s (%d yanit); tur ile canli belgeye gider" % (iid, len(m["yanitlar"])))


def sil(veri_yolu, ids):
    veri = oku(veri_yolu)
    once = len(veri["items"])
    if veri.get("silinmez"):
        # silinmez defter (tez gibi): madde kaybolmaz, tarihle arşive geçer
        import datetime
        bugun = datetime.date.today().isoformat()
        giden = [dict(m, arsivAt=bugun) for m in veri["items"] if str(m.get("id")) in ids]
        veri["arsiv"] = (veri.get("arsiv") or []) + giden
        veri["items"] = [m for m in veri["items"] if str(m.get("id")) not in ids]
        yaz(veri_yolu, veri)
        print("arşive alındı: %d madde  (kalan %d, arşivde %d)" % (len(giden), len(veri["items"]), len(veri["arsiv"])))
        return
    veri["items"] = [m for m in veri["items"] if str(m.get("id")) not in ids]
    yaz(veri_yolu, veri)
    print("silindi: %d madde  (kalan %d)" % (once - len(veri["items"]), len(veri["items"])))


def _karar_satirlari(kararlar):
    """Alinan kararlar (karar kaydindan): (id, karar, cevap). Senaryo disa aktarimlari bunlari da tasir."""
    out = []
    for k in kararlar or []:
        if not isinstance(k, dict) or not k.get("y") or str(k.get("id", "")).startswith(("SN-", "UG-", "_")):
            continue
        t = re.sub(r"^[✎⚙ⓘ▤☐▦]\s*", "", str(k.get("t") or k.get("id")))
        c = str(k.get("l") or k.get("y") or "").strip()
        if k.get("gereksiz") or c in ("okundu",):
            continue
        out.append((str(k.get("id")), t, c))
    return out


def _senaryo_md(s, maddeler, kararlar=None):
    """Yapilandirilmis senaryodan okunur metin: baslik, bilgi tablosu, logline, bolumler, sahneler, acik sorular."""
    sat = ["# " + s.get("ad", "Senaryo"), "", "**Senaryo · sürüm %s%s**" % (s.get("surum", "0.1"), (" · " + s["tarih"]) if s.get("tarih") else ""), ""]
    if s.get("bilgi"):
        sat += ["| | |", "| --- | --- |"] + ["| %s | %s |" % (k, str(v).replace("|", "/")) for k, v in s["bilgi"].items()] + [""]
    for bas, alan in (("Logline", "logline"), ("Ana fikir", "ana_fikir")):
        if s.get(alan):
            sat += ["#### " + bas, "", s[alan], ""]
    acik = {}
    for b in s.get("bolumler") or []:
        sat += ["## " + b.get("ad", "") + ((" (" + b["zaman"] + ")") if b.get("zaman") else ""), ""]
        for sh in b.get("sahneler") or []:
            sat += ["#### %s · %s%s" % (sh.get("id"), sh.get("ad", ""), (" (%s sn)" % sh["sure"]) if sh.get("sure") else ""), ""]
            if sh.get("kimler"):
                sat.append("- **Kimler:** " + ", ".join(sh["kimler"]))
            for k, v in (sh.get("alanlar") or {}).items():
                sat.append("- **%s:** %s" % (k, v))
            bag = [x for x in sh.get("bagli") or [] if x in maddeler]
            if bag:
                sat.append("- **Bağlı karar:** " + ", ".join("[%s]" % x for x in bag))
                for x in bag:
                    acik.setdefault(x, []).append(sh.get("id"))
            sat.append("")
    if s.get("karakterler"):
        sat += ["## Karakterler", ""] + ["- **%s**%s%s" % (k.get("ad"), (", " + k["rol"]) if k.get("rol") else "", "".join("; %s: %s" % (a, k[x]) for x, a in (("gorunus", "görünüş"), ("motivasyon", "motivasyon"), ("ses", "ses"), ("not", "not")) if k.get(x))) for k in s["karakterler"]] + [""]
    ks = _karar_satirlari(kararlar)
    if ks:
        sat += ["## Alınan kararlar", "", "| Madde | Karar | Cevap |", "| --- | --- | --- |"]
        sat += ["| %s | %s | %s |" % (i, t.replace("|", "/"), c.replace("|", "/").replace("\n", " ")) for i, t, c in ks] + [""]
    if acik:
        sat += ["## Açık sorular", "", "| Madde | Soru | Sahne |", "| --- | --- | --- |"]
        sat += ["| [%s] | %s | %s |" % (x, re.sub(r"^[✎⚙ⓘ▤☐]\s*", "", str(maddeler[x].get("title", ""))).replace("|", "/"), ", ".join(v)) for x, v in acik.items()] + [""]
    return "\n".join(sat).strip() + "\n"


def senaryo_isle(veri, cikti_yolu):
    """senaryo alani varsa: Senaryo ve Degisiklikler sayfalarini uretir, md disa aktarimini ekler klasorune yazar.
    Ajan senaryonun tamamini hic yazmaz ya da okumaz; sahne komutlariyla tek alan degistirir."""
    s = veri.get("senaryo")
    if not isinstance(s, dict):
        return veri, {}
    maddeler = {str(m.get("id")): m for m in veri.get("items") or []}
    kok = pathlib.Path(cikti_yolu).resolve().parent
    sur = re.sub(r"[^\w.-]", "", str(s.get("surum", "0.1")))
    klasor = kok / "ekler" / str(veri["id"])
    klasor.mkdir(parents=True, exist_ok=True)
    harita, dosya = {}, {}
    def yaz_ek(ad, metin, anahtar):
        yol = klasor / ad
        io.open(yol, "w", encoding="utf-8").write(metin)
        goreli = "ekler/%s/%s" % (veri["id"], ad)
        try:
            rel = str(yol.relative_to(pathlib.Path.cwd().resolve()))
        except ValueError:
            rel = str(yol)
        # sunucu .fountain uzantisini tanimaz: duz metin olarak gider (indirilen ad yine .fountain)
        harita[goreli] = {"from": rel, "contentType": "text/plain"} if ad.endswith(".fountain") else rel
        dosya[anahtar] = goreli
    metin = _senaryo_md(s, maddeler, veri.get("kararlar"))
    yaz_ek("senaryo-%s.md" % sur, metin, "md")
    plan = s.get("tur") == "plan"   # plan kipi: paylasim/takvim listesi; film disa aktarimlari yok
    if plan:   # slotu olmayan satir tarihsiz kalir: ajan slot eklesin
        for b in s.get("bolumler") or []:
            fark = len(b.get("sahneler") or []) - len(b.get("slotlar") or [])
            if b.get("slotlar") is not None and fark > 0:
                SEN_UYARI.append("%s: %d satirin slotu (tarihi) yok; bolumun slotlar listesine ekle" % (b.get("ad") or "bolum", fark))
    if not plan:
        yaz_ek("senaryo-%s.fountain" % sur, _senaryo_fountain(s, veri.get("kararlar")), "fountain")
        yaz_ek("senaryo-%s-yazdir.html" % sur, _senaryo_yazdir(s, metin), "yazdir")
    # surum karsilastirma: her surumun sahneleri ayri kucuk dosyada (sayfa iki surumu yan yana koyar)
    yaz_ek("senaryo-%s.json" % sur, json.dumps({"surum": s.get("surum"), "bolumler": [{"ad": b.get("ad"), "sahneler": [{k: sh[k] for k in ("id", "ad", "alanlar", "sure", "kimler") if sh.get(k)} for sh in b.get("sahneler") or []]} for b in s.get("bolumler") or []]}, ensure_ascii=False), "json")
    for b in s.get("bolumler") or []:   # ajanin koydugu kareler (storyboard) yayina gider
        for sh in b.get("sahneler") or []:
            for k in sh.get("kareler") or []:
                u = str(k.get("url", ""))
                if u and not re.match(r"^(https?:|/|data:)", u):
                    if (kok / u).is_file():
                        try:
                            harita[u] = str((kok / u).relative_to(pathlib.Path.cwd().resolve()))
                        except ValueError:
                            harita[u] = str(kok / u)
                    elif not YAYINDA:
                        SEN_UYARI.append("%s karesi yok: %s" % (sh.get("id"), u))
    uretimler = [(sh, u) for b in s.get("bolumler") or [] for sh in b.get("sahneler") or [] for u in sh.get("uretim") or []]
    sayfalar = [x for x in veri.get("sayfalar") or [] if x.get("id") not in ("senaryo", "degisiklikler", "uretim")]
    sayfalar.insert(0, {"id": "senaryo", "ad": (str(s.get("sekme") or "Plan") if plan else "Senaryo " + str(s.get("surum", ""))), "tur": "senaryo", "body": "[Metni indir (md)](%s)" % dosya["md"]})
    if s.get("gunluk"):
        sayfalar.append({"id": "degisiklikler", "ad": "Değişiklikler", "durum": "kapali", "kosul": "Sürüm geçmişine bakmak istediğinde",
                         "body": "\n".join("- **%s** (%s): %s" % (g.get("surum", ""), g.get("tarih", ""), g.get("ne", "")) for g in reversed(s["gunluk"]))})
    if uretimler:
        ug = ["# Üretim günlüğü: " + str(s.get("ad", "")), "", "| Sahne | Araç | Prompt | Deneme | Seçim gerekçesi |", "| --- | --- | --- | --- | --- |"]
        ug += ["| %s | %s | %s | %s | %s |" % (sh.get("id"), str(u.get("arac", "")).replace("|", "/"), str(u.get("prompt", "")).replace("|", "/").replace("\n", " "), u.get("deneme", ""), str(u.get("secim", "")).replace("|", "/")) for sh, u in uretimler]
        yaz_ek("uretim-gunlugu.md", "\n".join(ug) + "\n", "uretim")
        sayfalar.append({"id": "uretim", "ad": "Üretim günlüğü", "durum": "kapali", "kosul": "Yöntem bölümü ya da yapay zekâ beyanı yazarken",
                         "body": "[Günlüğü indir (md)](%s)\n\n" % dosya["uretim"] + "\n".join(ug[2:])})
    # sayfaya yapilandirilmis senaryo gider; sayfa onu kendisi cizer (not, kare, sure, sira, okuma modu)
    sd = _senaryo_sd(s)   # gunluk: baska oturum ice-al ile geri alabilsin
    sd["surumler"] = [str(g.get("surum")) for g in s.get("gunluk") or [] if g.get("surum")]
    sd["dosya"] = dosya
    veri = dict(veri, sayfalar=sayfalar, senaryo=sd)
    return veri, harita


def _senaryo_sd(s):
    """Sayfaya giden senaryo yapisi (plan kipinde canli belgeyle de gider)."""
    sd = {k: s[k] for k in ("ad", "surum", "tarih", "bilgi", "logline", "ana_fikir", "bolumler", "karakterler", "hedef_sure", "gunluk", "tur", "sekme") if s.get(k)}
    if s.get("tur") == "plan" and sd.get("bolumler"):   # sayfa tarihi tanisin: slot etiketinden ISO tarih (kaynaga yazilmaz)
        sd["bolumler"] = [dict(b, tarihler=b.get("tarihler") or [slot_tarihi(x, s.get("tarih")) for x in b.get("slotlar") or []]) for b in sd["bolumler"]]
    return sd


PLAN_DURUM = ("taslak", "onay", "hazir", "planlandi", "yayinda")
AYLAR = ("ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık")


def slot_tarihi(etiket, ref=None):
    """'Salı 22 Aralık · 19:00' -> '2026-12-22T19:00' (yerel saat). Yil yazmiyorsa ref tarihine en yakin yil
    (ay alti aydan fazla gerideyse sonraki yil). '2026-12-22 19:00' de olur. Tanimazsa None."""
    t = str(etiket or "").strip()
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?", t)
    if m:
        y, a, g, sa, dk = int(m.group(1)), int(m.group(2)), int(m.group(3)), m.group(4), m.group(5)
    else:
        kucuk = t.replace("I", "ı").replace("İ", "i").lower()
        m = re.search(r"(\d{1,2})\s+(%s)(?:\s+(\d{4}))?" % "|".join(AYLAR), kucuk)
        if not m:
            return None
        g, a = int(m.group(1)), AYLAR.index(m.group(2)) + 1
        try:
            r0 = datetime.date.fromisoformat(str(ref)[:10]) if ref else datetime.date.today()
        except ValueError:
            r0 = datetime.date.today()
        y = int(m.group(3)) if m.group(3) else (r0.year + 1 if a < r0.month - 6 else (r0.year - 1 if a > r0.month + 6 else r0.year))
        s2 = re.search(r"(\d{1,2}):(\d{2})", kucuk[m.end():])
        sa, dk = (s2.group(1), s2.group(2)) if s2 else (None, None)
    try:
        datetime.date(y, a, g)
    except ValueError:
        return None
    return "%04d-%02d-%02dT%02d:%02d" % (y, a, g, int(sa), int(dk)) if sa else "%04d-%02d-%02d" % (y, a, g)


PLAN_METIN = re.compile(r"^metin(?:\s*[·:\-]\s*(.+))?$", re.I)


def paylasim_metni(sh, anahtar=None):
    """Paylasima hazir metin: Metin alani (ya da anahtar, ornek "Metin · Threads"), bos satir, metinde olmayan etiketler
    (sayfadaki Kopyala ile ayni kural)."""
    al = sh.get("alanlar") or {}
    m = str(al.get(anahtar, "") if anahtar else next((v for k, v in al.items() if k.lower() == "metin"), "")).strip()
    ham = str(next((v for k, v in al.items() if k.lower() == "etiketler"), ""))
    var = {x.lower() for x in re.findall(r"#\w+", m)}
    gor, et = set(), []
    for x in re.split(r"[\s,;]+", ham):
        t = re.sub(r"\W", "", x.lstrip("#"))
        if t and t.lower() not in gor:
            gor.add(t.lower())
            if "#" + t.lower() not in var:
                et.append("#" + t)
    return m + ((("\n\n" if m else "") + " ".join(et)) if et else "")


def paylasim(veri_yolu, sid):
    """Zamanlayiciya (Postiz gibi) gidecek tek paylasim: metin, slot, tarih, durum, gorseller. JSON basar."""
    s = oku(veri_yolu).get("senaryo") or {}
    for b in s.get("bolumler") or []:
        sh_l = b.get("sahneler") or []
        ids = [str(x.get("id")) for x in sh_l]
        if sid not in ids:
            continue
        i = ids.index(sid)
        sh, sl = sh_l[i], b.get("slotlar") or []
        slot = sl[i] if i < len(sl) else None
        print(json.dumps({"id": sid, "ad": sh.get("ad"), "etiket": sh.get("etiket"), "durum": sh.get("durum"), "slot": slot,
                          "tarih": slot_tarihi(slot, s.get("tarih")) if slot else None, "metin": paylasim_metni(sh),
                          "kanallar": {(PLAN_METIN.match(k).group(1) or "ana").strip(): paylasim_metni(sh, k) for k in (sh.get("alanlar") or {}) if PLAN_METIN.match(k)},
                          "gorseller": [k.get("url") for k in sh.get("kareler") or [] if isinstance(k, dict) and k.get("url")]},
                         ensure_ascii=False, indent=1))
        return
    sys.exit("paylasim: %s yok" % sid)


def _senaryo_fountain(s, kararlar=None):
    """Fountain: senaristlerin duz metin bicimi (Highland, Fade In, Final Draft ice alir)."""
    sat = ["Title: " + str(s.get("ad", "Senaryo")), "Credit: Senaryo", "Draft date: " + str(s.get("tarih", "")), "Notes: sürüm " + str(s.get("surum", "0.1"))]
    for k, v in (s.get("bilgi") or {}).items():   # baslik sayfasinda serbest anahtar: sure, dil, format
        if str(k).strip() and str(v).strip():
            sat.append("%s: %s" % (str(k).strip().replace(":", ""), str(v).replace("\n", " ").strip()))
    sat.append("")
    if s.get("logline"):
        sat += ["= " + str(s["logline"]).replace("\n", " "), ""]
    for b in s.get("bolumler") or []:
        sat += ["# " + str(b.get("ad", "")), ""]
        for sh in b.get("sahneler") or []:
            sat += [".%s · %s" % (sh.get("id"), str(sh.get("ad", "")).upper()), ""]
            for k, v in (sh.get("alanlar") or {}).items():
                v = str(v).strip()
                if re.search(r"prompt", k, re.I):
                    sat += ["[[%s: %s]]" % (k, v.replace("\n", " ")), ""]
                elif k.lower() in ("görüntü", "goruntu", "anlatı", "anlati", "aksiyon"):
                    sat += [v, ""]
                else:
                    sat += ["%s: %s" % (k.upper(), v), ""]
    if s.get("karakterler"):
        sat += ["# Karakterler", ""] + ["%s%s" % (k.get("ad"), (": " + "; ".join(str(k[x]) for x in ("rol", "gorunus", "motivasyon", "ses") if k.get(x))) if any(k.get(x) for x in ("rol", "gorunus", "motivasyon", "ses")) else "") for k in s["karakterler"]] + [""]
    ks = _karar_satirlari(kararlar)
    if ks:
        sat += ["# Alınan kararlar", ""] + ["%s · %s: %s" % (i, t, c.replace("\n", " ")) for i, t, c in ks] + [""]
    return "\n".join(sat).rstrip() + "\n"


def _senaryo_yazdir(s, metin):
    """Yazdirilabilir sayfa: tarayicida acilir, Ctrl+P ile PDF olur."""
    govde = []
    for sat in metin.splitlines():
        t = html.escape(sat)
        t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
        if sat.startswith("# "):
            govde.append("<h1>%s</h1>" % t[2:])
        elif sat.startswith("## "):
            govde.append("<h2>%s</h2>" % t[3:])
        elif sat.startswith("#### "):
            govde.append("<h3>%s</h3>" % t[5:])
        elif sat.startswith("- "):
            govde.append("<p class='alan'>%s</p>" % t[2:])
        elif sat.startswith("|"):
            if not re.match(r"^\|[\s|:-]+\|$", sat):
                govde.append("<p class='tablo'>%s</p>" % " · ".join(x.strip() for x in t.strip("|").split("|") if x.strip()))
        elif sat.strip():
            govde.append("<p>%s</p>" % t)
    return ("<!doctype html><html lang='tr'><head><meta charset='utf-8'><title>%s</title><style>"
            "@page{margin:2.2cm}body{font:12pt/1.55 'Courier Prime',Courier,monospace;color:#111;max-width:42em;margin:2em auto;padding:0 1em}"
            "h1{font-size:18pt;text-align:center;margin:0 0 1em}h2{font-size:13pt;text-transform:uppercase;border-bottom:1px solid #999;margin:2em 0 .6em}"
            "h3{font-size:12pt;text-transform:uppercase;margin:1.6em 0 .4em;break-after:avoid}p{margin:.35em 0}p.alan{margin-left:2em}"
            "@media print{a{color:inherit}}</style></head><body>%s</body></html>") % (html.escape(str(s.get("ad", "Senaryo"))), "\n".join(govde))


def _sahne_bul(s, sid):
    for b in s.get("bolumler") or []:
        for sh in b.get("sahneler") or []:
            if str(sh.get("id")) == sid:
                return b, sh
    return None, None


def _sahne_uygula(veri, sid, alan, metin):
    """Tek sahne alanini degistirir (bellekte); hata metni ya da None dondurur."""
    s = veri.get("senaryo")
    if not isinstance(s, dict):
        return "kaynakta senaryo alani yok"
    b, sh = _sahne_bul(s, sid)
    if sh is None:
        return "%s yok (yeni sahne icin sahne-ekle)" % sid
    if alan == "ad":
        sh["ad"] = metin
    elif alan == "durum" and metin not in PLAN_DURUM + ("-",):
        return "%s durum: %s (- siler)" % (sid, ", ".join(PLAN_DURUM))
    elif alan in ("etiket", "ozet", "yanit", "durum", "zamanlama"):   # zamanlama: zamanlayicidaki onizleme baglantisi   # plan kipi: satir etiketi, gorunen ozet, son nota yanit, durum
        if metin == "-":
            sh.pop(alan, None)
        else:
            sh[alan] = metin
    elif alan == "bagli":
        sh["bagli"] = [x.strip() for x in metin.split(",") if x.strip()]
    elif alan == "sure":
        if metin == "-":
            sh.pop("sure", None)
        else:
            try:
                sh["sure"] = int(float(metin.replace(",", ".")))
            except ValueError:
                return "sure saniye olarak sayi olmali"
    elif alan == "kimler":
        sh["kimler"] = [x.strip() for x in metin.split(",") if x.strip()] if metin != "-" else []
        if not sh["kimler"]:
            sh.pop("kimler")
    elif alan == "kare":
        if metin == "-":
            sh.pop("kareler", None)
        else:
            url, _, ad = metin.partition("|")
            sh.setdefault("kareler", []).append(dict({"url": url.strip()}, **({"ad": ad.strip()} if ad.strip() else {})))
    elif metin == "-":
        (sh.get("alanlar") or {}).pop(alan, None)
    else:
        sh.setdefault("alanlar", {})[alan] = metin
    return None


def _sahne_canli(veri, veri_yolu):
    """74 (D217): sahne degisikligi canli belgeyle gider; tam yayin yalniz yeni dosya ya da disa aktarim icin."""
    if not veri.get("url"):
        return ""
    yol, uyari = canli_hazirla(veri, veri_yolu)
    if not yol:
        return "; " + "; ".join(uyari)
    return "; yaz: " + _canli_yazma(veri, yol) + ("".join("; uyari: " + u for u in uyari) if uyari else "")


def sahne(veri_yolu, sid, alan, metin):
    veri = oku(veri_yolu)
    h = _sahne_uygula(veri, sid, alan, metin)
    if h:
        sys.exit("sahne: " + h)
    yaz(veri_yolu, veri)
    print("sahne %s: %s guncellendi%s" % (sid, alan, _sahne_canli(veri, veri_yolu)))


def sahne_toplu(veri_yolu, metin):
    """Toplu sahne: her satir 'S3 sure 25', 'S4 kimler Ali,Deniz', 'S5 not metin', 'S2 kare yol|ad'. Hepsi ya da hicbiri."""
    veri = oku(veri_yolu)
    hata, yapilan = [], []
    for no, sat in enumerate(str(metin).splitlines(), 1):
        if not sat.strip() or sat.lstrip().startswith("#"):
            continue
        p = sat.strip().split(None, 2)
        if len(p) < 3:
            hata.append("satir %d: 'S3 alan deger' bicimi" % no)
            continue
        sid, alan, deger = p
        alan = "Not" if alan == "not" else alan   # sahnenin not alani
        if "—" in deger:
            hata.append("satir %d: uzun tire (—) yasak" % no)
            continue
        h = _sahne_uygula(veri, sid, alan, deger)
        if h:
            hata.append("satir %d: %s" % (no, h))
        else:
            yapilan.append("%s %s" % (sid, alan))
    if hata:
        sys.exit("sahne --toplu: hicbir sey yazilmadi\n  " + "\n  ".join(hata))
    yaz(veri_yolu, veri)
    print("toplu sahne: %d degisiklik (%s)%s" % (len(yapilan), ", ".join(yapilan), _sahne_canli(veri, veri_yolu)))


def sahne_ekle(veri_yolu, bolum, sid, ad, sonra=None):
    veri = oku(veri_yolu)
    s = veri.setdefault("senaryo", {"ad": veri.get("title", "Senaryo").split(";")[0], "surum": "0.1", "bolumler": []})
    if _sahne_bul(s, sid)[1] is not None:
        sys.exit("sahne-ekle: %s zaten var" % sid)
    bl = s.setdefault("bolumler", [])
    i = int(bolum) - 1
    while len(bl) <= i:
        bl.append({"ad": "Bölüm %d" % (len(bl) + 1), "sahneler": []})
    sh = bl[i].setdefault("sahneler", [])
    yeni = {"id": sid, "ad": ad, "alanlar": {}}
    k = next((j + 1 for j, x in enumerate(sh) if str(x.get("id")) == sonra), len(sh)) if sonra else len(sh)
    sh.insert(k, yeni)
    yaz(veri_yolu, veri)
    print("sahne eklendi: %s (bolum %s, %d. sira)%s" % (sid, bolum, k + 1, _sahne_canli(veri, veri_yolu)))


def sahne_sira(veri_yolu, dizi):
    """kullanıcının sayfada surukleyerek onerdigi sirayi uygular: "S1,S2|S4,S3" (| bolum ayirir)."""
    veri = oku(veri_yolu)
    s = veri.get("senaryo")
    if not isinstance(s, dict):
        sys.exit("sahne-sira: kaynakta senaryo alani yok")
    bl = s.get("bolumler") or []
    hepsi = {str(sh.get("id")): sh for b in bl for sh in b.get("sahneler") or []}
    yeni = [[x.strip() for x in parca.split(",") if x.strip()] for parca in dizi.split("|")]
    duz = [x for p in yeni for x in p]
    if sorted(duz) != sorted(hepsi) or len(set(duz)) != len(duz):
        sys.exit("sahne-sira: her sahne tam bir kez olmali (eksik: %s, fazla: %s)" % (", ".join(sorted(set(hepsi) - set(duz))) or "-", ", ".join(sorted(set(duz) - set(hepsi))) or "-"))
    if len(yeni) != len(bl):
        sys.exit("sahne-sira: %d bolum var, %d grup verildi" % (len(bl), len(yeni)))
    for b, p in zip(bl, yeni):
        b["sahneler"] = [hepsi[x] for x in p]
    yaz(veri_yolu, veri)
    print("sahne sirasi: " + " | ".join(",".join(p) for p in yeni) + _sahne_canli(veri, veri_yolu))


def uretim(veri_yolu, sid, arac, prompt, deneme, secim):
    veri = oku(veri_yolu)
    s = veri.get("senaryo")
    _, sh = _sahne_bul(s or {}, sid)
    if sh is None:
        sys.exit("uretim: %s yok" % sid)
    k = {"arac": arac, "prompt": prompt, "secim": secim, "at": datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")}
    if str(deneme).strip() and str(deneme) != "-":
        k["deneme"] = deneme
    sh.setdefault("uretim", []).append(k)
    yaz(veri_yolu, veri)
    print("uretim kaydi: %s (%d kayit)" % (sid, len(sh["uretim"])))


def surum(veri_yolu, no, ne):
    veri = oku(veri_yolu)
    s = veri.get("senaryo")
    if not isinstance(s, dict):
        sys.exit("surum: kaynakta senaryo alani yok")
    bugun = datetime.date.today().isoformat()
    s["surum"], s["tarih"] = str(no), bugun
    s.setdefault("gunluk", []).append({"surum": str(no), "tarih": bugun, "ne": _kisa(ne, 300)})
    yaz(veri_yolu, veri)
    print("senaryo surumu %s (%s)" % (no, bugun))


def ice_al(sayfa_yolu, veri_yolu, canli_yolu=None):
    """Yayindaki sayfadan maddeleri kaynak JSON'a cikarir (sohbet ortaminda kaynak yoksa ya da eski defter yukseltilirken).
    72: canli belge (ArtifactData get ajan/canli) verilirse sonraki degisiklikler, islendi haritasi ve konular da gelir;
    taban onbellegi kurulur, sonraki tur tam yayin istemez. Kaynak kaybolunca cevaplarin yeniden 'islenmedi' gorunmesini onler."""
    t = io.open(sayfa_yolu, encoding="utf-8").read()
    m = re.search(r'<script type="application/json" id="defter">\s*(.*?)\s*</script>', t, re.S)
    if not m:
        sys.exit("ice-al: sayfada defter verisi yok")
    v = json.loads(m.group(1).replace("<\\/", "</"))
    if v.get("veri") and not v.get("items"):
        sys.exit("ice-al: bu sayfa maddeleri ayri dosyada tutuyor (%s); o dosyayi Artifact read ile al, kaynak olarak kullan" % v["veri"])
    if pathlib.Path(veri_yolu).exists():
        sys.exit("ice-al: %s zaten var; ustune yazmam" % veri_yolu)
    sayfa_taban = v.get("taban")
    sayfa_items = json.loads(json.dumps(v.get("items") or []))
    for k in ("veri", "uretildi", "merkez", "repo", "dal", "taban"):
        v.pop(k, None)
    if isinstance(v.get("senaryo"), dict):   # senaryo sayfalari ureteçten gelir; kaynaga donmez
        v["sayfalar"] = [x for x in v.get("sayfalar") or [] if x.get("id") not in ("senaryo", "degisiklikler", "uretim")]
        if not v["sayfalar"]:
            v.pop("sayfalar")
    c, notlar = None, []
    if canli_yolu:
        c = json.loads(io.open(canli_yolu, encoding="utf-8").read())
        if isinstance(c.get("data"), dict) and "items" not in c:
            c = c["data"]
        if c.get("islendi"):   # islendi cevap ozetine bagli, tabana degil: her durumda gelir
            v["islendi"] = c["islendi"]
        if c.get("konular"):
            v["konular"] = c["konular"]
        if c.get("taban") and sayfa_taban and c["taban"] != sayfa_taban:
            notlar.append("canli belge baska bir yayina ait (taban farkli); maddeleri uygulanmadi, islendi kaydi geldi")
            c = None
        else:
            if isinstance(c.get("senaryo"), dict):   # plan kipi: yayinlanmamis plan degisiklikleri yalniz canlida
                sn = {k: x for k, x in c["senaryo"].items() if k != "surumler"}
                v["senaryo"] = dict(v.get("senaryo") or {}, **sn)
            by = {str(x.get("id")): x for x in v.get("items") or []}
            sira = [str(x.get("id")) for x in v.get("items") or []]
            for x in c.get("items") or []:
                i = str(x.get("id"))
                if i not in by:
                    sira.append(i)
                by[i] = x
            for i in c.get("sil") or []:
                by.pop(str(i), None)
            v["items"] = [by[i] for i in sira if i in by]
            notlar.append("canli uygulandi: %d degisen madde, %d islendi kaydi" % (len(c.get("items") or []), len(c.get("islendi") or {})))
    if isinstance(v.get("senaryo"), dict):   # sablon 55: sayfadaki senaryo uretilmis alanlar tasir; kaynaga yalniz yapi doner
        for k in ("surumler", "dosya"):
            v["senaryo"].pop(k, None)
        if isinstance(v["senaryo"].get("bolumler"), list):   # plan tarihleri uretecten gelir (slot etiketinden)
            v["senaryo"]["bolumler"] = [{k: x for k, x in b.items() if k != "tarihler"} if isinstance(b, dict) else b for b in v["senaryo"]["bolumler"]]
    pathlib.Path(veri_yolu).parent.mkdir(parents=True, exist_ok=True)
    yaz(veri_yolu, v)
    if sayfa_taban:   # taban ve canli onbellegi: tur yayindaki sayfaya gore fark yazar, tam yayin gerekmez
        cik = _merkez_klasoru(veri_yolu, v.get("id"))
        cik.mkdir(parents=True, exist_ok=True)
        _gitignore()
        tb = {"taban": sayfa_taban, "maddeler": {str(x.get("id")): _json_ozet(x) for x in sayfa_items},
              "dosyalar": sorted(set().union(*[_madde_dosyalari(x) for x in sayfa_items]) if sayfa_items else [])}
        io.open(cik / "taban.json", "w", encoding="utf-8").write(json.dumps(tb, ensure_ascii=False))
        if c is not None:
            io.open(cik / "canli.json", "w", encoding="utf-8").write(json.dumps(c, ensure_ascii=False))
    else:
        notlar.append("sayfada taban yok: ilk tur tam yayin ister")
    if not canli_yolu:
        notlar.append("islendi kaydi sayfada yok: ArtifactData get ajan/canli (out_dir) ile kaydet, ice-al'i ucuncu arguman olarak o dosyayla calistir; yoksa islenmis cevaplar yeniden gelir")
    print("ice alindi: %s (%d madde)%s" % (veri_yolu, len(v.get("items") or []), "".join("\n  " + n for n in notlar)))


def liste(veri_yolu):
    veri = oku(veri_yolu)
    for m in veri["items"]:
        ek = len(m.get("ekler") or []) + len(m.get("gorseller") or [])
        print("%s | %s | %s | %s%s" % (m.get("id"), m.get("type"), m.get("priority"), m.get("title"), ("  [%d dosya]" % ek) if ek else ""))


def _merkez_klasoru(veri_yolu, did):
    return pathlib.Path(veri_yolu).resolve().parent / ".merkez" / str(did)


def _l(c):
    """karar kaydindaki sonuc: secim ve not birlikte (not kaybolmaz)."""
    p = [str(x) for x in (c.get("label"), c.get("note")) if x]
    if c.get("ret"):
        p.append("Hayir: " + str(c["ret"]))
    return _kisa(" · ".join(p) or "tamam", 200)


def _yanit_gerek(c):
    return bool(c.get("note") or c.get("notlar") or c.get("sorular") or c.get("ret") or c.get("sinif") in ("soru", "serbest", "ret"))


def kapanis_denetle(veri, veri_yolu, hata, uyari):
    """Son 'oku'da islenmemis gorunen cevaplar: maddeden cikan notlu cevabin karar kaydinda 'y' (ne yapildi) olmali."""
    yol = _merkez_klasoru(veri_yolu, veri.get("id")) / "bekleyen.json"
    if not yol.is_file():
        return
    try:
        bekleyen = json.loads(yol.read_text(encoding="utf-8"))
    except ValueError:
        return
    simdiki = {str(m.get("id")) for m in veri.get("items") or []}
    kk = {str(k.get("id")): k for k in veri.get("kararlar") or [] if isinstance(k, dict)}
    for iid, b in sorted(bekleyen.items()):
        if (kk.get(iid) or {}).get("y"):
            continue
        if iid.startswith("UG-"):
            uyari.append("%s (kullanicinin ekledigi madde) yanitlanmadi: isle, `kapat` ile ne yaptigini yaz" % iid)
        elif iid in simdiki:
            uyari.append("%s cevaplandi, hala acik: isle ve `kapat %s \"ne yaptin\"`" % (iid, iid))
        elif b.get("yanit_gerek"):
            hata.append("%s maddeden cikti ama notuna, sorusuna ya da retine ne yapildigi yazilmadi: `defter-yap.py kapat VERI.json %s \"ne yaptin\"`" % (iid, iid))


def _onbellek(veri_yolu, did, ad):
    yol = _merkez_klasoru(veri_yolu, did) / ad
    try:
        return json.loads(yol.read_text(encoding="utf-8")) if yol.is_file() else {}
    except ValueError:
        return {}


def _kosul_tutar(kosul, secim):
    sik = kosul.get("sik")
    sik = [str(x) for x in (sik if isinstance(sik, list) else [sik])]
    sec = [str(x) for x in (secim if isinstance(secim, list) else ([secim] if secim not in (None, "") else []))]
    return bool(set(sik) & set(sec))


def _kapat_uygula(veri, ciftler, cevaplar):
    """kapat cekirdegi (kaynak bellekte degisir, yazmaz): karar kaydina y, islendi haritasina ozet;
    form alani formundan cikar (alan kalmazsa form kapanir); kosulu tutmayan cocuklar kendiliginden gereksiz kapanir.
    Dondurur: (kapanan id'ler, kendiliginden kapananlar)."""
    kk = {str(k.get("id")): k for k in veri.get("kararlar") or [] if isinstance(k, dict) and k.get("id")}
    maddeler = _maddeler(veri)
    islendi = veri.setdefault("islendi", {})
    simdi = _simdi()
    sira = [(str(i), y, False) for i, y in ciftler]
    secim, kapanan, kendi = {}, [], []
    i = 0
    while i < len(sira):
        iid, y, oto = sira[i]
        i += 1
        c = cevaplar.get(iid) or {}
        m = maddeler.get(iid) or {}
        k = dict(kk.get(iid) or {"id": iid})
        k["t"] = k.get("t") or _kisa(m.get("title") if c.get("_mesaj") else (c.get("q") or c.get("title") or m.get("title") or iid), 100) or iid
        if c and not k.get("l") and not oto:
            k["l"] = _l(c) if not iid.startswith("UG-") else _kisa(c.get("body") or c.get("title") or "", 200)
        k["at"] = (c.get("doneAt") or simdi) if iid.startswith("SN-") else (k.get("at") or c.get("doneAt") or c.get("createdAt") or simdi)
        k["y"] = _kisa(y, 300)
        if m.get("type"):
            k["tip"] = m["type"]
        konu = next((x.get("ad") for x in veri.get("konular") or [] if isinstance(x, dict) and m.get("konu") and x.get("id") == m["konu"]), None)
        if konu:
            k["k"] = konu
        if oto:
            k["gereksiz"] = True
        kk[iid] = k
        if c and not iid.startswith(("SN-", "UG-")):
            islendi[iid] = _ozet(c)
        elif c:
            islendi[iid] = c.get("_bozet") or belge_ozeti(c)   # sahne ve senden: zaman damgasi degil, ham belgenin ozeti
        if iid in maddeler and iid not in kapanan:
            kapanan.append(iid)
            if oto:
                kendi.append(iid)
        secim[iid] = c.get("choice") if c and not c.get("acik") else None
        bekleyen = {x for x, _, _ in sira}
        if m.get("type") == "form":   # form kapaninca kalan alanlari da kapanir (karar kaydi ve ozet)
            for a in m.get("alanlar") or []:
                if str(a.get("id")) not in bekleyen:
                    sira.append((str(a.get("id")), y, oto))
            bekleyen = {x for x, _, _ in sira}
        if c.get("_mesaj") and c.get("label") and secim[iid] in (None, "", []):
            continue   # mesajdaki sik adi seceneklere eslesmedi: kosul bilinmiyor, cocuklara dokunma
        for ch in veri.get("items") or []:
            ks = ch.get("kosul")
            cid = str(ch.get("id"))
            if isinstance(ks, dict) and str(ks.get("madde")) == iid and cid not in bekleyen and not _kosul_tutar(ks, secim[iid]):
                sec = secim[iid]
                sira.append((cid, "gereksiz: kosul tutmadi (%s=%s)" % (iid, ",".join(map(str, sec)) if isinstance(sec, list) else (sec or "cevapsiz")), True))
    giden = set()
    for iid in kapanan:
        f = maddeler[iid].get("_form")
        if f:
            fm = next((x for x in veri["items"] if str(x.get("id")) == f), None)
            if fm is not None:
                fm["alanlar"] = [a for a in fm.get("alanlar") or [] if str(a.get("id")) != iid]
                if not fm["alanlar"]:
                    giden.add(f)
        else:
            giden.add(iid)
    veri["kararlar"] = sorted(kk.values(), key=lambda x: x.get("at", ""), reverse=True)
    if giden:
        if veri.get("silinmez"):
            bugun = datetime.date.today().isoformat()
            veri["arsiv"] = (veri.get("arsiv") or []) + [dict(m, arsivAt=bugun) for m in veri["items"] if str(m.get("id")) in giden]
        veri["items"] = [m for m in veri["items"] if str(m.get("id")) not in giden]
    return kapanan, kendi


def _rapor_okundu(veri, cevaplar):
    """Tamamlanan rapor ve bilgi maddesi notsuzsa kendiliginden 'okundu' kapanir (oku ve tur)."""
    mm = {str(m.get("id")): m for m in veri.get("items") or []}
    isl = veri.get("islendi") or {}
    return [k for k, c in sorted(cevaplar.items()) if (mm.get(k) or {}).get("type") in ("report", "info") and not c.get("acik")
            and not c.get("taslak") and not _yanit_gerek(c) and not c.get("ciktilar") and isl.get(k) != _ozet(c)]


def kapat(veri_yolu, cift):
    if not cift or len(cift) % 2:
        sys.exit('kapat: VERI.json ID "ne yaptin" [ID "ne yaptin" ...]')
    veri = oku(veri_yolu)
    cevaplar = _onbellek(veri_yolu, veri.get("id"), "cevaplar.json")
    kapanan, kendi = _kapat_uygula(veri, list(zip(cift[::2], cift[1::2])), cevaplar)
    yaz(veri_yolu, veri)
    print("kapandi: %s%s  (kalan %d madde)" % (", ".join(cift[::2]), ("; kendiliginden (kosul tutmadi): " + ", ".join(kendi)) if kendi else "", len(veri["items"])))
    # belgeler veritabaninda kalir: islendi haritasi ve karar kaydi, oku'nun onlari bir daha basmamasina yeter


YAYINDA = False
SEN_UYARI = []
BETIK = pathlib.Path(__file__).resolve()


def _ayar(veri_yolu):
    for d in (pathlib.Path(veri_yolu).resolve().parent, pathlib.Path(veri_yolu).resolve().parent.parent):
        if (d / "ayar.json").is_file():
            try:
                return json.loads((d / "ayar.json").read_text(encoding="utf-8"))
            except ValueError:
                return {}
    return {}


def _depo(veri_yolu):
    """ayar.json'daki repo ya da git uzak adresinden (owner/repo, varsayilan dal)."""
    import subprocess
    ay = _ayar(veri_yolu)
    if ay.get("repo"):
        return ay["repo"], ay.get("dal") or "main"
    kok = pathlib.Path(veri_yolu).resolve().parent
    try:
        u = subprocess.run(["git", "-C", str(kok), "config", "--get", "remote.origin.url"], capture_output=True, text=True, timeout=5).stdout.strip()
    except Exception:
        return None
    m = re.search(r"[:/]([\w.-]+)/([\w.-]+?)(?:\.git)?/?$", u)
    if not m:
        return None
    dal = "main"
    try:
        s = subprocess.run(["git", "-C", str(kok), "symbolic-ref", "--short", "refs/remotes/origin/HEAD"], capture_output=True, text=True, timeout=5).stdout.strip()
        if s.startswith("origin/"):
            dal = s.split("/", 1)[1]
    except Exception:
        pass
    return "%s/%s" % (m.group(1), m.group(2)), dal


def _gitignore():
    """.merkez/ (okuma onbellegi) git'e girmesin: proje kokunde .gitignore'a eklenir."""
    kok = pathlib.Path.cwd()
    if not (kok / ".git").exists():
        return
    g = kok / ".gitignore"
    t = g.read_text(encoding="utf-8") if g.exists() else ""
    if ".merkez/" not in t.split():
        g.write_text(t + ("" if t.endswith("\n") or not t else "\n") + ".merkez/\n", encoding="utf-8")


def uret(veri_yolu, cikti_yolu, sablon=SABLON, tek=False, yayin=False, ayrinti=False):
    veri = json.loads(io.open(veri_yolu, encoding="utf-8").read())
    for alan in ("id", "title", "items"):
        if alan not in veri:
            sys.exit("eksik alan: " + alan)
    # bekleme olcumu: her madde ilk uretildigi gunu tasir
    simdi = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    damga = [it for it in veri["items"] if not it.get("acildi")]
    for it in damga:
        it["acildi"] = simdi
    if damga:
        yaz(veri_yolu, veri)
    # sablon 52: metindeki yollar GitHub'a baglanir; depo ve varsayilan dal kendiliginden bulunur (ajan yazmaz)
    if not veri.get("repo"):
        dep = _depo(veri_yolu)
        if dep:
            veri = dict(veri, repo=dep[0], dal=dep[1])
    duzeltme = secenek_duzelt(veri)   # kaynakta da duzelir: ajan bir sonraki turda temiz veriyle calisir
    if duzeltme:   # kaynaga yalniz sik duzeltmesi yazilir (repo gibi uretimde eklenenler yazilmaz)
        kaynak = json.loads(io.open(veri_yolu, encoding="utf-8").read())
        secenek_duzelt(kaynak)
        yaz(veri_yolu, kaynak)
    veri, sen_harita = senaryo_isle(veri, cikti_yolu)
    hata, yapi_uyari = yapisal(veri)
    yapi_uyari += duzeltme
    kapanis_denetle(veri, veri_yolu, hata, yapi_uyari)
    if not veri.get("url") and pathlib.Path(cikti_yolu).exists():
        yapi_uyari.append("kaynakta url yok: ilk yayindan sonra defterin baglantisini \"url\" olarak yaz (canli belge onunla yazilir)")
    kaynak_islendi = veri.get("islendi") or {}
    kararlar = veri.get("kararlar") or []
    gunluk = None if tek else _gunluk_plani(veri, veri_yolu, cikti_yolu)   # 76: Bitti sekmesinin karar gunlugu
    gomulu = _karar_gunlugu(veri) if tek else []
    veri = {k: v for k, v in veri.items() if k not in ("arsiv", "kararlar", "islendi")}  # arşiv, karar kaydı ve işlendi haritası kaynakta kalır
    eski_gunluk = None if tek or gunluk else _onbellek(veri_yolu, veri["id"], "gunluk.json").get("dosya")
    kapali = 0 if gunluk or gomulu else sum(1 for k in kararlar if isinstance(k, dict) and not str(k.get("id")).startswith("SN-"))
    if kapali:
        veri["kararKapali"] = kapali   # sayfa yalniz sayiyi bilir; metin gitmez
    if gunluk:
        veri["kararDosya"], veri["kararSay"] = gunluk["ad"], gunluk["sayi"]
    elif gomulu:
        veri["kararGunluk"] = gomulu
    tb = _taban(veri["items"])
    veri["taban"] = tb["taban"]   # surum 70: sayfa canli belgeyi yalniz canli.taban == D.taban ise uygular
    gorunen = json.dumps(veri, ensure_ascii=False, separators=(",", ":"))   # sayfada sikistirilmis: yeni oturumda ajana geri verilen metin kisa olur
    if "—" in gorunen:
        sys.exit("uzun tire (—) yasak; noktali virgul veya parantez kullan")
    m_hata, m_uyari, harita = medya_denetle(veri, cikti_yolu)
    harita.update(sen_harita)
    if gunluk:
        harita[gunluk["ad"]] = gunluk["yerel"]
    elif eski_gunluk:
        harita["ekler/%s/%s" % (veri["id"], eski_gunluk)] = None   # gunluk kapandi: yayindaki dosya da kalkar
    hata += m_hata
    yapi_uyari += m_uyari
    if hata:
        for u in yapi_uyari:
            print("  uyari: " + u)
        for h_ in hata:
            print("  HATA: " + h_)
        sys.exit("%d yapisal hata; duzeltmeden uretilmez" % len(hata))
    # script etiketini kapatabilecek dizi ve HTML'i bozabilecek karakterler
    gorunen = gorunen.replace("</", "<\\/")

    uyarilar = yapi_uyari + SEN_UYARI + ["yazim: " + u for u in denetle(veri)]
    uyarilar.sort(key=lambda u: 0 if ("kapat" in u or "url yok" in u or "yanitlanmadi" in u) else 1)   # is bekleyen uyari once

    cikti = pathlib.Path(cikti_yolu)
    cikti.parent.mkdir(parents=True, exist_ok=True)
    eski_veri = cikti.with_name(cikti.stem + ".veri.json")
    if eski_veri.exists():
        eski_veri.unlink()   # sablon 51: maddeler sayfanin icinde; ayri veri.json yok
    h = sablon_metni(sablon)
    i = h.index(BAS)
    j = h.index(SON, i)
    h = h[: i + len(BAS)] + "\n" + gorunen + "\n" + h[j:]
    baslik = html.escape(veri["title"].split(";")[0].strip(), quote=False)
    h = re.sub(r"<title>.*?</title>", lambda m: "<title>" + baslik + "</title>", h, count=1)
    if not tek:
        # sablon 51: sayfa ince (baslik, maddeler, iki baglanti); stil ve kod adi icerik ozetli ayri dosyada.
        # Yeni oturumda platform yayindan once canli sayfayi ajana geri verir; ince sayfa bu bedeli ~60k'dan
        # maddelerin boyuna indirir. Kod dosyasi degismedikce yeniden gonderilmez (ret gelirse haritadan cikar).
        h, kod = incelt(h)
        for ad, icerik in kod.items():
            yol = cikti.parent / ad
            if not yol.exists():
                io.open(yol, "w", encoding="utf-8").write(icerik)
            try:
                harita[ad] = str(yol.resolve().relative_to(pathlib.Path.cwd().resolve()))
            except ValueError:
                harita[ad] = str(yol.resolve())

    io.open(cikti_yolu, "w", encoding="utf-8").write(h)
    canli_yol = None
    if not tek:   # tam yayin: taban guncellenir, canli birikim sifirlanir
        _gitignore()
        if gunluk:
            _gunluk_yaz(gunluk, veri_yolu, veri["id"], yayin)
        elif eski_gunluk and yayin:
            io.open(_merkez_klasoru(veri_yolu, veri["id"]) / "gunluk.json", "w", encoding="utf-8").write("{}")
        cik = _merkez_klasoru(veri_yolu, veri["id"])
        cik.mkdir(parents=True, exist_ok=True)
        io.open(cik / "taban.json", "w", encoding="utf-8").write(json.dumps(tb, ensure_ascii=False))
        no = _sablon_no(sablon)   # 71: goc eski sablonla yayinlanmis defteri kaynaktan tanir
        kaynak = json.loads(io.open(veri_yolu, encoding="utf-8").read())
        if no and kaynak.get("sablon") != no:
            kaynak["sablon"] = no
            yaz(veri_yolu, kaynak)
        canli_yol, _ = canli_hazirla({"id": veri["id"], "url": veri.get("url"), "items": veri["items"], "islendi": kaynak_islendi, "konular": veri.get("konular"),
                                      "kararlar": kararlar, "ayarlar": veri.get("ayarlar")}, veri_yolu, taban=tb)
    if ayrinti:
        for u in uyarilar:
            print("  uyari: " + u)
        print("yazildi: %s  (%d madde, sayfa %d KB)" % (cikti_yolu, len(veri["items"]), len(h) // 1024))
        if harita:
            print("yayin icin Artifact files (aynen ver; yeni oturumda bir dosya \"okumadin\" diye reddedilirse ve o dosyayi bu turda degistirmediysen haritadan cikar, yeniden gonder):")
            print(json.dumps(harita, ensure_ascii=False))
        if canli_yol:
            print("ayni mesajda paralel: " + _canli_yazma(veri, canli_yol))
        if yayin:
            _yayin_durumu(veri_yolu, veri["id"], harita)
        return
    print("yazildi: %s  (%d madde, %d KB)%s" % (cikti_yolu, len(veri["items"]), len(h) // 1024,
          ("; %d uyari: %s%s (--ayrinti)" % (len(uyarilar), "; ".join(_kisa(u, 90) for u in uyarilar[:2]), "; ..." if len(uyarilar) > 2 else "")) if uyarilar else ""))
    if yayin:
        degisen = _yayin_durumu(veri_yolu, veri["id"], harita)
        print("yayin: %s; ayni mesajda paralel: %s" % (("files " + json.dumps(degisen, ensure_ascii=False)) if degisen else "files verme (degisen dosya yok)",
                                                      _canli_yazma(veri, canli_yol) if canli_yol else "canli yok"))


def _yayin_durumu(veri_yolu, did, harita):
    """Yayin haritasindan yalniz son yayindan beri yeni ya da degisen dosyalar (icerik ozetiyle)."""
    import hashlib
    yol = _merkez_klasoru(veri_yolu, did) / "yayin.json"
    try:
        once = json.loads(yol.read_text(encoding="utf-8")) if yol.is_file() else {}
    except ValueError:
        once = {}
    simdi, degisen = {}, {}
    for ad, kaynak in harita.items():
        if kaynak is None:   # yayindan kaldirilacak dosya
            degisen[ad] = None
            continue
        f = pathlib.Path(kaynak["from"] if isinstance(kaynak, dict) else kaynak)
        try:
            ozet = hashlib.sha256(f.read_bytes()).hexdigest()[:16]
        except OSError:
            ozet = None
        simdi[ad] = ozet
        # sayfanin kendi stil ve kodu hep gider: reddedilen bir yayin kayda gecmis olsa da sayfa eksik koda baglanmaz
        if ozet is None or once.get(ad) != ozet or re.match(r"^(defter-[0-9a-f]+\.(js|css)|ekler/[^/]+/kararlar-[0-9a-f]+\.json)$", ad):
            degisen[ad] = kaynak
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_text(json.dumps(dict(once, **simdi), ensure_ascii=False), encoding="utf-8")
    return degisen


def incelt(h):
    """Tam sayfayi ince sayfa + stil + kod dosyasina boler. Dosya adlari icerigin ozetidir: kod degismedikce ad ayni."""
    import hashlib
    s0 = h.index("<style>")
    s1 = h.index("</style>", s0)
    css = h[s0 + len("<style>"):s1]
    d0 = h.index(BAS)
    d1 = h.index(SON, d0) + len(SON)
    k0 = h.index("\n<script>\n", d1)
    k1 = h.index("</script>", k0 + 9)
    js = h[k0 + len("\n<script>\n"):k1]
    kabuk = h[s1 + len("</style>"):d0] + h[d1:k0]
    js = "document.body.insertAdjacentHTML('afterbegin'," + json.dumps(kabuk, ensure_ascii=False).replace("</", "<\\/") + ");\n" + js
    ozet = lambda t: hashlib.sha256(t.encode("utf-8")).hexdigest()[:10]
    ad_css, ad_js = "defter-%s.css" % ozet(css), "defter-%s.js" % ozet(js)
    bas = h[:s0]
    m = re.search(r"<!-- karar-defteri (\u015fablon s\u00fcr\u00fcm\u00fc: \d+).*?-->", bas, re.S)
    if m:
        bas = bas.replace(m.group(0), "<!-- karar-defteri %s; stil ve kod: %s, %s -->" % (m.group(1), ad_css, ad_js))
    ince = bas + '<link rel="stylesheet" href="%s">\n' % ad_css + h[d0:d1] + '\n<script src="%s" defer></script>\n' % ad_js + h[k1 + len("</script>"):]
    return ince, {ad_css: css, ad_js: js}


def _belgeler(klasor, koleksiyon="cevap"):
    """ArtifactData out_dir ciktisi: KLASOR/cevap/*.json ya da dogrudan KLASOR/*.json."""
    if not klasor:
        return {}
    k = pathlib.Path(klasor)
    if (k / koleksiyon).is_dir():
        k = k / koleksiyon
    return {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in sorted(k.glob("*.json"))}


def _kisa(metin, n):
    t = re.sub(r"\s+", " ", str(metin or "")).strip()
    return t if len(t) <= n else t[: n - 1].rstrip() + "…"


def _oneri_iliskisi(c, m):
    """Secim onerinle ayni mi: ajan maddeyi acmadan karar verir (ayniysa hazir plani uygular)."""
    if not m or c.get("choice") in (None, "", []) or m.get("recv") in (None, "", []):
        return ""
    sec = sorted(c["choice"]) if isinstance(c["choice"], list) else c["choice"]
    rv = sorted(m["recv"]) if isinstance(m["recv"], list) else m["recv"]
    if sec == rv:
        return " (= onerin)"
    ad = {o.get("v"): o.get("t") for o in m.get("options") or []}
    rv_ad = ", ".join(str(ad.get(x, x)) for x in (rv if isinstance(rv, list) else [rv]))
    return " (onerin degil; onerin: %s)" % _kisa(rv_ad, 60)


def _cevap_metni(c, m=None):
    p = []
    if c.get("label") or c.get("choice"):
        p.append("secim: " + str(c.get("label") or c.get("choice")) + _oneri_iliskisi(c, m))
    if c.get("note"):
        p.append("not: " + c["note"])
    for k in ("sinif", "ret", "gerekce", "gereksiz", "kesin", "teyit", "bekledi"):
        if c.get(k):
            p.append("%s: %s" % (k, c[k]))
    for n in c.get("notlar") or []:
        p.append("%s: %s" % (n.get("ad"), n.get("not")))
    for q in c.get("sorular") or []:
        p.append("soru: " + str(q.get("q") if isinstance(q, dict) else q))
    if c.get("steps"):
        p.append("adimlar: %d/%d" % (sum(1 for x in c["steps"] if x), len(c["steps"])))
    for o in c.get("ortak") or []:   # ortak defter: sahibin sozu gecer, arkadasin notu bilgi
        p.append("ortak %s: %s" % (o.get("kim", "?"), " · ".join(str(x) for x in (o.get("label"), o.get("note")) if x) or ("tamamladi" if o.get("done") else "-")))
    metin = " | ".join(p) or "bos tamamlandi"
    for x in c.get("ciktilar") or []:   # komutun altina yapistirilan cikti: son satirlar
        m = str(x.get("m") or "").rstrip()
        metin += "\n      cikti%s:\n        %s" % ((" [" + _kisa(x.get("k"), 60) + "]") if x.get("k") else "", "\n        ".join(m.splitlines()[-40:]))
    return metin


def _senaryo_oku(veri, veri_yolu, sahne_d, sira_d, kk_once, kuru=False):
    """Senaryo sayfasindan gelenler: sahne notu, kareler, sure, kimler, uretim kaydi, onerilen sira. Kapatilmasi gereken SN- listesini dondurur."""
    s = veri.get("senaryo")
    if not isinstance(s, dict):
        return []
    bekleyen, degisti = [], False
    for k in sorted(sahne_d):
        d, sid = sahne_d[k], k[3:]
        _, sh = _sahne_bul(s, sid)
        if sh is None:
            continue
        # uretim kaydi: kaynaga kendiliginden islenir (token yok)
        var = {u.get("at") for u in sh.get("uretim") or []}
        yeni_u = [{x: u[x] for x in ("arac", "prompt", "deneme", "secim", "at") if u.get(x) not in (None, "")} for u in d.get("uretim") or [] if isinstance(u, dict) and u.get("at") not in var]
        if yeni_u:
            sh.setdefault("uretim", []).extend(yeni_u)
            degisti = True
        p = []
        if str(d.get("not") or "").strip():
            p.append("not: " + str(d["not"]).strip())
        if d.get("sure") not in (None, "") and str(d.get("sure")) != str(sh.get("sure", "")):
            p.append("sure: %s sn (kaynakta %s) -> sahne %s sure %s" % (d["sure"], sh.get("sure", "yok"), sid, d["sure"]))
        if isinstance(d.get("kimler"), list) and sorted(d["kimler"]) != sorted(sh.get("kimler") or []):
            p.append("kimler: %s (kaynakta %s) -> sahne %s kimler \"%s\"" % (", ".join(d["kimler"]) or "-", ", ".join(sh.get("kimler") or []) or "yok", sid, ",".join(d["kimler"]) or "-"))
        for g in d.get("gorseller") or []:
            if not isinstance(g, dict):
                continue
            ek = "%s [asset %s]" % (g.get("ad") or "kare", g.get("id") or g.get("url", "")[:40])
            notlar = [str(g.get("not") or "").strip()] + ["igne %d: %s" % (i + 1, str(x.get("not") or "").strip()) for i, x in enumerate(g.get("igneler") or []) if isinstance(x, dict) and str(x.get("not") or "").strip()]
            p.append("kare " + ek + "".join(" | " + n for n in notlar if n))
        if yeni_u:
            p.append("uretim: %d kayit kaynaga islendi" % len(yeni_u))
        if d.get("onay") and sh.get("durum") not in ("hazir", "yayinda"):   # plan kipi: kullanici metni onayladi
            p.append("onay: metin onaylandi -> sahne %s durum hazir" % sid)
        elif d.get("onay") is False and sh.get("durum") in ("hazir",):
            p.append("onay: geri alindi -> sahne %s durum onay" % sid)
        if d.get("yayinladim") and sh.get("durum") != "yayinda":   # 72: kisi elle paylasti
            p.append("yayinladim: elle paylasildi -> sahne %s durum yayinda" % sid)
        kk = kk_once.get(k) or {}
        isl = (veri.get("islendi") or {}).get(k)
        temiz = isl and d.get("temizlendi") == isl and not str(d.get("not") or "").strip()   # plan kipi: sayfa islenen notu sildi; kalan zaten islendi
        if not p or temiz or (isl and isl == belge_ozeti(d)) or (not isl and kk.get("y") and str(kk.get("at", "")) >= str(d.get("updatedAt", ""))):
            continue
        if any(x.startswith(("not:", "kare ", "sure:", "kimler:", "onay:", "yayinladim:")) for x in p):
            bekleyen.append(k)
        print("  SAHNE   %s %s -> %s" % (sid, _kisa(sh.get("ad"), 40), " | ".join(p)))
    if isinstance(sira_d, dict) and isinstance(sira_d.get("bolumler"), list):
        simdi = [[str(sh.get("id")) for sh in b.get("sahneler") or []] for b in s.get("bolumler") or []]
        oner = [[str(x) for x in b] for b in sira_d["bolumler"] if isinstance(b, list)]
        if oner and oner != simdi:
            dz = "|".join(",".join(b) for b in oner)
            print("  SIRA    onerilen sahne sirasi: %s -> uygun ise: python3 %s sahne-sira %s \"%s\"" % (dz.replace("|", " | "), BETIK, veri_yolu, dz))
    if degisti and not kuru:
        yaz(veri_yolu, veri)
    return bekleyen


def oku_komutu(veri_yolu, url=None, cevap_k=None, durum=None, proje=None, butce=None, eski_k=None,
               mesaj=None, tetik=False, kuru=False):
    """Gelen kutusu (surum 70): cevap yalniz ozeti kaynaktaki islendi haritasindakinden farkliysa basilir.
    Mesaj varsa (haber) mesajdaki her cevabin cekilen belgede ya da haritada oldugu denetlenir (yoksa EKSIK, cikis 3)."""
    veri = oku(veri_yolu)
    did = str(veri.get("id"))
    url = url or veri.get("url")
    aid = url.rstrip("/").split("/")[-1] if url else None
    ham = ".merkez/ham/%s" % did
    haber = haber_coz(mesaj) if mesaj else None
    if mesaj and haber is None:   # eski sayfanin (surum 56) mesaji: ozet yok, tam liste yolu
        if not cevap_k:
            print("ESKI MESAJ: ozetsiz (eski sayfa). Tam liste al: ArtifactData list cevap ve defter (out_dir %s), sonra oku --cevap %s" % (ham, ham))
            sys.exit(3)
        tetik = True
    if haber and haber["id"] != did:
        sys.exit("oku: mesaj %s defterine ait, bu kaynak %s" % (haber["id"], did))
    cik = _merkez_klasoru(veri_yolu, did)
    if not kuru:
        _gitignore()
        cik.mkdir(parents=True, exist_ok=True)
        if (cik / "okunan.json").exists():
            (cik / "okunan.json").unlink()   # surum 70: imlec yok, ozet haritasi var
    cevap = _belgeler(cevap_k)
    eski_k = eski_k or (cevap_k if cevap_k and (pathlib.Path(cevap_k) / "defter").is_dir() else None)
    maddeler = _maddeler(veri)
    tum = dict({str(m.get("id")): m for m in veri.get("arsiv") or []}, **maddeler)
    sizden, kendin, sahne_d, sira_d = {}, [], {}, None
    for k, d in _belgeler(eski_k, "defter").items():
        if not isinstance(d, dict):
            continue
        if k.startswith("SN-"):
            sahne_d[k] = d   # senaryo sayfasinda sahneye not, kare, sure, kimler, uretim kaydi (sablon 55)
            continue
        if k == "_senaryo_sira":
            sira_d = d
            continue
        if k == "_kendin":
            kendin = [str(x) for x in d.get("turler") or [] if str(x).strip()]
            continue
        if k.startswith("UG-") and d.get("title"):
            sizden[k] = d   # kullanicinin "Ajana madde ekle" ile ekledigi madde
            continue
        if k in maddeler and k not in cevap and not d.get("done") and (str(d.get("note") or "").strip() or d.get("choice")):
            # sablon 48 ve oncesi: tamamlanmamis maddedeki not yalniz burada (taslak)
            t = {"q": _kisa(d.get("q") or maddeler[k].get("title"), 100), "acik": True, "taslak": True}
            if str(d.get("note") or "").strip():
                t["note"] = d["note"]
            if d.get("choice"):
                t["choice"] = d["choice"]
                t["label"] = d.get("label") or str(d["choice"])
            cevap[k] = t
            continue
        if k in maddeler and k not in cevap and d.get("done"):
            c = {"q": _kisa(d.get("q") or maddeler[k].get("title"), 100), "doneAt": d.get("doneAt") or d.get("updatedAt") or ""}
            if d.get("choice") is not None:
                c["choice"] = d["choice"]
                c["label"] = d.get("label") or next((o.get("t") for o in maddeler[k].get("options") or [] if o.get("v") == d["choice"]), str(d["choice"]))
            if d.get("note"):
                c["note"] = d["note"]
            cevap[k] = c
    if haber and not cevap_k:   # belge cekilmeden: ajan mesajdan isler
        for k, c in haber["cevap"].items():
            m = maddeler.get(k) or {}
            c["q"] = _kisa(m.get("title") or k, 100)
            if c.get("label") and m.get("options"):   # mesajda sikkin adi gelir; kosul ve karar kaydi icin v'ye cevrilir
                ad = {_sade(o.get("t")): o.get("v") for o in m["options"]}
                ad.update({_sade(o.get("v")): o.get("v") for o in m["options"]})
                parca = [_sade(c["label"])] if _sade(c["label"]) in ad else [_sade(x) for x in c["label"].split(",")]
                if all(x.strip() in ad for x in parca):
                    v = [ad[x.strip()] for x in parca]
                    c["choice"] = v if m.get("coklu") else v[0]
            cevap[k] = c
    islendi = dict(veri.get("islendi") or {})
    islendi0 = dict(islendi)
    veri["islendi"] = islendi
    kk_once = {str(k.get("id")): k for k in veri.get("kararlar") or [] if isinstance(k, dict)}
    oz = {k: _ozet(c) for k, c in cevap.items()}
    tum_id = set(tum) | set(kk_once)
    iki_hafta = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=14)).isoformat()[:19]
    yeni = {k: c for k, c in cevap.items() if islendi.get(k) != oz[k]}
    # 70 oncesi belge (islenmedi alani yok): kapali maddenin cevabi islenmis sayilir, haritaya yazilir (ilk 70 okumasi)
    for k in [k for k in yeni if k not in maddeler and k not in islendi and "islenmedi" not in yeni[k] and not yeni[k].get("_mesaj")
              and (k in tum_id or str(yeni[k].get("doneAt", "")) < iki_hafta)]:
        islendi[k] = oz[k]
        del yeni[k]
    islenmemis = [k for k in yeni if k in maddeler and not yeni[k].get("acik")]
    sorulu = [k for k in yeni if k in maddeler and yeni[k].get("acik") and yeni[k].get("sorular")
              and (k in islendi0 or len(yeni[k]["sorular"]) > len(maddeler[k].get("yanitlar") or []))]
    taslak = [k for k in yeni if k in maddeler and yeni[k].get("acik") and yeni[k].get("taslak") and k not in sorulu]
    for k in yeni:   # gorulen taslak ve yanitlanmis eski soru haritaya: degismedikce bir daha basilmaz
        if k in maddeler and yeni[k].get("acik") and k not in sorulu and not yeni[k].get("_kirpik"):
            islendi[k] = oz[k]
    degisti = [k for k in yeni if k not in maddeler and k in tum_id]
    yabanci = [k for k in sorted(yeni) if k not in maddeler and k not in tum_id and str(yeni[k].get("doneAt", "")) >= iki_hafta]
    senden = [k for k in sorted(sizden) if not (islendi0.get(k) == belge_ozeti(sizden[k]) or (k not in islendi0 and (kk_once.get(k) or {}).get("y")))]
    oto = _rapor_okundu(veri, {k: yeni[k] for k in islenmemis})
    if oto:
        _kapat_uygula(veri, [(k, "okundu") for k in oto], cevap)
    islenmemis = [k for k in islenmemis if k not in oto]
    onceki = _onbellek(veri_yolu, did, "bekleyen.json")
    print("== %s: %d islenmemis cevap, %d yanitsiz soru, %d taslak not, %d senin eklediğin madde%s"
          % (did, len(islenmemis), len(sorulu), len(taslak), len(senden), (", %d degisen" % len(degisti)) if degisti else ""))
    if haber and haber.get("ek"):
        print("  EK NOT  " + _kisa(haber["ek"], 600) + "  (mesajin sonuna yazilan; oku ve gerekiyorsa yanitla)")
    if kendin:
        print("  KENDIN  bu turleri sorma; kendin karar ver, ⚙ bildir: " + "; ".join(kendin))
    baslik = lambda k: _kisa((maddeler.get(k) or {}).get("title") if cevap[k].get("_mesaj") else (cevap[k].get("q") or (maddeler.get(k) or tum.get(k) or {}).get("title")), 70)
    for k in sorted(islenmemis, key=lambda x: str(cevap[x].get("doneAt", ""))):
        etiket = "BEKLIYOR" if (onceki.get(k) or {}).get("ozet") == oz[k] else "YENI   "
        print("  %s %s %s -> %s%s" % (etiket, k, baslik(k), _cevap_metni(cevap[k], maddeler.get(k)), ""))
        km = maddeler.get(k) or {}
        if km.get("type") == "task" and km.get("kontrol") and cevap[k].get("done"):   # 72 (D194): bitti diyen gorevi ajan dogrular
            print("  KONTROL %s %s -> tutuyorsa '- %s ...'; tutmuyorsa kapatma, '= %s neden' yaz (sayfada gorev yeniden acilir)" % (k, _kisa(km["kontrol"], 160), k, k))
    if oto:
        print("  OKUNDU  %s (notsuz rapor ve bilgi; kendiliginden kapandi)" % ", ".join(oto))
    for k in sorulu:
        print("  SORU    %s %s -> %s" % (k, baslik(k), _cevap_metni(cevap[k])))
    for k in taslak:
        print("  TASLAK  %s %s -> %s  (tamamlanmadi; notu oku, istek ya da soruysa yanitla; secimi Tamamla gelmeden uygulama)" % (k, baslik(k), _cevap_metni(cevap[k], maddeler.get(k))))
    for k in senden:
        d = sizden[k]
        print("  SENDEN  %s %s%s%s" % (k, d.get("title"), (" | " + d["body"]) if d.get("body") else "",
                                      (" -> fikir (%s): sahne-ekle ile paylasima cevir, sonra - %s" % (d["fikir"], k)) if d.get("fikir") else ""))
    sahne_bekleyen = _senaryo_oku(veri, veri_yolu, sahne_d, sira_d, kk_once, kuru)
    for k in degisti:
        print("  DEGISTI %s %s -> %s  (islendikten sonra degisti; yeniden isle)" % (k, baslik(k), _cevap_metni(cevap[k], tum.get(k))))
    for k in yabanci:
        print("  UYARI   %s: bu cevabin maddesi kaynakta yok. Kaynak JSON canli defterden eski olabilir (baska oturum yayinlamis); "
              "canli sayfayi Artifact read ile al, kaynaga isle, sonra uret." % k)
    eksik = []
    if haber:
        for iid, h in sorted(haber["ozet"].items()):
            c = cevap.get(iid)
            if islendi0.get(iid) == h or (iid in oto and oz.get(iid) == h):
                continue
            if c is None or c.get("_kirpik") or (not c.get("_mesaj") and oz.get(iid) != h and c.get("ozet") != h):
                eksik.append(iid)
    kapatilacak = islenmemis + senden + sahne_bekleyen + degisti
    if kapatilacak or sorulu:
        print("  -> isle, sonra kapat ya da tek tur: python3 %s tur %s <<'T'  satirlar: %s" % (
            BETIK, veri_yolu, " · ".join(["- %s ne yaptin" % k for k in kapatilacak] + ["= %s yanit" % k for k in sorulu])))
    if eksik:
        print("  EKSIK   %s: mesajdaki cevap cekilen belgede yok ya da kirpik. Tam liste al: ArtifactData list cevap ve defter (out_dir %s), sonra oku --cevap %s (mesajsiz)"
              % (", ".join(eksik), ham, ham))
    # kararlar kaynakta birikir; ajanin yazdigi "y" (ne yapildi) korunur
    kararlar = [{"id": k, "t": _kisa(v.get("q") if not v.get("_mesaj") else (tum.get(k) or {}).get("title"), 100) or k, "l": _l(v), "at": v.get("doneAt", "") or _simdi()}
                for k, v in cevap.items() if k in tum and not v.get("acik")]
    eski = {k["id"]: k for k in veri.get("kararlar") or [] if isinstance(k, dict) and k.get("id")}
    for k in kararlar:
        o = eski.get(k["id"]) or {}
        eski[k["id"]] = dict(o, **{a: b for a, b in k.items() if not (a == "at" and o.get("at"))})
    veri["kararlar"] = sorted(eski.values(), key=lambda x: x.get("at", ""), reverse=True)   # kaynakta sinirsiz
    if not veri["kararlar"]:
        veri.pop("kararlar")
    eski_belge = [k for k in islenmemis + sorulu if "islenmedi" not in cevap[k] and not cevap[k].get("_mesaj")]
    if cevap_k or eski_k:
        print("sonraki okuma: " + ("list (islenmedi alani olmayan eski belge bekliyor: %s)" % ", ".join(eski_belge) if eski_belge
                                   else 'cevap ve defter query where [["islenmedi","==",true]] (out_dir %s)' % ham))
    if not kuru:
        yaz(veri_yolu, veri)
        bek = {k: {"yanit_gerek": _yanit_gerek(cevap[k]), "ozet": oz[k]} for k in islenmemis}
        bek.update({k: {"yanit_gerek": True} for k in senden})
        io.open(cik / "bekleyen.json", "w", encoding="utf-8").write(json.dumps(bek, ensure_ascii=False))
        sn_c = {k: {"q": "Sahne " + k[3:], "doneAt": d.get("updatedAt", ""), "note": d.get("not", ""), "_bozet": belge_ozeti(d)} for k, d in sahne_d.items()}
        onb = dict(_onbellek(veri_yolu, did, "cevaplar.json"), **sn_c)
        onb.update({k: dict(d, _bozet=belge_ozeti(d)) for k, d in sizden.items()})
        onb.update({k: dict(c, _ozet=oz[k]) for k, c in cevap.items()})
        io.open(cik / "cevaplar.json", "w", encoding="utf-8").write(json.dumps(onb, ensure_ascii=False))
        aj = {"son": _simdi(), "durum": _kisa(durum or "cevaplari okudu", 60)}
        io.open(cik / "ajan.json", "w", encoding="utf-8").write(json.dumps(aj, ensure_ascii=False))
    if eksik:
        sys.exit(3)
    is_sayisi = len(islenmemis) + len(oto) + len(sorulu) + len(taslak) + len(senden) + len(sahne_bekleyen) + len(degisti)
    if (haber or tetik) and is_sayisi == 0:
        if haber and haber["ozet"] and all(islendi0.get(i) == h for i, h in haber["ozet"].items()):
            print("hepsi islendi: mesajdaki %d cevap daha once islendi; yapacak is yok" % len(haber["ozet"]))
            return
        print("SIFIR: haber geldi ama islenecek cevap yok; tam liste al: ArtifactData list cevap ve defter (out_dir %s), sonra oku --cevap %s (mesajsiz)" % (ham, ham))
        sys.exit(3)


TUR_HARF = {"✎": "design", "d": "design", "⚙": "tech", "t": "tech", "ⓘ": "info", "i": "info", "▤": "report", "r": "report",
            "☐": "task", "g": "task", "▦": "form", "f": "form"}
TUR_SEMBOL = {"design": "✎", "tech": "⚙", "info": "ⓘ", "report": "▤", "task": "☐", "form": "▦"}
KALIPLAR = ("evethayir", "metin", "ad", "renk")
CANLI_SINIR = 150 * 1024
ACIK_KARAR_SINIR = 20


def _sik_coz(parca, i):
    """'Belgesel* :: kisa ve gercek' -> ({v, t, d}, onerilen mi)."""
    t, _, d = parca.partition(" :: ")
    t, d = t.strip(), d.strip()
    yildiz = t.endswith("*") or d.endswith("*")
    t, d = t.rstrip("*").rstrip(), d.rstrip("*").rstrip()
    o = {"v": chr(97 + i), "t": t}
    if d:
        o["d"] = d
    return o, yildiz


def _kalip_uygula(m, kalip, hata):
    """Hazir soru kaliplari; "Yapma" sikki (yapma: true) her kalipta korunur ve sik sinirina sayilmaz."""
    sec = m.setdefault("options", [])
    if kalip == "evethayir":
        if not sec:
            sec += [{"v": "a", "t": "Evet"}, {"v": "b", "t": "Hayır", "d": "Yapma; olduğu gibi kalsın.", "yapma": True}]
            m.setdefault("recv", "a")
        elif not any(o.get("yapma") for o in sec):
            sec[-1]["yapma"] = True
    elif kalip == "metin":
        mt = re.search(r'["“]([^"”]*)["”]\s*(?:->|→)\s*["“]([^"”]*)["”]', m["title"])
        if not mt:
            hata.append('%s: @metin basligi "şimdiki" -> "önerilen" icermeli' % m["id"])
            return
        simdi, oner = mt.group(1).strip(), mt.group(2).strip()
        m["title"] = (m["title"][:mt.start()] + m["title"][mt.end():]).strip().rstrip(":").strip()
        govde = "| Şimdiki | Önerilen |\n| --- | --- |\n| %s | %s |" % (simdi.replace("|", "/"), oner.replace("|", "/"))
        m["body"] = govde + ("\n\n" + m["body"] if m.get("body") else "")
        m["options"] = [{"v": "a", "t": "Böyle kalsın", "d": "Metin değişmez.", "yapma": True},
                        {"v": "b", "t": "Önerilen", "d": "> " + oner},
                        {"v": "c", "t": "Kendi metnim", "d": "Metni nota yaz; aynen uygulanır."}]
        m["recv"] = "b"
        m["rec"] = oner
    elif kalip == "ad":
        if not 1 <= len(sec) <= 3:
            hata.append("%s: @ad en cok uc aday ister (| Aday1* | Aday2 | Aday3)" % m["id"])
            return
        sec.append({"v": chr(97 + len(sec)), "t": "Hiçbiri; başka öner", "d": "Yeni adaylar gelir.", "yapma": True})
    elif kalip == "renk":
        for o in sec:
            kod = re.findall(r"#[0-9A-Fa-f]{3,8}\b", o["t"])
            if kod and not o.get("d"):
                o["d"] = "Renk kodu " + ", ".join(kod)
        sec.append({"v": chr(97 + len(sec)), "t": "Şimdiki renk kalsın", "d": "Değişiklik yok.", "yapma": True})
    else:
        hata.append("%s: kalip @%s yok (%s)" % (m["id"], kalip, ", ".join("@" + k for k in KALIPLAR)))


TUR_DEFTER_ALAN = ("url", "title", "subtitle", "kararGunlugu")
KONU_IKONLARI = ("genel", "donanim", "kod", "yayin", "test", "tasarim", "belge", "para", "arastirma", "takvim", "film", "hukuk")


def tur_coz(metin):
    """tur satirlarini islem listesine cevirir: [("+", madde) | ("-", id, not) | ("=", id, yanit) | ("~", id, alan, deger)], hatalar."""
    islem, hata, m, konu = [], [], None, None
    def bitir():
        if m is not None and m.get("_tablo_bekle"):
            hata.append("%s: olcut satiri var, karsilastirma satiri yok" % m["id"])
    for no, ham in enumerate(str(metin).splitlines(), 1):
        if not ham.strip() or ham.lstrip().startswith("#"):
            continue
        if "—" in ham:
            hata.append("satir %d: uzun tire (—) yasak" % no)
            continue
        if ham.startswith("  ") and ham.strip():
            if m is None:
                hata.append("satir %d: devam satiri bir '+' satirinin altinda olmali" % no)
                continue
            t = ham.strip()
            if t.startswith("? "):
                m["why"] = (m.get("why", "") + " " + t[2:].strip()).strip()
            elif t.startswith("=> "):
                m["deliver"] = t[3:].strip()
            elif t.startswith("- "):
                yap, _, gor = t[2:].partition(" => ")
                adim = {"do": yap.strip()}
                if gor.strip():
                    adim["see"] = gor.strip()
                m.setdefault("steps", []).append(adim)
            elif t == ">" or t.startswith("> "):
                m["body"] = (m["body"] + "\n" if m.get("body") is not None else "") + t[2:]
            elif re.match(r"^kontrol\s*:", t, re.I):   # 72 (D194): gorev bitti denince ajanin bakacagi sey
                m["kontrol"] = t.split(":", 1)[1].strip()
            elif re.match(r"^(önce|once)\s*:", t, re.I):   # okuma sirasi: bu madde su maddelerden sonra okunur (D152)
                m["once"] = [x.strip() for x in re.split(r"[,\s]+", t.split(":", 1)[1]) if x.strip()]
            elif re.match(r"^(ölçüt|olcut)\s*:", t, re.I):
                m["tablo"] = {"olcutler": [x.strip() for x in t.split(":", 1)[1].split(",") if x.strip()], "satirlar": {}}
                m["_tablo_bekle"] = True
            elif "|" in t and m["type"] == "form":
                aid, _, geri = t.partition(" ")
                parca = [x.strip() for x in geri.split("|")]
                alan = {"id": aid, "soru": parca[0], "options": []}
                for i, x in enumerate(p for p in parca[1:] if p):
                    o, yildiz = _sik_coz(x, i)
                    alan["options"].append(o)
                    if yildiz:
                        alan["recv"] = o["v"]
                m.setdefault("alanlar", []).append(alan)
            elif "|" in t and m.get("tablo"):
                parca = [x.strip() for x in t.split("|")]
                o, yildiz = _sik_coz(parca[0], len(m.setdefault("options", [])))
                var = next((x for x in m["options"] if x["t"].lower() == o["t"].lower()), None)
                if var is None:
                    m["options"].append(o)
                    var = o
                if yildiz:
                    m["recv"] = var["v"]
                m["tablo"]["satirlar"][var["v"]] = parca[1:]
                m.pop("_tablo_bekle", None)
            else:
                hata.append("satir %d: devam satiri taninmadi: %s" % (no, _kisa(t, 60)))
            continue
        bitir()
        m = None
        g = re.match(r"^@\s+(\S+)(?:\s+(.*?))?\s*$", ham)   # konu grubu (D149): '@ kod Kod ve yayin [kod]'; '@ -' gruplamayi bitirir
        if g:
            if g.group(1) == "-":
                konu = None
                continue
            ad, ikon = (g.group(2) or "").strip(), None
            im = re.search(r"\[([a-z]+)\]$", ad)
            if im:
                ikon, ad = im.group(1), ad[:im.start()].strip()
            if ikon and ikon not in KONU_IKONLARI:
                hata.append("satir %d: ikon %r yok (%s)" % (no, ikon, " ".join(KONU_IKONLARI)))
                continue
            konu = g.group(1)
            islem.append(("@", {"id": konu, "ad": ad, "ikon": ikon}))
            continue
        r = re.match(r"^\+\s+(\S+)\s+(\S+)\s+(.+)$", ham)
        if r:
            iid, tk, geri = r.groups()
            tk = tk.replace("\ufe0f", "")   # ⚙️ gibi emoji bicimi
            tm = re.match(r"^(.)(!{0,2})$", tk)
            if not tm or tm.group(1) not in TUR_HARF:
                hata.append("satir %d: tur %r tanimsiz (✎ ⚙ ⓘ ▤ ☐ ▦ ya da d t i r g f)" % (no, tk))
                continue
            tip = TUR_HARF[tm.group(1)]
            onc = {"": 3, "!": 1, "!!": 2}[tm.group(2)]
            kosul, kalip = None, None
            while True:
                bas, _, kalan = geri.partition(" ")
                if bas in ("!", "!!"):
                    onc = {"!": 1, "!!": 2}[bas]
                elif re.match(r"^\?[A-Za-z0-9_.-]+=[\w,]+$", bas):
                    km, ks = bas[1:].split("=", 1)
                    ks = [x for x in ks.split(",") if x]
                    kosul = {"madde": km, "sik": ks[0] if len(ks) == 1 else ks}
                elif re.match(r"^@\w+$", bas):
                    kalip = bas[1:]
                else:
                    break
                geri = kalan
            parca = [x.strip() for x in geri.split(" | ")]
            baslik = parca[0]
            if not baslik:
                hata.append("satir %d: baslik bos" % no)
                continue
            m = {"id": iid, "priority": onc, "type": tip,
                 "title": baslik if baslik.startswith(TUR_SEMBOL[tip]) else TUR_SEMBOL[tip] + " " + baslik}
            if konu:
                m["konu"] = konu
            sec = []
            for i, x in enumerate(p for p in parca[1:] if p):
                o, yildiz = _sik_coz(x, i)
                sec.append(o)
                if yildiz:
                    m["recv"] = o["v"]
            if sec or tip == "design":
                m["options"] = sec
            if kosul:
                m["kosul"] = kosul
            if kalip:
                m["_kalip"] = kalip
            islem.append(("+", m))
            continue
        r = re.match(r"^([-=~])\s+(\S+)\s*(.*)$", ham)
        if r:
            op, iid, geri = r.groups()
            if op == "~" and "=" in iid and iid.split("=", 1)[0] in TUR_DEFTER_ALAN:   # '~ url=...': defterin kendi alani
                alan, _, deger = (iid + (" " + geri if geri else "")).partition("=")
                islem.append(("~", None, alan, deger.strip()))
                continue
            if op == "~":
                alan, esit, deger = geri.partition("=")
                if not esit or not alan.strip():
                    hata.append("satir %d: '~ ID alan=deger' bicimi (defterin kendisi: '~ url=...', '~ title=...')" % no)
                    continue
                islem.append(("~", iid, alan.strip(), deger.strip()))
            else:
                islem.append((op, iid, geri.strip() or ("tamam" if op == "-" else "")))
                if op == "=" and not geri.strip():
                    hata.append("satir %d: '= ID yanit' yanitsiz" % no)
            continue
        hata.append("satir %d: taninmadi: %s" % (no, _kisa(ham, 60)))
    bitir()
    for it in islem:
        if it[0] == "+":
            it[1].pop("_tablo_bekle", None)
    return islem, hata


def _madde_dosyalari(it):
    d = set()
    for alan in ("gorseller", "ekler", "karsilastir"):
        for g in it.get(alan) or []:
            u = str((g or {}).get("url", "")) if isinstance(g, dict) else ""
            if not u or re.match(r"^[a-z]+:", u, re.I) or VARLIK.match(u):
                continue
            if g.get("tur") == "paket":
                d |= {u.rstrip("/") + "/" + f for f in g.get("dosyalar") or []}
            else:
                d.add(u)
    return d


GUNLUK_ESIK = 40   # bu kadar yeni karara dek gunluk dosyasi degismez; aradakiler canli belgeyle gider


def _karar_gunlugu(veri):
    """76: sayfanin Bitti sekmesindeki karar gunlugu (kisa anahtarlar). Yalniz ayarlar.kararGunlugu true ise dolu:
    paylasilan defterde eski cevaplar kendiliginden gorunmesin (kullanici karari D233)."""
    if (veri.get("ayarlar") or {}).get("kararGunlugu") is not True:
        return []

    def tire(s):
        return re.sub(r"\s*\u2014\s*", "; ", str(s or "")).strip()
    l = []
    for k in veri.get("kararlar") or []:
        if not isinstance(k, dict) or not k.get("id") or str(k["id"]).startswith("SN-"):
            continue
        g = {"id": str(k["id"]), "t": tire(k.get("t")), "at": str(k.get("at") or "")}
        for a in ("l", "y", "k", "tip"):
            if k.get(a):
                g[a] = tire(k[a])
        if k.get("gereksiz"):
            g["g"] = 1
        l.append(g)
    return l


def _gunluk_plani(veri, veri_yolu, cikti_yolu):
    """Karar gunlugu dosyasinin adi ve icerigi; hicbir sey yazmaz (uretim durursa eski gunluk bozulmaz).
    Ayri dosya: sayfanin icinde dursa yeni oturumda ajana geri verilirdi (token). Az karar eklendiyse eski dosya kalir."""
    l = _karar_gunlugu(veri)
    if not l:
        return None
    idler = {g["id"]: _json_ozet(g) for g in l}
    klasor = pathlib.Path(cikti_yolu).resolve().parent / "ekler" / str(veri["id"])
    once = _onbellek(veri_yolu, veri["id"], "gunluk.json")
    eski = once.get("idler") or {}
    ad = once.get("dosya")
    fark = [i for i, o in idler.items() if eski.get(i) != o]
    yeni = not ad or not (klasor / ad).is_file() or len(fark) > GUNLUK_ESIK or any(i not in idler for i in eski)
    if yeni:
        ad = "kararlar-%s.json" % _json_ozet(l)[:8]
    yol = klasor / ad
    try:
        rel = str(yol.relative_to(pathlib.Path.cwd().resolve()))
    except ValueError:
        rel = str(yol)
    return {"ad": "ekler/%s/%s" % (veri["id"], ad), "yerel": rel, "yol": yol, "sayi": len(l), "yeni": yeni, "ilk": not once,
            "metin": json.dumps(l, ensure_ascii=False, separators=(",", ":")), "onbellek": {"dosya": ad, "idler": idler}}


def _gunluk_yaz(plan, veri_yolu, did, yayin):
    """Denetimler gectikten sonra. Onbellek (canli belgenin olcusu) yalniz yayinda ilerler."""
    if not plan["yeni"]:
        return
    plan["yol"].parent.mkdir(parents=True, exist_ok=True)
    io.open(plan["yol"], "w", encoding="utf-8").write(plan["metin"])
    if yayin or plan["ilk"]:
        cik = _merkez_klasoru(veri_yolu, did)
        cik.mkdir(parents=True, exist_ok=True)
        io.open(cik / "gunluk.json", "w", encoding="utf-8").write(json.dumps(plan["onbellek"], ensure_ascii=False))
        for eski in plan["yol"].parent.glob("kararlar-*.json"):
            if eski.name != plan["yol"].name:
                eski.unlink()


def _gunluk_canli(veri, veri_yolu):
    """Gunluk dosyasindan sonra kapanan ya da degisen kararlar (canli belgeyle gider)."""
    once = _onbellek(veri_yolu, veri.get("id"), "gunluk.json").get("idler")
    if not once:
        return []
    return [g for g in _karar_gunlugu(veri) if once.get(g["id"]) != _json_ozet(g)][:GUNLUK_ESIK * 2]


def _taban(items):
    return {"taban": _json_ozet(items), "maddeler": {str(m.get("id")): _json_ozet(m) for m in items},
            "dosyalar": sorted(set().union(*[_madde_dosyalari(m) for m in items]) if items else [])}


def _bekleyenler(veri, cevaplar):
    mm = _maddeler(veri)
    isl = veri.get("islendi") or {}
    return sorted(k for k, c in cevaplar.items() if k in mm and isinstance(c, dict) and not c.get("acik") and isl.get(k) != _ozet(c))


def canli_hazirla(veri, veri_yolu, durum=None, taban=None):
    """ajan/canli belgesi (0.4): tabana gore yeni ya da degisen maddeler, silinenler, islendi haritasi, rozet.
    Dondurur: (yol, uyari listesi) ya da (None, [neden])."""
    did = veri.get("id")
    cik = _merkez_klasoru(veri_yolu, did)
    cik.mkdir(parents=True, exist_ok=True)
    if taban is None:
        taban = _onbellek(veri_yolu, did, "taban.json")
    if not taban.get("taban"):
        return None, ["taban yok (bu defter 70 ile yayinlanmadi): tam yayin gerekli: uret --yayin, sonra Artifact publish"]
    items = veri.get("items") or []
    bm = taban.get("maddeler") or {}
    degisen = [m for m in items if bm.get(str(m.get("id"))) != _json_ozet(m)]
    sil = [i for i in bm if i not in {str(m.get("id")) for m in items}]
    onceki = _onbellek(veri_yolu, did, "canli.json")
    aj = _onbellek(veri_yolu, did, "ajan.json")
    cev = _onbellek(veri_yolu, did, "cevaplar.json")
    belge = {"taban": taban["taban"], "surum": int(onceki.get("surum") or 0) + 1, "at": _simdi(), "items": degisen, "sil": sil,
             "islendi": veri.get("islendi") or {}, "konular": veri.get("konular") or [],
             "rozet": {"durum": _kisa(durum or aj.get("durum") or "cevaplari isledi", 60), "bekleyen": _bekleyenler(veri, cev), "at": _simdi()}}
    gk = _gunluk_canli(veri, veri_yolu)
    if gk:
        belge["kararlar"] = gk
    s = veri.get("senaryo")
    if isinstance(s, dict) and (s.get("bolumler") or s.get("tur") == "plan"):   # 74 (D217): her senaryo kipinde sahne, sira ve yanitlar tam yayin beklemeden gider
        sd = _senaryo_sd(s)
        sd["surumler"] = [str(g.get("surum")) for g in s.get("gunluk") or [] if g.get("surum")]
        belge["senaryo"] = sd
    yol = cik / "canli.json"
    metin = json.dumps(belge, ensure_ascii=False, separators=(",", ":"))
    io.open(yol, "w", encoding="utf-8").write(metin)
    uyari = []
    if len(metin.encode("utf-8")) > CANLI_SINIR:
        uyari.append("canli birikim %d KB > 150 KB: tam yayin gerekli (uret --yayin)" % (len(metin.encode("utf-8")) // 1024))
    yeni_dosya = set().union(*[_madde_dosyalari(m) for m in degisen]) - set(taban.get("dosyalar") or []) if degisen else set()
    if yeni_dosya:
        uyari.append("yeni dosya (%s) canli belgeyle gitmez: tam yayin gerekli (uret --yayin)" % ", ".join(sorted(yeni_dosya)[:3]))
    return yol, uyari


def _acik_karar(veri):
    return sum(len(m.get("alanlar") or []) if m.get("type") == "form" else 1 for m in veri.get("items") or [] if m.get("type") in ("design", "form"))


def _canli_yazma(veri, yol):
    return "ArtifactData set url %s collection ajan doc_id canli file_path %s" % (veri.get("url") or "<defter url>", yol)


def tur(veri_yolu, metin, durum=None, mesaj=None):
    veri = oku(veri_yolu)
    islem, hata = tur_coz(metin)
    if hata:
        sys.exit("tur: hicbir sey yazilmadi\n  " + "\n  ".join(hata))
    once_hata = set(yapisal(veri)[0])
    did = veri.get("id")
    cevaplar = _onbellek(veri_yolu, did, "cevaplar.json")
    haber = None
    if mesaj:   # 70: haber mesaji cevaplari tasir; ayri oku cagrisi gerekmez, mesaj burada dogrulanir
        haber = haber_coz(mesaj)
        if haber is None:
            print("tur: mesaj eski bicimde (ozetsiz): hicbir sey yazilmadi. Tam okuma: cevap ve defter list, sonra oku --cevap")
            sys.exit(3)
        eksik = [i for i, c in haber["cevap"].items() if c.get("_kirpik")] + (["+%d" % haber["kalan"]] if haber.get("kalan") else [])
        eksik += [i for i in haber["ozet"] if i not in haber["cevap"]]
        if eksik:
            print("EKSIK %s: mesajda kirpik ya da eksik cevap; hicbir sey yazilmadi. Tam okuma: cevap ve defter list, sonra oku --cevap" % ", ".join(eksik))
            sys.exit(3)
        cevaplar = dict(cevaplar, **{i: c for i, c in haber["cevap"].items()})
        if haber.get("ek"):
            print("EK NOT  " + _kisa(haber["ek"], 600))
    kk = {str(k.get("id")) for k in veri.get("kararlar") or [] if isinstance(k, dict)}
    eklenen, kapat_ciftleri, yanit, degis = [], [], [], []
    simdi = _simdi()
    ipucu = []
    for op in islem:
        if op[0] == "+":
            m = op[1]
            kalip = m.pop("_kalip", None)
            if kalip:
                _kalip_uygula(m, kalip, hata)
            if m["type"] == "design" and m.get("recv") and not m.get("rec"):
                o = next((x for x in m.get("options") or [] if x["v"] == m["recv"]), None)
                if o:
                    m["rec"] = o["t"]
            if m["id"] in kk and m["id"] not in {str(x.get("id")) for x in veri["items"]}:
                hata.append("%s: bu id daha once kullanildi (karar kaydinda); yeni id ver" % m["id"])
                continue
            eski = next((x for x in veri["items"] if str(x.get("id")) == m["id"]), None)
            m["acildi"] = (eski or {}).get("acildi") or simdi
            if eski is not None:   # var olan madde: tamamlanmissa sayfa onu Acik'a geri alir
                m["duzenlendi"] = simdi
                fark = sorted(k for k in set(m) | set(eski) if k not in ("acildi", "duzenlendi", "taban") and m.get(k) != eski.get(k))
                if 0 < len(fark) <= 2:
                    ipucu.append("%s: yalniz %s degisti; '~ %s alan=deger' yeter, maddeyi yeniden yazma" % (m["id"], ", ".join(fark), m["id"]))
            else:   # kisa madde kipi
                if isinstance(m.get("why"), str) and cumle_say(m["why"]) > 1:
                    ipucu.append("%s: why tek cumle olsun" % m["id"])
                if any(len(str(o.get("d") or "")) > 80 for o in m.get("options") or []):
                    ipucu.append("%s: sik aciklamasi 80 karakteri gecmesin; gerekmiyorsa yazma" % m["id"])
            veri["items"] = [x for x in veri["items"] if str(x.get("id")) != m["id"]] + [m]
            eklenen.append(m["id"])
        elif op[0] == "@":
            kl = veri.setdefault("konular", [])
            k = next((x for x in kl if x.get("id") == op[1]["id"]), None)
            if k is None:
                k = {"id": op[1]["id"], "ad": op[1]["ad"].lstrip("=").strip() or op[1]["id"]}
                kl.append(k)
            elif op[1]["ad"].startswith("="):   # ad degistirmek bilincli olur: '@ kod =Yeni ad'
                k["ad"] = op[1]["ad"][1:].strip() or k["ad"]
            elif op[1]["ad"] and op[1]["ad"] != k.get("ad"):
                hata.append("@ %s: bu kod zaten '%s' grubunun; yeni grup icin baska kod sec (adini degistirmek icin '@ %s =%s')" % (op[1]["id"], k.get("ad"), op[1]["id"], op[1]["ad"]))
            if op[1]["ikon"]:
                k["ikon"] = op[1]["ikon"]
        elif op[0] == "-":
            kapat_ciftleri.append((op[1], op[2]))
        elif op[0] == "=":
            mm = _maddeler(veri)
            hedef = mm.get(op[1])
            if hedef is None:
                hata.append("%s: yanitlanacak madde yok" % op[1])
                continue
            if hedef.get("_form"):
                hedef = next(x for x in veri["items"] if str(x.get("id")) == hedef["_form"])
            c = cevaplar.get(op[1]) or {}
            sq = [q.get("q") if isinstance(q, dict) else q for q in c.get("sorular") or []]
            hedef.setdefault("yanitlar", []).append({"q": _kisa(sq[-1] if sq else (c.get("note") or "soru"), 300), "a": op[2]})
            hedef["duzenlendi"] = simdi
            if c:
                veri.setdefault("islendi", {})[op[1]] = _ozet(c)
            yanit.append(op[1])
        else:
            _, iid, alan, deger = op
            if iid is None:
                if alan == "kararGunlugu":   # '~ kararGunlugu=true': eski kararlar Bitti sekmesinde gorunur
                    ay = dict(veri.get("ayarlar") or {})
                    ay.pop(alan, None)
                    if deger.lower() in ("true", "evet", "1"):
                        ay[alan] = True
                    veri["ayarlar"] = ay
                    if not ay:
                        veri.pop("ayarlar")
                    ipucu.append("karar gunlugu %s: tam yayin gerekli (uret --yayin)" % ("acildi" if ay.get(alan) else "kapandi"))
                    degis.append("defter." + alan)
                    continue
                veri[alan] = deger
                continue
            m = next((x for x in veri["items"] if str(x.get("id")) == iid), None)
            if m is None:
                hata.append("%s: degistirilecek madde yok" % iid)
                continue
            if deger == "-":
                m.pop(alan, None)
            else:
                try:
                    m[alan] = json.loads(deger) if re.match(r'^(\[|\{|"|-?\d|true$|false$|null$)', deger) else deger
                except ValueError:
                    m[alan] = deger
            m["duzenlendi"] = simdi   # tamamlanmis madde sayfada Acik'a geri doner
            degis.append(iid)
    kapanan, kendi = _kapat_uygula(veri, kapat_ciftleri, cevaplar) if kapat_ciftleri else ([], [])
    oto = _rapor_okundu(veri, cevaplar)
    if oto:
        k2, _ = _kapat_uygula(veri, [(k, "okundu") for k in oto], cevaplar)
        kapanan += k2
    yeni_hata = [h for h in yapisal(veri)[0] if h not in once_hata]
    if hata or yeni_hata:
        sys.exit("tur: hicbir sey yazilmadi\n  " + "\n  ".join(hata + yeni_hata))
    yaz(veri_yolu, veri)
    if haber:   # mesajdaki cevaplar onbellege: sonraki kapat ve yanitla ayni cevabi gorur
        onb = _onbellek(veri_yolu, did, "cevaplar.json")
        onb.update(haber["cevap"])
        cik = _merkez_klasoru(veri_yolu, did)
        cik.mkdir(parents=True, exist_ok=True)
        io.open(cik / "cevaplar.json", "w", encoding="utf-8").write(json.dumps(onb, ensure_ascii=False))
    yol, uyari = canli_hazirla(veri, veri_yolu, durum)
    if haber:
        isl = veri.get("islendi") or {}
        kalan = [i for i, h in haber["ozet"].items() if isl.get(i) != h]
        if kalan:
            uyari.append("mesajda islenmeden kalan: %s (sonraki turda yine gelir; isle ya da - ile kapat)" % ", ".join(kalan))
    ak = _acik_karar(veri)
    if ak > ACIK_KARAR_SINIR:
        uyari.append("acik karar %d > %d: dolgu soru sorma, cevabi belli olani kendin ver (⚙)" % (ak, ACIK_KARAR_SINIR))
    ozet = "tur: %d eklendi, %d kapandi%s, %d yanitlandi, %d degisti" % (
        len(eklenen), len(kapanan), (" (%d kendiliginden)" % (len(kendi) + len(oto))) if kendi or oto else "", len(yanit), len(degis))
    print(ozet + ("; yaz: " + _canli_yazma(veri, yol) if yol else ""))
    kid = {k.get("id") for k in veri.get("konular") or []}
    acik_id = {str(x.get("id")) for x in veri["items"]}
    for it in veri["items"]:
        if it.get("konu") and it["konu"] not in kid:
            ipucu.append("%s: konu %r tanimsiz ('@ %s Ad [ikon]' satiri yaz)" % (it.get("id"), it["konu"], it["konu"]))
        yok = [x for x in it.get("once") or [] if x not in acik_id and x not in kk]
        if yok:
            ipucu.append("%s: once %s yok" % (it.get("id"), ", ".join(yok)))
    uyari = uyari + ipucu
    if uyari:
        print("uyari: " + "; ".join(uyari))


GOC_KOD = ("defter-yap.py", "karar-defteri.js", "karar-defteri.css", "karar-defteri.html", "AYRINTI.md", "KULLANIM.md")
ESKI_IZ = ("guncelle.py", "Defter Merkezi", "--merkez", "oturum-sonu", "karar-defteri (özel)", "git clone")


def _govde_degistir(hedef, kaynak):
    """SKILL.md: projedeki adi ve aciklamayi (on bilgi) korur, govdeyi yeni surumle degistirir."""
    eski = io.open(hedef, encoding="utf-8").read()
    yeni = io.open(kaynak, encoding="utf-8").read()
    on = re.match(r"---\n.*?\n---\n", eski, re.S)
    govde = re.sub(r"^---\n.*?\n---\n", "", yeni, count=1, flags=re.S)
    io.open(hedef, "w", encoding="utf-8").write((on.group(0) if on else "") + govde)


def goc(kok=".", uygula=False):
    """71: eski defter izlerini bulur (Merkez, kendini guncelleme, eski kopya, eski sablonla yayinlanmis defter).
    --uygula yerel izleri temizler; defter yukseltmesi ajanin isidir (Artifact gerekir)."""
    kok = pathlib.Path(kok).resolve()
    benim = BETIK.parent
    simdi = _sablon_no(SABLON)
    is_ = []
    beceri = kok / ".claude" / "skills"
    for d in sorted(beceri.glob("*")) if beceri.is_dir() else []:
        if not d.is_dir():
            continue
        for iz in ("guncelle.py", "merkez"):   # kendi klasorunde de: eski kancanin biraktigi dosya kalmaz
            if (d / iz).exists():
                is_.append(("sil", d / iz))
        if d.resolve() == benim:
            continue
        if (d / "defter-yap.py").is_file() and _sablon_no(d / "karar-defteri.html") < simdi:
            is_.append(("kopya", d))
        sk = d / "SKILL.md"
        if sk.is_file() and not (d / "defter-yap.py").is_file():   # arastirma, senaryo kopyalari
            ad = re.search(r"(?m)^name: *(\S+)", sk.read_text(encoding="utf-8"))
            es = benim.parent / (ad.group(1).split("-")[-1] if ad else "")
            if ad and (es / "SKILL.md").is_file() and any(x in sk.read_text(encoding="utf-8") for x in ESKI_IZ):
                is_.append(("beceri", (sk, es / "SKILL.md")))
    for ad in ("settings.json", "settings.local.json"):
        f = kok / ".claude" / ad
        if f.is_file() and "guncelle.py" in f.read_text(encoding="utf-8"):
            is_.append(("kanca", f))
    ayar = kok / "docs" / "defterler" / "ayar.json"
    try:
        av = json.loads(ayar.read_text(encoding="utf-8")) if ayar.is_file() else {}
    except ValueError:
        av = {}
    if "merkez" in av:
        is_.append(("ayar", ayar))
    eski = []
    vk = kok / "docs" / "defterler" / "veri"
    for f in sorted(vk.glob("*.json")) if vk.is_dir() else []:
        try:
            v = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            continue
        if not isinstance(v, dict) or "items" not in v or v.get("kapandi"):
            continue
        no = v.get("sablon") or _sablon_no(vk.parent / ("%s.html" % v.get("id")))
        if no < simdi:
            eski.append(("%s (%s)" % (v.get("id"), v.get("agent") or "ajan?"), no, bool(v.get("url"))))
    if not uygula:
        for t, x in is_:
            print("ESKI %s: %s" % (t, x[0] if t == "beceri" else x))
        for did, no, url in eski:
            print("YUKSELT %s: sablon %s -> %s%s" % (did, no or "?", simdi, "" if url else " (url yok: kullaniciya kapatmayi sor)"))
        if not is_ and not eski:
            print("goc: temiz (sablon %d)" % simdi)
        elif is_:
            print("yerel izler icin: goc --uygula")
        return
    for t, x in is_:
        if t == "sil":
            shutil.rmtree(x) if x.is_dir() else x.unlink()
        elif t == "kopya":
            for ad in GOC_KOD:
                if (benim / ad).is_file():
                    shutil.copyfile(benim / ad, x / ad)
            if (x / "SKILL.md").is_file():
                _govde_degistir(x / "SKILL.md", benim / "SKILL.md")
        elif t == "beceri":
            _govde_degistir(*x)
        elif t == "kanca":
            v = json.loads(x.read_text(encoding="utf-8"))
            for olay, l in list((v.get("hooks") or {}).items()):
                l2 = [g for g in l if "guncelle.py" not in json.dumps(g)]
                if l2:
                    v["hooks"][olay] = l2
                else:
                    del v["hooks"][olay]
            if v.get("hooks") == {}:
                del v["hooks"]
            x.write_text(json.dumps(v, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        elif t == "ayar":
            av.pop("merkez", None)
            yaz(x, av)
        print("temizlendi %s: %s" % (t, x[0] if t == "beceri" else x))
    for did, no, url in eski:
        print("YUKSELT %s: sablon %s -> %s%s" % (did, no or "?", simdi, "" if url else " (url yok: kullaniciya kapatmayi sor)"))


ISLER = ("tam-okuma", "yukselt", "tarama")


def isci(is_, veri_yolu=None):
    """Kucuk model (Agent, model: haiku) icin hazir istem: arac cagrilari ve ana ajana donecek en cok 15 satir."""
    if is_ not in ISLER:
        sys.exit("isci: is %s (%s)" % (is_ or "yok", ", ".join(ISLER)))
    b = "python3 %s" % BETIK
    kural = ("Kurallar: karar verme, madde yazma, kapatma, yanitlama, kullaniciya soru sorma. Yalniz asagidaki araclari sirayla cagir. "
             "Bir adim hata verirse dur ve hatayi aynen dondur. Ana ajana en cok 15 satir don; yorum ve oneri ekleme.")
    if is_ == "tarama":
        kok = pathlib.Path(veri_yolu or "docs/defterler/veri")
        kok = kok if kok.is_dir() else kok.parent
        satir = []
        for f in sorted(kok.glob("*.json")):
            try:
                v = json.loads(f.read_text(encoding="utf-8"))
            except ValueError:
                continue
            if not isinstance(v, dict) or not v.get("url") or v.get("kapandi") or "items" not in v:
                continue
            ham = ".merkez/ham/%s" % v.get("id")
            al = "list" if "islendi" not in v else 'query where [["islenmedi","==",true]]'   # 70 oncesi belgede islenmedi alani yok
            satir.append("- %s: ArtifactData %s, url %s, collection cevap ve collection defter, out_dir %s; sonra Bash: %s oku %s --cevap %s --kuru"
                         % (v.get("id"), al, v["url"], ham, b, f, ham))
        print("Gorev: butun defterlerde islenmemis cevap taramasi. " + kural)
        print("Her defter icin:\n" + ("\n".join(satir) or "- (url'si olan acik defter yok)"))
        print("Don: defter basina tek satir '<id>: N islenmemis (ID'ler), M soru, T taslak' ya da '<id>: temiz'. --kuru hicbir sey yazmaz; EKSIK ya da SIFIR gorursen '<id>: tam liste gerek' yaz.")
        return
    if not veri_yolu:
        sys.exit("isci %s: VERI.json gerekli" % is_)
    v = oku(veri_yolu)
    did, url = v.get("id"), v.get("url") or "<defter url>"
    aid = url.rstrip("/").split("/")[-1]
    ham = ".merkez/ham/%s" % did
    sayfa = pathlib.Path(veri_yolu).resolve().parent.parent / ("%s.html" % did)
    try:
        sayfa = sayfa.relative_to(pathlib.Path.cwd().resolve())
    except ValueError:
        pass
    if is_ == "tam-okuma":
        adim = ["ArtifactData list url %s collection cevap out_dir %s" % (url, ham), "ArtifactData list url %s collection defter out_dir %s" % (url, ham)]
        adim.append("Bash: %s oku %s --cevap %s" % (b, veri_yolu, ham))
        don = "oku ciktisinin YENI, BEKLIYOR, SORU, TASLAK, SENDEN, DEGISTI, SAHNE, UYARI, EKSIK satirlarini aynen (uzunsa satiri 300 karakterde kes, sigmazsa sona '+N satir' yaz) ve son satirdaki tur talimatini."
        gorev = "%s defterinin cevaplarini tam liste ile oku" % did
    else:   # yukselt
        adim = ["ArtifactData list url %s collection cevap out_dir %s; ayni list collection defter (cevap kaybolmasin)" % (url, ham)]
        adim += ["Bash: %s oku %s --cevap %s" % (b, veri_yolu, ham),
                 "Kaynak yoksa: Artifact read url %s ve ArtifactData get collection ajan doc_id canli out_dir %s, sonra Bash: %s ice-al <kaydedilen sayfa> %s <canli dosyasi>" % (url, ham, b, veri_yolu),
                 "Bash: %s %s %s --yayin" % (b, veri_yolu, sayfa),
                 "Ayni mesajda iki arac paralel: Artifact publish file_path %s url %s files = ciktidaki 'files' (yoksa files verme); ArtifactData set ciktidaki ajan/canli yazmasi. "
                 "Sablon 54'ten eski defterse publish'e bir kez capabilities tam: %s. "
                 "Publish 'canli surumu gormedin' (viewed) ya da 'okumadigin dosya' diye reddedilirse: oku UYARI vermediyse ret mesajindaki dosyalari read ile oku ve ayni publish'i bir kez yeniden gonder; UYARI verdiyse dur" % (sayfa, url, YETENEK)]
        don = "yayin sonucu (basarili ya da ret nedeni), oku ciktisindaki cevap satirlari aynen."
        gorev = "%s defterini surum 70'e yukselt" % did
    print("Gorev: %s. %s" % (gorev, kural))
    for i, x in enumerate(adim, 1):
        print("%d. %s" % (i, x))
    print("Don: " + don)


YETENEK = '{"db": {}, "assets": {}, "downloads": true, "comments": {}, "sample": {}, "user": {"scopes": ["profile"]}}'


def _sade(t):
    """Turkce harfleri ve buyuk harfi esitler: 'Görünüş' == 'gorunus'."""
    t = str(t).replace("I", "ı").replace("İ", "i").lower()
    return t.translate(str.maketrans("çğıöşüâî", "cgiosuai"))


def yardim(konu=None):
    """AYRINTI.md'den konusu eslesen '## ' bolumlerini basar; ajan butun dosyayi okumaz."""
    yol = pathlib.Path(__file__).resolve().parent / "AYRINTI.md"
    if not yol.exists():
        sys.exit("yardim: AYRINTI.md yok (" + str(yol) + ")")
    bolumler, ad, satir = [], None, []
    for s in yol.read_text(encoding="utf-8").splitlines():
        if s.startswith("## "):
            if ad:
                bolumler.append((ad, satir))
            ad, satir = s[3:].strip(), [s]
        elif ad:
            satir.append(s)
    if ad:
        bolumler.append((ad, satir))
    if not konu:
        print("bolumler: " + " · ".join(b for b, _ in bolumler))
        return
    k = _sade(konu)
    bulunan = [x for x in bolumler if k in _sade(x[0])] or [x for x in bolumler if k in _sade("\n".join(x[1]))]
    if not bulunan:
        print("yardim: '%s' yok. bolumler: %s" % (konu, " · ".join(b for b, _ in bolumler)))
        return
    for _, sat in bulunan[:2]:
        print("\n".join(sat).strip() + "\n")


if __name__ == "__main__":
    a = sys.argv[1:]
    def sec(ad):
        return a[a.index(ad) + 1] if ad in a and a.index(ad) + 1 < len(a) else None
    def stdin_ya_da(x):
        if x in (None, "-"):
            return sys.stdin.read()
        return io.open(x, encoding="utf-8").read()
    if a[:1] == ["ekle"] and len(a) == 3:
        ekle(a[1], a[2])
    elif a[:1] == ["sil"] and len(a) >= 3:
        sil(a[1], a[2:])
    elif a[:1] == ["sahne"] and len(a) >= 3 and a[2] == "--toplu":
        sahne_toplu(a[1], stdin_ya_da(a[3] if len(a) > 3 else "-"))
    elif a[:1] == ["sahne"] and len(a) == 5:
        sahne(a[1], a[2], a[3], a[4])
    elif a[:1] == ["sahne-ekle"] and len(a) >= 5:
        sahne_ekle(a[1], a[2], a[3], a[4], a[a.index("--sonra") + 1] if "--sonra" in a else None)
    elif a[:1] == ["surum"] and len(a) == 4:
        surum(a[1], a[2], a[3])
    elif a[:1] == ["sahne-sira"] and len(a) == 3:
        sahne_sira(a[1], a[2])
    elif a[:1] == ["uretim"] and len(a) == 7:
        uretim(a[1], a[2], a[3], a[4], a[5], a[6])
    elif a[:1] == ["ice-al"] and len(a) in (3, 4):
        ice_al(a[1], a[2], a[3] if len(a) == 4 else None)
    elif a[:1] == ["goster"] and len(a) >= 3:
        goster(a[1], a[2:])
    elif a[:1] == ["yanitla"] and len(a) == 5:
        yanitla(a[1], a[2], a[3], a[4])
    elif a[:1] == ["kapat"] and len(a) >= 4:
        kapat(a[1], a[2:])
    elif a[:1] == ["tur"] and len(a) >= 2:
        p = [x for i, x in enumerate(a[2:], 2) if not x.startswith("--") and a[i - 1] not in ("--durum", "--mesaj", "--mesaj-dosya")]
        ms = sec("--mesaj") or (io.open(sec("--mesaj-dosya"), encoding="utf-8").read() if sec("--mesaj-dosya") else None)
        tur(a[1], stdin_ya_da(p[0] if p else "-"), sec("--durum"), ms)
    elif a[:1] == ["paylasim"] and len(a) == 3:
        paylasim(a[1], a[2])
    elif a[:1] == ["goc"]:
        p = [x for x in a[1:] if not x.startswith("--")]
        goc(p[0] if p else ".", uygula="--uygula" in a)
    elif a[:1] == ["isci"]:
        isci(a[1] if len(a) > 1 else None, a[2] if len(a) > 2 else None)
    elif a[:1] == ["yardim"]:
        yardim(" ".join(a[1:]) or None)
    elif a[:1] == ["liste"] and len(a) == 2:
        liste(a[1])
    elif a[:1] == ["oku"] and len(a) >= 2:
        veri0 = oku(a[1])
        if not (sec("--url") or veri0.get("url")):
            sys.exit("oku: kaynakta url yok; --url DEFTER_URL ver")
        mesaj = sec("--mesaj")
        if mesaj == "-" or "--mesaj-dosya" in a:
            mesaj = stdin_ya_da(sec("--mesaj-dosya") if "--mesaj-dosya" in a else "-")
        sec("--merkez")   # Merkez 71'de kalkti; eski talimattan gelen bayrak yok sayilir
        oku_komutu(a[1], sec("--url"), sec("--cevap"), sec("--durum"), sec("--proje"), sec("--butce"), sec("--eski"),
                   mesaj=mesaj, tetik="--tetik" in a, kuru="--kuru" in a)
    elif len([x for x in a if not x.startswith("--")]) == 2:
        p = [x for x in a if not x.startswith("--")]
        YAYINDA = "--yayinda" in a
        uret(p[0], p[1], tek="--tek" in a, yayin="--yayin" in a, ayrinti="--ayrinti" in a)
    else:
        print(__doc__.strip())
        sys.exit(1 if a else 0)
