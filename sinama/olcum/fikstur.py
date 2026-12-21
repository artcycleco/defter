#!/usr/bin/env python3
"""Ölçüm defteri: 40 karar (dört konu), iki rapor, dört görev, iki bilgi. Sabit; ölçümler arası değişmez."""
import json, os, sys
K = ["Filmin türü", "Toplam süre", "Anlatıcı", "Dil", "Hedef kitle", "Açılış imgesi", "Kapanış imgesi", "Müzik", "Renk paleti", "Filmin adı",
     "Ana karakter", "İkinci karakter", "Sahne sayısı", "Sahne sırası", "Mekân", "Zaman", "Konuşma biçimi", "Öne çıkan eser", "Geçiş biçimi", "Ritim",
     "Çekim tekniği", "Işık", "Kurgu temposu", "Yazı karakteri", "Altyazı biçimi", "Logo yeri", "Kapanış yazısı", "Çağrı", "Süre bölümü", "Ses tasarımı",
     "Teslim biçimi", "Çözünürlük", "Kare oranı", "Dosya adı", "Teslim tarihi", "Önizleme", "Onay sırası", "Yayın yeri", "Arşiv", "Lisans"]
KONU = [("konsept", "Konsept", "film"), ("yapi", "Karakter ve yapı", "belge"), ("sahne", "Sahneler", "tasarim"), ("uretim", "Üretim ve teslim", "takvim")]
kip = sys.argv[1]
if kip == "tur":
    s = []
    for g, (kod, ad, ikon) in enumerate(KONU):
        s.append("@ %s %s [%s]" % (kod, ad, ikon))
        if g == 0:
            s += ["+ R1 r Konsept araştırması", "  > #### Yaptım", "  > Üç benzer film izledim; özet ekte.", "  > #### Senin işin", "  > On karar."]
        for i in range(10):
            n = g * 10 + i + 1
            p = "d!" if n % 13 == 0 else ("d!!" if n % 7 == 0 else "d")
            s.append("+ K%d %s %s? | Birinci yol* :: Kısa açıklama | İkinci yol | Yapma" % (n, p, K[n - 1]))
            s.append("  ? %s için seçim gerekiyor." % K[n - 1])
            if g == 0:
                s.append("  önce: R1")
        s.append("+ U%d g Görev %d: eser bilgisini gir" % (g + 1, g + 1))
        s += ["  - Dosyayı aç => Liste görünür", "  - Bilgiyi yaz => Kaydedildi", "  => Sonuç notu"]
    s.append("@ -")
    s += ["+ R2 r Bütçe özeti", "  > #### Yaptım", "  > Bütçe tablosu hazır.", "+ I1 i Bilgi: teslim takvimi", "  > Takvim ekte.",
          "+ I2 i Bilgi: lisans notu", "  > Lisans ayrı sözleşmede."]
    print("\n".join(s))
elif kip == "kapat":
    print("\n".join("- K%d %s uygulandı" % (n, K[n - 1]) for n in range(1, 41)))
elif kip == "cevap":
    d = os.path.join(sys.argv[2], "cevap"); os.makedirs(d, exist_ok=True); os.makedirs(os.path.join(sys.argv[2], "defter"), exist_ok=True)
    for n in range(1, 41):
        c = {"q": K[n - 1] + "?", "choice": "a" if n % 3 else "b", "done": True, "doneAt": "2026-12-21T10:%02d:00Z" % n, "islenmedi": True, "ozet": "%08x" % n}
        if n % 5 == 0:
            c["note"] = "Bunu biraz daha düşünelim; ikinci yolun maliyeti ne olur, kısa bir not düş."
        json.dump(c, open(os.path.join(d, "K%d.json" % n), "w"), ensure_ascii=False)
