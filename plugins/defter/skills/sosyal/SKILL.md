---
name: sosyal
description: Sosyal Medya Defteri; paylaşım takvimi, içerik planı, kampanya ya da seri paylaşımları kullanıcıyla birlikte sıralamak, yazmak ve görselleriyle onaylatmak için. "sosyal medya planı", "paylaşım takvimi", "içerik takvimi", "Instagram planı", "gönderi sırası", "/defter:sosyal" ya da "/defter-sosyal" dendiğinde kullan. Sayfa ve üreteç `karar` becerisinden gelir (plan kipi); bu beceri planın yapısını ve akışını verir.
---
> Kaynak: `github.com/artcycleco/defter` (açık repo), `plugins/defter/skills/sosyal/`. Komut: eklentide `/defter:sosyal`, projeye kopyalanmışsa `/defter-sosyal`.

Sosyal defter bir karar defteridir: açmak, yayın, okuma ve `tur` `karar` becerisinin akışıdır. O beceri yüklü değilse Skill aracıyla yükle; dosyasını `cat` ile okuma. `G` = `defter-yap.py` (karar becerisinin klasöründe ya da projede `scripts/defter-yap.py`). İskelet: `${CLAUDE_SKILL_DIR}/ornek-sosyal.json`.

Kaynaktaki `"senaryo"` alanı `"tur": "plan"` ile plan kipindedir: sekme sıralanabilir bir paylaşım listesi olur. Bir satır bir paylaşımdır. Kullanıcı satırı sürükleyerek sırayı, okla açtığı kutuya yazarak notunu verir; görsel ekler.

## Yapı
- `sekme`: "Paylaşım planı". `ana_fikir`: planın amacı ve sayfanın nasıl kullanılacağı, iki cümle.
- `bilgi`: bütün plana ait kararlar (hesap, platformlar, yayın günleri ve saati, ton, dil). Satıra yazma.
- `bolumler`: hafta ya da kampanya evresi. `slotlar` o bölümün yayın günleri ve saatleri, sırayla. Satır taşınınca slot yerinde kalır, yani paylaşımın tarihi değişir; bunu kullanıcıya `ana_fikir`de söyle.
- Satır (`sahneler[]`): `id` `P` ve sayı (karar maddeleri başka önekle, `K1`). `ad` konu, 2 ile 5 sözcük. `etiket` "Platform · Biçim" (`Instagram · Kaydırmalı`, `Reels`, `Hikâye`, `LinkedIn · Metin`). `ozet` paylaşımın ilk cümlesi ya da kancası, en çok iki satır.
- `alanlar` her satırda aynı adlarla: **Metin** (gönderi açıklaması), **Etiketler** (en çok 5; ayrı yazılır ama sayfada metnin altında birleşik görünür), **Görsel** (ne görünecek), **Alt metin** (görme engelli için görselin bir cümlelik tarifi), **Çağrı** (ne yapılsın), **Kaynak** (gerekirse). Uzun metin yalnız buraya.
- `kareler`: senin tasarımların; ilk resim kapalı satırda küçük önizleme olur. `bagli`: satıra bağlı açık karar maddesi; altta "Açık sorular" tablosu çıkar.
- `yanit`: kullanıcının son notuna ne yaptığın, tek cümle. Bir sonraki notta güncellenir.
- `durum`: `taslak`, `onay` (onay bekliyor), `hazir`, `planlandi` (zamanlayıcıda), `yayinda`; satırda renkli hap. Metni bitirince `onay`; kullanıcı onaylayınca `hazir`; zamanlayınca `planlandi` ve `zamanlama` (önizleme bağlantısı); paylaşılınca `yayinda`.
- Sayfa kendisi yapar: Metin alanını paylaşılacağı gibi tek blokta gösterir (açıklama, boş satır, etiketler; `#`li, tekrarsız, metinde olanlar eklenmez). "Metni kopyala" bu bloğu verir; sayaç ikisini birlikte sayar. Akışta görünen ilk kısım (Instagram yaklaşık 125, Reels 55 karakter) ayrılır, devamı soluk. Izgara profil gibi 3:4 karelerle (hikâye hariç). Slot etiketinden tarih çıkarır ("Salı 22 Aralık · 19:00"); bugün, yarın, geçen ve yaklaşan onaysız paylaşımı işaretler. Bölümde "Hepsini onayla" var.

## Komutlar
```bash
G sahne VERI.json --toplu - <<'T'
P3 ozet Atölyede bir gün, sabah 8'den akşama.
P3 Metin Sabah ilk iş ...
P4 etiket Instagram · Reels
P2 kare ekler/<id>/p2-kapak.png|Kapak
P3 durum onay
T
G sahne VERI.json P3 yanit "Metni kısalttım, kapanış sorusunu ekledim."   # "-" siler
G sahne-ekle VERI.json 2 P9 "Yılbaşı" --sonra P7
G sahne-sira VERI.json "P2,P1|P3,P4"                                      # | bölüm ayırır
G paylasim VERI.json P3      # zamanlayıcıya gidecek JSON: metin (etiketlerle), slot, tarih (yerel ISO), görseller
```
Yeni hafta ve slotlar kaynak JSON'da elle yazılır (`bolumler[].ad`, `slotlar`). Satır sayısı slottan fazlaysa üreteç uyarır; slot ekle.

## Akış
1. **Aç:** önce `bilgi` için gereken temel kararları sor (platform, sıklık, saat, ton); ✎ madde, en çok üç. Cevap gelmeden satır doldurma; tahminle yazacaksan `bilgi`ye "varsayım" diye işle.
2. **Kur:** iki hafta yeter; her satırda `ad`, `etiket`, `ozet`, `Metin` taslağı. Tam yayın.
3. **`oku` satırları:**

| Satır | Ne yaparsın |
| --- | --- |
| `SAHNE P3 -> not: ...` | Değiştir (`sahne --toplu`), `sahne P3 yanit "..."`, `tur`da `- SN-P3 kısa` |
| `... onay: metin onaylandi -> sahne P3 durum hazir` | Satırdaki komutu çalıştır, `tur`da `- SN-P3 hazır` |
| `... kare ... [asset a9]` | Kullanıcının görseli; gerekirse Artifact read ile bak, notu uygula |
| `SIRA önerilen sahne sırası` | Satırdaki `sahne-sira`yı çalıştır; tarihler slotla birlikte değişir |

4. **Sayfa yenilenmeden:** `tur` canlı belgeye planı da yazar; sıra, özet, metin ve yanıt yayınsız gider. Notu işleyip kapattığında sayfa notu kendisi temizler. Yeni görsel dosyası tam yayın ister.
5. **Zamanlama** (`bilgi.Zamanlayıcı` yazıyorsa; yoksa sorma, elle paylaşılır): `hazir` her satır için `paylasim`; bağlı zamanlayıcı aracıyla (Postiz: kanal listesi, kanal şeması, gönderi) `bilgi`deki biçimde gönder: "taslak" ya da "zamanla". Tarih yerel saattir; araç UTC istiyorsa dönüştür (Türkiye UTC+3). Görsel için araç herkese açık adres ister; yoksa görselsiz taslak gönder ve satırın `yanit`ına yaz. Sonra `sahne P3 durum planlandi`, `sahne P3 zamanlama <önizleme>`.
6. **Yayınlanınca:** `sahne P3 durum yayinda`; satırı `bolumler`den çıkarma. Haftası geçen bölüm kaynakta kalır; kullanıcı isterse sonraki sürümde arşive al.

## Otomasyon
- `bilgi.Zamanlayıcı`: varsayılan `Postiz, zamanla` (onaylanan satır doğrudan tarihine zamanlanır); kullanıcı `Postiz, taslak` ya da `yok` yazdıysa ona uy. Hangi Postiz kanalına gideceği `bilgi.Kanallar`da; yoksa kanal listesini göster, ✎ maddeyle seçtir.
- Zamanlayıcıya giden her gönderi dışarı çıkan iştir: yalnız `hazir` satır, yalnız seçilen kanal ve biçim. Hata dönerse satırın `yanit`ına yaz, `hazir`da bırak.
- Haftalık zamanlanmış tur kurulmaz; tur kullanıcı defteri açıp haber verdiğinde döner.
- **Kanal başına metin:** satır birden çok kanala gidiyorsa her kanala ayrı alan yaz: `Metin` (ana kanal), `Metin · Threads`, `Metin · LinkedIn`. Sayfa sekme yapar; sınır ve sayaç kanala göre (Threads 500). `paylasim` çıktısındaki `kanallar` her kanalın metnini verir.
- **Görsel kaynağı** sırayla: kullanıcının Claude tasarım sistemi varsa (Design System türü artifact, `list` ile bul) ondan; yoksa Canva marka kiti; o da yoksa ✎ görev maddesiyle kişiden iste. Akış görseli 3:4 ya da 4:5, Reels ve hikâye 9:16 üret; sayfa oranı uymayanı satırda yazar.
- **Fikir kutusu:** kullanıcı bölümün altına tek satır fikir yazar; `oku`da `SENDEN UG-... -> fikir (Hafta 1)` gelir. `sahne-ekle` ile o bölüme satır aç (ad, etiket, özet, Metin taslağı, durum `taslak`), `tur`da `- UG-... P9 olarak eklendi`.

## Kurallar
- Gönderi metni kullanıcıya görünen metindir: son hâli kullanıcı onaylar. Onay notla ya da bağlı ✎ maddeyle gelir; onaysız metni "hazır" diye sunma.
- Uzun tire yok; etiketlerde boşluk ve noktalama yok. Sınırlar: Instagram açıklaması 2.200 karakter ve en çok 5 etiket (Aralık 2025'ten beri), LinkedIn 3.000, X 280. Kancayı ilk cümleye koy: akışta yalnız ilk 125 karakter, Reels'te 55 görünür. Akış görseli 3:4 ya da 4:5, Reels ve hikâye 9:16.
- Görsel yalnız kullanıcıdan, tasarım sisteminden ya da senin üretiminden gelir; başka hesaptan, siteden ya da sanatçıdan izinsiz görsel çekme. Müzik, alıntı, gerçek kişi ve marka adı ✎ madde, `risk: "dis"`.
- Ölçüm ve yorum toplama bu defterin işi değil; kullanıcı isterse sonuçları `bilgi`ye ya da ayrı bir rapora yaz.
