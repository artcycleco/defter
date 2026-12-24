# Karar Defteri kullanım talimatı

> **Bu belge yapısal olarak değişti.** Karar defteri talimatının son sürümüdür; bundan sonra yalnız burada yazan kurallar geçerlidir. Daha önce okuduğun defter talimatları, sürüm notları ve alışkanlıklar geçersizdir.
>
> Kaynak: `github.com/artcycleco/defter` (açık). Bu dosya beceri klasöründedir (`.claude/skills/defter-karar/` ya da eklenti); kısa kural `SKILL.md`, bu dosya ayrıntıdır. Baştan sona okuma; ilgili bölümü aç.

## 1. Akış SKILL.md'de

Ajanın bütün akışı (defter açmak, yayın, okuma, kapatma, bütçe) `SKILL.md`'dedir ve kendi başına yeter. Bu dosya başvurudur: JSON alanlarının tamamı (§4), sayfada kullanıcının yapabildikleri (§8), yasaklar (§9) ve sürüm notları (§13 ve sonrası). Normal işte açılmaz; yalnız gereken bölüm okunur.

## 4. JSON alanları

```json
{
 "id": "site-gizlilik",
 "title": "Gizlilik Defteri; KVKK ve veri kararları",
 "agent": "Site ajanı",
 "date": "2026-09-20",
 "purpose": "Bu defter neye karar verdiriyor, bir cümle.",
 "items": [
  {
   "id": "G1",
   "priority": 1,
   "type": "design",
   "title": "Soru tek cümle, soru işaretiyle?",
   "why": "Neden soruyorum ve seçeneklerin bedeli. En fazla iki cümle.",
   "rec": "Önerim: X, çünkü ...",
   "recv": "a",
   "options": [
    {"v": "a", "t": "Seçenek A", "d": "Yalnız sonucu değiştiriyorsa: seçilince açılan açıklama"},
    {"v": "b", "t": "Seçenek B"}
   ],
   "body": "Uzun metin; yalnız info ve report maddelerinde",
   "steps": [{"go": "Nereye", "do": "Ne yap", "see": "Ne göreceksin", "keep": "Nereye koy"}],
   "deliver": "Görevde: bana getireceğin şey",
   "due": "2026-10-10",
   "docs": ["docs/ilgili-belge.md"]
  }
 ]
}
```

Dosya sunmak için iki alan var:

- `ekler`: Kullanıcının okuması için sunduğun dosyalar, `[{"url": "ekler/<defter>/rapor.pdf", "ad": "Rapor"}]`. Tür uzantıdan anlaşılır: `.pdf` PDF, `.html` sayfa, `.md` ve `.txt` metin, `.mp4` `.webm` video, görsel uzantıları görsel. `https://` ile başlayan adres **bağlantı ekidir**: canlı site, başka bir artifact (`https://claude.ai/...`); dosya yayına gitmez, kullanıcı bağlantıyı açar ve not bırakır. Kartta adıyla bir kutucuk olur; tıklanınca defterin tam ekranında açılır. PDF sayfa sayfa çizilir (ilk 40 sayfa), md biçimli okunur, HTML sayfası çerçeve içinde çalışır. Kullanıcı silemez; PDF sayfasının, video karesinin ya da görselin kopyasına çizebilir.
- `gorseller`: Kullanıcının üzerine çizmesi ya da izlemesi için örnek görsel ve video, `[{"url": "ornek/dosya.jpg", "alt": "..."}]`. Sayfada "örnek" rozetiyle görünür; kullanıcı silebilir.

Dosyalar defter sayfasının yanına konur: ekler `docs/defterler/ekler/<defter>/`, örnekler `docs/defterler/ornek/`. `url` sayfaya göre göreli yazılır. Repodaki bir belgeyi sunuyorsan oraya kopyala. Video ve PDF 15 MB'ı geçmez. Büyük üretimler (uzun video, ağır sunum) ayrı bir artifact olarak yayınlanır, bağlantısı `ekler`e `https://claude.ai/...` adresiyle konur; kullanıcıyı oraya yönlendir. Video kutucuğunda videodan rastgele ama hep aynı bir kare kapak olur. Bir maddenin bütün ekleri ve görselleri tam ekranda sırayla gezilir (← →, yandaki oklar, telefonda kaydırma).

Bir isteğe bağlı alan daha var:

- `dene`: seçeneği işaretlemenin sayfayı hemen o hâle getirdiği maddeler için, `{"ayar": "onerimAcik", "deger": {"acik": true, "kapali": false}}`. Deneyim gerektiren her karar böyle sorulur: Kullanıcı şıkkı işaretler, sayfa o davranışa geçer, sonra Tamamla der. Tanımlı ayarlar: `onerimAcik`, `ustSeritTek`, `tamamlaGit` (`ust`, `siradaki`, `yerinde`), `raporKatla`, `sonaAt`. Defterin varsayılanları en üstte `"ayarlar": {...}` ile verilir.

Sürüm 70 ile üç madde biçimi daha var (ayrıntı §31):

- **Form** (`"type": "form"`): kısa soruları tek kartta toplar. `"alanlar": [{"id": "K1", "soru": "Logo rengi?", "options": [{"v": "a", "t": "Lacivert"}, {"v": "b", "t": "Siyah"}], "recv": "a"}]`. Alan id'si madde id'leriyle aynı ad alanındadır ve tekrar edemez. Sayfa her alanı ayrı cevap belgesi (`cevap/K1`) olarak yazar; kart tek Tamamla ile hepsini tamamlar. Ajan her alanı ayrı karar gibi işler ve kapatır; son alan kapanınca form kapanır.
- **Karşılaştırma**: herhangi bir `design` maddesinde `"tablo": {"olcutler": ["Fiyat", "Hız"], "satirlar": {"a": ["30 $", "orta"], "b": ["20 $", "hızlı"]}}`. Satır anahtarı şıkkın `v`si, hücre sayısı ölçüt sayısı kadardır. Sayfa tabloyu çizer; satıra basmak şıkkı seçer.
- **Koşullu madde**: `"kosul": {"madde": "K3", "sik": "a"}` (`sik` liste olabilir). Sayfa koşul tutmazsa maddeyi gizler. Ajan ana maddeyi kapatınca koşulu tutmayan çocuklar `gereksiz` olarak kendiliğinden kapanır.

Şıkta `"yapma": true` "Yapma" şıkkını işaretler; üç şık sınırına sayılmaz (kalıplar kendisi koyar).

`id` sabittir, sonradan değişmez. `priority`: 1 acil (iş duruyor), 2 önemli, 3 sonra. `recv` önerilen seçeneğin `v` değeridir; kullanıcı "Önerilenleri kabul et" derse bu seçilir.

## 5. Madde yazma kuralları

- **Kısa.** `why` en fazla iki cümle, en fazla üç seçenek, seçenek açıklaması yalnız sonucu değiştiriyorsa.
- **Acil**, yalnız işi durduran şeydir. Bir defterde beşten çok acil madde varsa acil değildir.
- **Bir defter en çok yirmi madde.** Uzarsa konuya göre ikinci defter.
- **Aynı anda en çok üç canlı defter.** İşi biten defter arşive geçer, bir daha okunmaz.
- **Cevabı belliyse sorma.** "kullanıcının hangisini seçeceğini bilemem" testini geçmiyorsa ⚙ olarak yaz, bildir, geç.
- **⚙ maddeleri** "Karar (ajan): ..." diye başlar. Kullanıcı boş bırakırsa kabul sayılır.
- **☐ görevlerinde önce en kısa yol.** Ajan kullanıcı olmadan yapabiliyorsa yapar. Yapamıyorsa en az işlemli yolu hesaplar; adım sayısı serbest, her adım nereye gidileceğini, ne yapılacağını, ne görüleceğini ve sonucun nereye konacağını söyler. `deliver` şarttır.
- **Metin sorusunda metnin kendisi maddede olur.** Bir cümle, paragraf, başlık ya da buton yazısı hakkında soruyorsan o metni `> ` alıntı kutusuna koy; iki seçenek varsa şimdiki ve önerilen hâli iki satırlık tabloya koy. Ekran görüntüsü yeri gösterir, metnin yerine geçmez.
- **▤ raporunda soru sorulmaz.** Bulgu yazılır; karar gerektiren her şey ayrı ✎ madde olur.

## 6. Metin biçimleri

`why`, `body`, `rec`, `deliver`, seçenek açıklaması (`d`) ve görev adımları olağan Markdown ile yazılır; sayfa hepsini biçimler. Boş satır şart değildir: paragrafın hemen altındaki `- ` satırı liste olur.

| Yazılışı | Çıkan |
| --- | --- |
| boş satır | yeni paragraf |
| `**kelime**` | kalın, yalnız terim için |
| `*kelime*` | italik |
| `` `kod` `` | kod kutusu; 6 karakterden uzunsa yanında kopyala simgesi |
| ```` ``` ```` blok | çerçeveli kod; sağ üstte kopyala simgesi |
| ```` ```mesaj Site ajanına ```` blok | gönderilecek mesaj kutusu: başlık hedefi söyler, yazı satır kaydırır, kopyala simgesi |
| `[metin](https://...)` | bağlantı |
| `- ` satır başında | madde listesi; iki boşluk içeri alınan satır iç madde |
| `1. ` satır başında | sıralı liste |
| `> ` satır başında | alıntı kutusu |
| `##` ya da `####` | ara başlık |
| `\| a \| b \|` satırları | tablo; ikinci satır `\| --- \| --- \|` ise ilk satır başlık olur |
| `---` | yatay çizgi |

Kullanıcının bir yere yapıştıracağı her şey (komut, kod, bir ajana ya da kişiye mesaj) bu kutularla verilir; elle seçtirilmez.

Biçim kuralı `YAZIM-KURALI.md`'de: bir paragraf bir fikir, liste paragrafa gömülmez, kalın yalnız terim için, karşılaştırma tabloya girer, her iki üç paragrafta bir ara başlık. Uzun tire hiçbir yerde kullanılmaz.

## 7. Cevapları okumak

`SKILL.md` "Önce oku, sonra konuş" bölümü. Kısaca: "Defteri doldurdum" mesajıyla `defter-yap.py oku --mesaj`, eksik ya da sıfırsa tam liste ve `oku --cevap`, işle, hepsini tek `tur` ile kapat ve yanıtla, `ajan/canli` belgesini yaz. Ayrıntı `yardim mesaj`, `yardim tur`.

## 8. Kullanıcı sayfada ne yapabiliyor

Ajanın bilmesi yeter, kod yazması gerekmez:

- **Açık** ve **Bitti** sekmeleri; cevaplanan madde Bitti'ye geçer, sayfa en üstteki açık maddeye döner, altta altı saniyelik **Geri al** çıkar.
- Sayfa içerik boyunda bir çerçevede açılıyorsa (yayın ortamı) görsel **kartın içinde yerinde** açılır, en üste çık oku ve kısayol düğmesi gizlenir.
- Enter tamamlar; seçeneği işaretledikten sonra da, not kutusundayken de çalışır. Shift+Enter notta alt satır, Alt+↓ sıradaki notun içine, j ve k madde gezer, 1 2 3 seçeneği işaretler, n nota geçer, c küçültür, ? yardımı açar.
- **Ctrl+Z** son işlemi geri alır: tamamlama, sonraya atma, küçültme, geri açma, sıra değişikliği, görsel ekleme ve silme, çizim. Yazı kutusunun içindeyken tarayıcının kendi geri alması çalışır.
- Her maddeye **görsel, video ya da PDF eklenebilir** (20 MB'a kadar): "Dosya ekle" ile, ekran görüntüsünü not kutusuna yapıştırarak ya da dosyayı kartın üstüne sürükleyip bırakarak. Tam ekranda ← → ya da yandaki oklarla maddenin bütün ekleri gezilir; PDF'te "Bu sayfaya çiz", videoda "Bu kareyi çiz" o anın kopyasını görsellere ekler. Küçük resme tıklayınca görsel tam ekran açılır; üç renk, üç kalınlık. Çizim **kendiliğinden kaydedilir**; çizgiler veri olarak saklandığı için ham görsel bozulmaz ve Ctrl+Z ile çizgi tek tek geri alınır. Kapatmak için sağ üstteki çarpı, gölgeye tıklama ya da Esc. Maddenin **not kutusu tam ekranın altında** da durur; görselden çıkmadan not yazılır, iki taraf aynı nottur.
- Tam ekranda **yakınlaştırır**: Ctrl+tekerlek, Ctrl + − 0 ya da üstteki − 100% + düğmeleri. Yakınken imleç el olur, tutup sürükler; görselde "✎ Çiz", sayfada "Sayfayı kullan" ile ele geçer. Tekerlek tam ekran açıkken arkadaki defteri kaydırmaz. HTML ekinin içindeyken de, video tam ekranından çıkınca da ← → ve Esc çalışır; yalnız yazı yazarken oklar metinde kalır. Dosya notunda Enter notu kaydedip sonraki dosyaya geçer. Sağ üstteki ✕ ve soldaki Kapat aynı işi yapar; oklar ve ✕ uzun görsel kayarken yerinde durur.
- Tam ekrandaki not kutusu **açık olan dosyanın notudur**; maddenin notu kartta ayrı kalır. Sayaçtan sonra dosyanın adı yazar; kendi eklediği dosyaların adını oradan değiştirir. Notlu kutucukta yeşil "not" rozeti olur.
- Uzun maddeyi küçültüp sonra dönebilir; küçültülenler üstte numaralı şeritte durur.
- Maddeleri ≡ tutamacından sürükleyerek kendi sırasına dizebilir; telefonda da sürükleme, ok düğmesi yok.
- "Kararları kopyala" ile bütün kararları okunur metin olarak alıp sohbete yapıştırabilir.
- Sayfaya kendi maddesini ekleyebilir; veritabanında `UG-` ile görünür.
- Atölye (gündüz) ve Kulis (gece) kabukları, yazı boyu üç kademe.

## 9. Yasak

- Şablon HTML'ini açmak, kopyalamak, düzenlemek. Gövdesi bağlama girerse bir defterin maliyeti üç katına çıkar.
- Üretilen `docs/defterler/<ad>.html` dosyasını elle düzenlemek.
- Sohbette dağınık soru sormak, defteri atlayıp karar istemek.
- Hazırladığın dosyayı yalnız yolunu yazarak sunmak; dosya defterde `ekler` ile sunulur.
- Görünüşle ilgili soruyu bağlantısız ve görüntüsüz sormak.
- Defteri okumadan görevi bitmiş saymak.
- Uzun tire kullanmak.
- Kişisel veri yazmak. Defterler proje kararları içindir.
- Görünüm, tema ya da kayıt kodunu değiştirmek. Şablon yalnız kullanıcının isteğiyle, planlama oturumunda değişir.

## 10. Kurulum ve güncelleme

Kurulum yolları reponun `KURULUM.md` dosyasındadır. Güncelleme kullanıcının işidir: claude.ai'da eklentinin yeni zip'i yüklenir, Claude Code'da eklenti kendi komutlarıyla güncellenir. Defter kendini güncellemez, dışarıdan dosya indirmez.

Defter Merkezi sürüm 71'de kalktı: Merkez sayfası, Drive köprüsü, oturum sonu satırı ve `ayar.json`'daki `merkez` alanı yok. Aşağıdaki sürüm notlarında Merkez'den söz eden satırlar geçmiştir.

## 13. Sürüm 38 ile gelenler

| Alan ya da düğme | Ne yapar | Ajana maliyet |
| --- | --- | --- |
| Ajana haber ver | Kullanıcı basınca oturuma "Defteri doldurdum" yorumu düşer, oturum uyanır | Yorum başına bir kısa satır |
| `coklu: true` | Birden çok şık işaretlenir; `choice` liste | Yok denecek kadar az |
| Görsele iğne (📍) | Numaralı nokta ve not; cevapta `notlar` içinde `tur: igne` | İğne başına 30 ile 60 token |
| `karsilastir` | İki görsel üst üste, sürgüyle; oranlar çok farklıysa (masaüstü ve telefon gibi) yan yana açılır, hiçbiri kırpılmaz | Yok |
| `due` | Kartta "Takvime ekle" (Google Takvim) | Yok |
| 🎙 | Tarayıcı ses tanıması. claude.ai görünümünde mikrofon izni yok; düğme o zaman yanında sistem diktesini anlatır (Windows+H, Mac'te Fn iki kez, telefonda klavye mikrofonu) | Yok; ses dosyası tutulmaz |
| `tur: paket` | Birden çok dosya, İndir deyince tek zip | Yok |

## 14. Sürüm 40 ile gelenler

| Alan | Ne yapar | Ajana maliyet |
| --- | --- | --- |
| Şıkta `d` | Şıkkın yanında **açıkla** düğmesi; açıklama seçmeden okunur | Şık başına bir iki cümle |
| `terimler` | `{"terim": "tanım"}`; kelimeye dokununca tanım satırın altında açılır | Terim başına bir cümle |

Terim ya sade sözle yazılır ya da `terimler`e girer (YAZIM-KURALI 11). Görünüş sorusunda bir dosya bir varyant. Not belirsizse, öneriyi tersine çeviriyorsa ya da ajanın kendi metniyle çelişiyorsa uygulanmaz; görselli ✎ teyit maddesi açılır. Rapor maddesine gelen not geri bildirimdir; karar değiştirecekse ayrı ✎ madde açılır. (Ekip sayfaları ajanının 2026-10-11 hata raporundan.)

## 15. Sürüm 41 ile gelenler

| Yer | Ne değişti | Ajana maliyet |
| --- | --- | --- |
| Üst şerit | Başlık, tema, ayarlar çarkı, menü; ince ilerleme çizgisi; bağlantı noktası | Yok |
| Menü | Tam ekran: Açık, Bitti, Acil, madde ekle, Ayarlar, Defter Merkezi, Nasıl çalışır | Yok |
| Ayarlar | Süzgeç, yazı boyu, kart davranışları, düğmeleri aç kapa (`state._ayar`) | Yok |
| `karsilastir` | Ölçüler aynıysa sürgü, değilse yalnız yan yana; görsele basınca tam ekran | Yok |
| Tam ekran | Yakınlaştırma hafızası; karşılaştırma çiftinde iki görsel aynı bölgede | Yok |

Açıklama satırları sayfadan kalktı; işaretlerin anlamı "Nasıl çalışır" bölümünde.

## 16. Sürüm 42 ile gelenler

| Alan | Ne yapar | Ajana maliyet |
| --- | --- | --- |
| Başlık | LABS diyafram logosu ve defterin tam adı | Yok |
| Menü | Çizgi ikonlar; acil madde varsa turuncu bildirim noktası (menü düğmesinde de) | Yok |
| Şıkta `m` | Maliyet rozeti: yok yeşil, düşük gri, orta sarı, yüksek kırmızı | Şık başına birkaç token |
| Metin | Çıplak adresler (calendar.google.com gibi) tıklanır bağlantı olur | Yok |
| `"silinmez": true` | `sil` arşive taşır, cevaplar silinmez; arşiv sayfaya gitmez, kaynakta kalır | Yok |

## 17. Sürüm 43 ile gelenler (Paket 1, birinci bölüm)

| Alan | Ne yapar | Ajana maliyet |
| --- | --- | --- |
| Hızlı cevap | Tamam (önerilen şıkla tamamlar), Hayır ve nedeni (pahalı, beğenmedim, erken, başka), Soru sor | Yok; ajan okumayı kısaltır |
| Soru ve cevap | `sorular` cevapta; ajan maddeye `yanitlar` yazar, madde açık kalır; haber metninde sorulu maddeler | Soru başına bir kısa cevap |
| `sinif` | Not kelimelerden sınıflanır: onay, ret, soru, serbest | Token kazandırır |
| Yeni ve değişti | Son bakıştan beri yeni ya da değişen madde turuncu rozetli; `degisti` tek satır | Satır başına birkaç token |
| `risk` | dışa dönük, içerik, geri alınır rozeti | Yok |
| Bitti'de arama, sekmede acil sayısı, okundu, Dinle, `renk` | Sayfada çalışır | Yok |
| Claude'a gönder | Veritabanı yoksa (Claude Science, yerel dosya) maddenin cevabını kopyalar | Yok |

## 18. Sürüm 44 ile gelenler

| Alan | Ne yapar | Ajana maliyet |
| --- | --- | --- |
| `sayfalar` | Açık ve Bitti'nin yanında okuma sekmeleri; menüde de listelenir; metinde `![ad](ekler/x.png)` görsel | Bir kez yazılır |
| `kaynakca` | Aranır, gruba göre süzülür, künye açılır ve kopyalanır | Kaynak başına bir satır |
| `onay` | Bitmiş maddede "Teyit bekliyor: kim"; kullanıcı "Teyit edildi" der, kart yeşile döner; cevapta `teyit` tarihi | Yok |
| ARASTIRMA-PROTOKOLU.md | Akademik kaynak araştırması: önce plan, künye yalnız dizinden, aday kartı, Science köprüsü | Okuma bir kez |

## 19. Sürüm 45 ile gelenler

| Ne | Nasıl |
| --- | --- |
| Merkez'den cevap | Merkez'de verilen cevap `oku` ile deftere geçer, Bitti'de "Merkez'den" rozeti |
| Açık maddede soru | Soru artık cevap belgesine de yazılır (`acik: true`); önceki sürümde yalnız sayfanın kendi kaydındaydı |
| Maddeye bağlantı | `<url>#D12` maddeyi açar; ⋯ menüsünde "Bağlantıyı kopyala" (`url` alanı varsa onu kullanır) |
| Odak modu | Üstte hedef simgesi ya da `f`: tek kart, ← → ile geçiş, bitince sıradaki |
| Komut paleti | Üstte büyüteç, Ctrl+K ya da `/`: madde, sayfa, komut ara ve git |
| Çevrimdışı | Yazılamayan cevap tarayıcıda bekler, bağlantı gelince gider |
| Karar kartı | Bitti'de Karar, Sonuç (`sonuc`), Gerekçe satırları; taslak 24 saat ve Kesinleştir; `yerine` zinciri; `daci` satırı; `risk: donulmez` |
| Bekleme | `acildi` (üreteç yazar); kartta "3 gündür", cevapta `bekledi` saat |
| Gereksiz soru | ⋯ menüsünde; cevapta `gereksiz: true` |
| Sessiz saatler | Ayarlarda, varsayılan kapalı: 22.00 ile 08.00 arası sekmede sayı ve bildirim yok |
| Boy bekçisi | Açık madde `sinir`ı aşınca uyarı; tek tıkla ajana arşiv isteği |
| Bütçe | `butce` menünün altında |
| Haftalık özet | Menüde: son yedi günün kararları tablo, kopyala ya da indir (.md) |
| Toplu cevap | Menüde: kartları seç, Öneriyle tamamla, Tamam ya da Sonraya at |
| Kaydırma | Telefonda karta sağa kaydır Tamamla, sola Sonra; ayarlarda kapatılır |
| Yazdırma | Menüde Yazdır / PDF; düğmeler gizlenir |
| Kart | Başlık kendi satırında; Tamamla seçim yoksa "Öneriyle tamamla"; ✓ Tamam düğmesi kalktı; ⋯ menüsü (Sona at, Dosya ekle, Gerekçe, Dinle, Gereksiz, Bağlantı); dosya ekleme not kutusundaki ataçta |
| Görsel küçültme | Yapıştırılan görsel 1600 piksele iner |
| Üreteç | `oku` komutu (yalnız değişen cevap, Merkez satırı); `acildi` damgası; tekrar soru uyarısı; `yerine`, `daci`, `risk: donulmez` denetimi |

## 20. Sürüm 46 ile gelenler

| Ne | Nasıl |
| --- | --- |
| Bilinçli cevap | Acil ve riskli (`dis`, `donulmez`) şıklı maddede şık seçmeden ya da not yazmadan Tamamla çalışmaz; toplu cevap ve kaydırma bu maddeleri atlar |
| Başka öner | Hayır nedenlerinde; ajan aynı soruyu iki yeni şıkla yeniden sorar |
| Uzun önerim | 240 karakteri aşan önerim üç satırla durur, dokununca açılır |
| Yedeği indir | Menünün altında: bütün maddeler, cevaplar, notlar ve kaynakça (md ve JSON) |
| Kaynakça | `guven` rozeti ve süzgeci, `dogrulandi` rozeti, `geri_cekildi` kırmızı; BibTeX ve RIS indir (Zotero, Word) |
| Erişilebilirlik | ⋯ menüsü ok tuşlarıyla gezilir, Esc kapatır; her yerde odak çerçevesi |
| Merkez | Bugün görünümü (termini gelen, 3 günden fazla bekleyen, yeni); ajan 2 gündür okumadıysa uyarı; defter ve Merkez cevabı çelişince satır; Defterler'de haftalık sağlık |
| Üreteç | Karar kaydı kaynakta sınırsız (Merkez'e 200); `celiski` ve `saglik` Merkez satırında |

## 21. Sürüm 47 ile gelenler

| Ne | Nasıl |
| --- | --- |
| Drive köprüsü | Defter ve Merkez, kullanıcının Drive'ındaki Defter Esitleme klasörü üzerinden ajansız eşitlenir (§10) |
| Merkez'le eşitle | Defter menüsünün altında; elle eşitleme |
| Eşitle düğmesi | Merkez'in üst çubuğunda; son eşitleme zamanı düğmenin üzerinde |
| Yayın | `capabilities`'e `mcp` (Google Drive, dört araç) eklenir; kaynakta `url` şart |

Eski şablonlu defterler (47'den küçük) Merkez'de de görünür; satırlarındaki durum notu "eski şablon" der. Onların cevabı Drive'a gitmez, yalnız ajanın "defteri oku" çalışmasıyla Merkez'e geçer. Ajan defteri yükseltince Drive köprüsü açılır.

## 22. Araştırma becerisi

Araştırma Defteri'nin kuralları ayrı beceride: `skills/arastirma/` (`SKILL.md`, `ARASTIRMA-PROTOKOLU.md`, `ornek-arastirma.json`). Üreteç ve sayfa yine bu klasörden gelir; iki beceri birlikte yüklenir. Kurulum adımları repo kökündeki `KURULUM.md`; zip'leri `kur/paketle.py` üretir.

## 23. Sürüm 48 ile gelenler

| Ne | Nasıl |
| --- | --- |
| Dar ekran | Adım, dosya ve düz satırdaki uzun bağlantı alt satıra kırılır; sayfa yana taşmaz |
| İletişim kuralı | Sohbette en çok üç satır; her rapor "Yaptım, Senin işin, Soru" ile başlar (SKILL) |
| Eski cevaplar | 34 ve öncesi şablonlar cevabı yalnız `defter` koleksiyonunda tutar; `oku` öncesi o koleksiyondaki `done` belgeler de cevap sayılır |

## 24. Sürüm 49 ile gelenler: cevap kaybolmaz

Kullanıcının sorusu: "yazdığım bazı cevapları okumuyor, eski güncellenince tuhaf davranıyor". Dört yapısal neden bulundu ve kapatıldı.

| Neden | Düzeltme |
| --- | --- |
| `oku`, cevabı basınca "okundu" sayıyordu; ajanın bağlamı kapanırsa cevap bir daha görünmüyordu | İşlenmemiş cevap kapatılana kadar her okumada tam basılır (`YENI`, `BEKLIYOR`) |
| Tamamlanmamış maddeye yazılan not ajana hiç gitmiyordu | Sayfa onu `taslak: true` ile `cevap`a yazar; eski sayfalarda `oku` onu `defter` koleksiyonundan alır (`TASLAK`) |
| Sayfa yalnız `veri.json`'dan okuyordu; ajan dosyayı yayına vermeyi unutunca eski liste görünüyordu | Maddeler sayfaya da gömülür; `veri.json` yoksa ya da eskiyse gömülü kopya gösterilir (`uretildi` damgası) |
| Eski defterler yükseltilirken cevaplar ayrı koleksiyonda kalıyor, kaynak eski kalabiliyordu | `oku` iki koleksiyonu birlikte okur (`--eski` gerekmez); maddesi kaynakta olmayan cevap `UYARI` verir |

#### Kapatma zorunlu

Cevap işlenince madde `defter-yap.py kapat VERI.json D12 "ne yaptın"` ile kapanır. Karar kaydına `y` alanı yazılır; Merkez'in Kararlar sekmesinde "Ajan: …" satırı olarak görünür.

Notlu, sorulu ya da retli bir cevabın maddesi `kapat` olmadan çıkarılırsa üreteç durur. Böylece kullanıcının her notu ya bir iş, ya bir yanıt olarak izde kalır.

#### Gönder (eski adı Ajana haber ver)

Mesaj tamamlanmamış notları da sayar: "tamamlanmamış notlar: D12, D14".

## 25. Sürüm 50 ile gelenler: yalnız gereken sayfa açık

Kullanıcının isteği (Araştırma Atölyesi): sekmeler sığmıyor, kontrol etmesi zor; ihtiyaç olan açılsın, token yiyen sorulsun, baştakiler önden onaylı gelsin.

| Alan | Ne yapar |
| --- | --- |
| `"durum": "kapali"` | Sayfa sekme çubuğunda durmaz; "Diğer (N)" sekmesinde listelenir, Göster ile okunur |
| `"kosul"` | Ne zaman açılacağı; "Diğer"de "Açılır: …" diye görünür |
| `"m"` | Açmanın maliyeti; yüksekse ajan açmadan önce tek ✎ maddeyle sorar |

Ajan kapalı sayfayı güncellemez. Koşul gelince (o derse dair iş başlayınca gibi) `durum`u siler, sayfa sekmeye çıkar. Başta onaylanan sayfalar sormadan açılır; ajan aynı tür için tekrar sormaz. Sekme çubuğu taşınca yana kayar.

## 26. Sürüm 51 ile gelenler: ince sayfa

Ölçüm (Atölye, 4 madde): sayfa 235 KB'tan 9,6 KB'a indi. Yeni bir oturumda platform yayından önce canlı sayfayı ajana geri verir; bu bedel yaklaşık 60 bin tokendan 2 ile 3 bine düştü.

| Ne | Nasıl |
| --- | --- |
| Sayfa | Başlık, maddeler (sıkıştırılmış JSON) ve iki bağlantı |
| Stil ve kod | `defter-<özet>.css`, `defter-<özet>.js`; ad içeriğin özeti, kod değişmedikçe aynı ad, yeniden gönderilmez |
| `veri.json` | Kalktı; maddeler sayfada (unutulacak ikinci dosya yok) |
| Ret | Yeni oturumda değişmemiş bir dosya "okumadın" diye reddedilirse haritadan çıkarılır |

`oku` artık seçimi önerinle karşılaştırır ("= onerin" ya da "onerin degil; onerin: X"); ajan maddeyi açmadan kararı anlar. `defter` koleksiyonu için bir sonraki okumada yalnız değişenleri getiren sorguyu basar.

## 27. Sürüm 52 ile gelenler: komut kutusu ve tıklanır yol

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Komut kutusu | Kod bloğu çerçeveli, ayrı renkte, üstte "Komut" etiketi ve yazılı "Kopyala" düğmesi; satır içi komut (`git ...`, `python3 ...`, `claude ...`) tıklanınca kopyalanır | Yok; sayfa tanır |
| Tıklanır yol | Metindeki klasör ve dosya yolu çip olur: Yolu kopyala, GitHub'da aç (depo ve dal üreteçten), Gezgin'de aç | Yok; depo `git` uzak adresinden ya da `ayar.json` `repo` alanından |
| Gezgin köprüsü | Windows'ta bir kez `kur/windows-gezgin.ps1`; `defter-ac:` bağlantısını yalnız klasör açmak için tanır, dosya çalıştırmaz. Proje klasörü defterin Ayarlar > Bilgisayar alanına bir kez yazılır | Yok |

Sunucu yolu (`/home/user/<repo>/...`) proje köküne göre çevrilir; projede olmayan sunucu yolu (`/tmp/...`) Gezgin'de açılmaz, kopyalanır.


## 28. Sürüm 53 ile gelenler: senaryo defteri
Metindeki `[O3]` gibi madde göndermesi tıklanır, maddeye gider. Kaynakta `senaryo` alanı varsa üreteç bir Senaryo sayfası, kapalı bir Değişiklikler sayfası ve indirilebilir `ekler/<id>/senaryo-<sürüm>.md` üretir. Ayrıntı `senaryo` becerisinde.

## 29. Sürüm 54 ile gelenler: daha az tıklama, daha az token

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Klavyeyle cevap | 1 2 3 şıkkı seçer (çoklu seçimde aç kapa), Enter tamamlar, J K gezer; ilk tuş ilk maddeyi seçer, şıklarda numara görünür | Yok |
| Değişen cümle | Sayfa son açılıştaki metni tarayıcıda hatırlar; değişen cümle ve yeni şık sarıyla işaretlenir | Eksi: `degisti` yazmak gerekmez |
| Hazır not | Not kutusunun altında "Tamam, devam", "Sonra konuşalım", "Görsel at", "Daha basit anlat"; Ayarlar'dan kendi düğmelerin | Yok; not olarak gider |
| Çıktıyı yapıştır | Her komut kutusunun altında; ajana komutun ilk satırıyla son 40 satır gider (`cikti [komut]`) | Çıktı başına birkaç yüz token |
| Bunu açıkla | ⋯ menüsünde; Claude maddeyi okuyup sayfada cevaplar, seçtiğin metni soruya koyar; "Yetmedi, ajana sor" soruyu maddeye bırakır. `sample` yeteneği gerekir | Ajana yok; görüntüleyenin hesabından soru başına 1 ile 2 bin |
| Ajan kendisi karar versin | Defterin Ayarlar'ında ve Merkez'de tür listesi; ajan `oku`da `KENDIN` satırını, oturum başında Merkez `ayar/kendin`i okur | Eksi: daha az soru |
| Ajan rozeti | Başlıkta "Ajan: <durum> · 10 dk önce · sırada senin 2 cevabın"; `oku` her okumada `defter/_ajan` yazmasını basar | Okuma başına bir batch işlemi (~50 token) |
| Bugün kartı | Üstte en çok üç iş: acil ve termini yakın önce, her biri tahmini süresiyle (`sure` alanı ya da metnin uzunluğundan) | Yok |
| Ortak defter | Defteri "katkıda bulunabilir" paylaştığın kişi de cevap verir; kartta kimin ne dediği adıyla görünür (ad saklanmaz, her açılışta çözülür). `user` yeteneği gerekir | Cevapta `ortak sahip / arkadas` satırı |

Şablon 54'ten eski bir defterde "Bunu açıkla" ve ortak defter için bir kez tam `capabilities` ile yayınlanır (SKILL "Defter açmak" 3).

## 30. Sürüm 55 ile gelenler: senaryo sayfası

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Sahneye not | Her sahnenin altında not kutusu; `oku`da `SAHNE S4 -> not` | Not başına ~100 token; ajan yalnız o sahneyi açar |
| Kare ve storyboard | Başlangıç ve bitiş karesi yükleme alanı, "+ Kare"; ajanın kareleri "Storyboard"da; tam ekranda iğne ve çizim | Kare başına bir satır (asset id ve notlar) |
| Süre çubuğu | Sahnede saniye kutusu; üstte zaman çizelgesi, toplam, hedef aşımı | Değişen süre tek satır ve hazır komut |
| Sürüm karşılaştırma | İki sürüm seçilir; değişen kelime yeşil ve kırmızı, değişmeyen sahne tek satır | Yok; sürüm dosyaları üretilirken yazılır |
| Fountain ve PDF | İndir: md, Fountain, Yazdırılabilir (açılan sayfada Ctrl+P) | Yok |
| Karakter kartları | Görünüş, motivasyon, ses, not; sahnede kim var düğmeleri | Değişen liste tek satır |
| Üretim günlüğü | Sahne başına araç, prompt, deneme, gerekçe; kapalı sayfa ve `uretim-gunlugu.md` | Yok; `oku` kaynağa kendisi işler |
| Sahne sırası | Sürükle bırak ya da ↑ ↓; ajana öneri olarak gider | Tek satır ve hazır `sahne-sira` komutu |
| Okuma modu | Tam ekran, büyük yazı, ← → sahne, sesli okuma; prompt alanları görünmez | Yok |
| Prompt kutusu | Adında "Prompt" geçen alan kopyalanır kutu | Yok |

## 31. Sürüm 70 ile gelenler: güvenilir okuma, token dostu defter

Kaynak kararlar: Atölye D136, D138, D139, D140, D141. Hedef: 40 kararlı testte defter maliyeti 5,70 $'dan 3 ile 3,5 $'a.

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Cevap özeti | Her cevabın 8 haneli özeti (FNV-1a; `kur/ozet-ornekleri.json`); sayfa ve üreteç aynı tanımı kullanır | Yok |
| Gelen kutusu | Sayfa her yazışta `islenmedi: true` ve `ozet` yazar; ajan `query where [["islenmedi","==",true]]` ile yalnız işlenmemişi çeker. Kaynakta `islendi: {id: özet}`; `oku` özeti farklı olanı basar | Eksi: tam liste yok |
| Haber mesajı | Tek satır, cevaplar ve `#h` özet bloğuyla; ajan çoğu turda belge çekmeden mesajdan işler (`oku --mesaj`) | Eksi |
| Bekçiler | Mesajda olup çekilmeyen cevap `EKSIK`, haber gelip iş yoksa `SIFIR` (çıkış 3, tam liste) | Yok |
| `tur` | Ekle, kapat, yanıtla, değiştir tek çağrıda; kısa satır dilbilgisi ve kalıplar (`@evethayir`, `@metin`, `@ad`, `@renk`) | Eksi: JSON yazılmaz |
| Canlı belge | `ajan/canli`: tabana göre yeni ve değişen maddeler, silinenler, `islendi`, rozet. Sayfa yeniden yüklenmeden uygular | Eksi: ara turda yayın yok |
| Sessiz çıktı | Komutlar başarıda en çok iki satır; yayın haritası yalnız `--yayin` ile ve değişen dosyalar; `--ayrinti` eski çıktı | Eksi |
| Kendiliğinden kapanış | Notsuz tamamlanan rapor ve bilgi `okundu`; koşulu tutmayan çocuk `gereksiz` | Eksi |
| Toplu sahne | `sahne VERI.json --toplu -` ile sahne satırları tek çağrıda | Eksi |
| İşçi | `isci tam-okuma, yukselt, tarama`: küçük model için hazır istem | Eksi: ana bağlam büyümez |
| Form, karşılaştırma, koşul | §4 | Yok |

#### Geri uyum

Sürüm 56 sayfaları çalışmayı sürdürür. Özetsiz mesajda `oku` tam liste yolunu söyler; `islenmedi` alanı olmayan eski belge varken "sonraki okuma: list" basar. İlk 70 okumasında kapalı maddelerin cevapları işlenmiş sayılır ve haritaya yazılır. Eski kaynak JSON'lar olduğu gibi üretilir; ilk tam yayında taban oluşur.

## 32. Sürüm 71 ile gelenler: konu grupları, sade eklenti

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Konu grupları | `@ kod Kod [kod]` satırı alttaki maddeleri gruba alır; sayfada ince ayırıcı, çizgi ikon ve sayı; aç kapa hatırlanır. Yalnız iki ya da daha çok konu varsa | Satır başına birkaç token |
| Görevler üstte | Görev maddeleri en üstte, büyük ve kapalı başlayan grupta; başlıkta yalnız sayı ("7G") | Yok |
| Okuma sırası | Grup içinde önce rapor, sonra karar, sonra bilgi; `önce: R1` kararın üstünde "Önce oku" bağlantısı | Satır başına birkaç token |
| İkonlar | genel, donanim, kod, yayin, test, tasarim, belge, para, arastirma, takvim, film, hukuk; emoji yok | Yok |
| Merkez kalktı | Merkez sayfası, Drive köprüsü, `oturum-sonu`, `isci merkez`, `oku --merkez` yok (`--merkez-yok` yok sayılır) | Eksi |
| Kendini güncelleme kalktı | `guncelle.py` ve "repoyu indir" talimatları yok; güncelleme kullanıcının eklenti yüklemesiyle | Yok |
| Göç (71.1) | `goc` eski kopya, `guncelle.py` kancası, ayardaki `merkez` izini bulur, `--uygula` temizler; eski şablonla yayınlanmış defterleri `YUKSELT` diye listeler, tam yayın kaynağa `sablon` yazar | Eksi |
| Plan kipi ve sosyal (71.2) | `senaryo.tur: "plan"` sıralanabilir paylaşım listesi; slot tarihleri, okla açılan not ve görsel, işlenen not kendiliğinden temizlenir; `defter:sosyal` becerisi | Yayınsız güncellemede plan canlı belgeye girer |
| Telefonda haber düğmesi (71.2.1) | Altta ortada; aşağı kaydırırken çekilir, durunca döner; sayfa sonu altında kalmaz | Yok |

## 33. Sürüm 72 ile gelenler: sade kart, sayfa sıralar

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Sade karar kartı | Öneri şıkkın adıyla aynıysa ayrı "Önerim" şeridi yok; şıklı kararda "Hayır" düğmesi yok (Yapma şıkkı var); hazır not çipleri "Hızlı not" altında | Yok |
| Rapor kümesi | `önce:` ile rapora bağlı kararlar raporun hemen ardında, ince sol çizgiyle; tekrar eden "Önce oku" kutusu yok | Yok |
| Sayfa sıralar | Öncelik, termin, başlanmış adım, görevde bağımlı sona, kısa önce, eski önce; görevler konuya göre kümelenir, konu alt başlığıyla | Yok |
| Kapalı görev grubu | Başlıkta "3 görev"; altında ilk üç görev küçük puntoyla, tıklanır | Yok |
| Öncelik etiketi | Yalnız "Acil" ve "Bu hafta" yazar; "Sonra" yazmaz | Yok |
| Önerilerle bitir | İki ve üstü önerili karar varsa listenin üstünde ince şerit; açınca her kararın seçilecek şıkkı, tek dokunuşla tamamlanır, Ctrl+Z geri alır | Yok |
| Görsel ekranı | Tek sıra ikon: indir, kopyasına çiz, ayrı aç, kapat; çizimde renk, kalınlık, silgi (dokunulan çizgi silinir), geri al, temizle, iğne. "Şimdi kaydet" yok (kendiliğinden kaydeder) | Yok |
| İndirme | Uzantısız görsel türünden uzantı alır; telefonda paylaşım menüsü ("Fotoğraflara kaydet"); kartta iki ve üstü görselde "hepsini indir" zip | Yok |
| Yeni görsel işareti | Ajanın gönderdiği, açılmamış görsel ve videoda "yeni" | Yok |
| Plan kipi | "Yayınladım" düğmesi (`oku` `yayinladim:` basar, ajan durumu `yayinda` yapar); akışta kesim kelime arasında, ince çizgiyle | Satır başına birkaç token |
| Haber mesajı | Not 400 harfe kadar tam gider; kesik not ajanı veritabanına yollar | Eksi |
| Görev kontrolü | `  kontrol: ...` satırı; bitti denince `oku` `KONTROL` basar, ajan doğrular, tutmazsa `=` ile yeniden açar | Satır başına birkaç token |
| Kaynak geri kurma | `ice-al SAYFA V CANLI`: canlı belgeyle son değişiklikler, işlendi kaydı ve taban gelir | Eksi |
| Grup kodu koruması | Aynı kod başka adla yazılırsa `tur` durur; ad değiştirmek `@ kod =Yeni ad` | Yok |
| Ek dosya deposu | Yeni görsel ve video `asset: true` ile yüklenir, `ekler`e adres ve `tur` yazılır; tam yayın gerekmez | Eksi |
| Kalem paleti (72.1) | Şeritte son kullanılan üç renk; "+" süzülen panel açar: 12 renk, üç kalınlık, fosforlu kalem (yarı saydam, kalın); seçim tarayıcıda hatırlanır | Yok |
| iPad ve altı mobil düzen (72.1) | 1024 px'e kadar, dokunmatik ekranda 1366 px'e kadar telefon düzeni; telefondan geniş ekranda içerik 760 px, alt paneller ortada | Yok |
| Raporda Hayır yok (72.1) | Rapor ve bilgi kartında yalnız Okudum, Soru sor, Açıklama iste | Yok |

## 34. Sürüm 73 ile gelenler: dosya türleri

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Ses kartta | mp3, wav, ogg ekler kartın içinde çalar; indirmeden dinlenir. Bir ses çalınca öteki durur; dinlerken şık seçmek sesi kesmez | Yok |
| Zaman notu | Ses ve videoda "+ zaman notu" o anki saniyeyi nota yazar: `[0:42] ...`; görüntüleyicide hız 0,75 ile 1,5 | Yok |
| Tablo | csv ve tsv (virgül, noktalı virgül, sekme kendiliğinden) tablo olarak açılır; Excel (xlsx, xls, ods) sayfa sayfa | Yok |
| Word, kod, veri | docx okunur metin; json, yaml, srt, vtt, fountain ve kod düz metin | Yok |
| 3D model | glb ve gltf döndürülüp yakınlaştırılır | Yok |
| Açılmayan görsel | HEIC ve TIFF kırık simge yerine adını ve nedenini yazar, indir önerir | Yok |
| Yükleme | Kişi ses, tablo, Word, metin ve 3D de yükleyebilir | Yok |
| Üreteç | Yayınlanmayan türde çevirme önerisi: Word PDF, Excel CSV, ses mp3, HEIC JPEG | Yok |
| Kütüphaneler | Word, Excel ve 3D kütüphanesi yalnız o dosya açılınca iner | Yok |
| İlk açılış (D204-D207) | Tek satırlık ipucu; ikinci açılıştan sonra amaç tek satır; öneri şeridi Bugün senden kutusunda; ayarlar menüde | Yok |

## 35. Sürüm 74 ile gelenler: uzun listede sade kart, ucuz sahne

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Kısa kart (D209) | 15'ten fazla açık madde varsa kartlar başlık satırı olarak gelir; dokununca yalnız o kart açılır. Odak kipinde ve bağlantıyla gelince kart tam açılır | Yok |
| Tek ayak düğmesi (D210) | Kartın altında yalnız Tamamla; Soru sor, Hayır, Açıklama iste ve Takıldım ⋯ menüsünde | Yok |
| Tek satır gerekçe (D211) | Gerekçe bir satır görünür; dokununca ya da Enter ile tamamı açılır | Yok |
| Sahne canlı (D217) | `sahne`, `sahne-ekle`, `sahne-sira` komutları canlı belge yazmasını basar; sahne metni ve sırası için tam yayın gerekmez | Tam yayın sayısı düşer |
| Kalıp yardımı (D218) | `G yardim Kalıplar`: tur kalıpları, `@renk` ve `once` örnekleri; beceri "yardımda yoksa kodu okuma, sor" der | Kod okuma azalır |
| Ölçüm bekçisi (D214) | `sinama/test-olcum.sh` sabit defterde düğüm, düğme, yükseklik ve süre eşiklerini denetler | Yok |

## 36. Sürüm 75 ile gelenler: bak, cevapla, gönder

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Özet şeridi | "Bugün senden" kaç karar, rapor, görev ve kaç dakika olduğunu tek satırda yazar; yanında "Sırayla cevapla" | Yok |
| Sırayla cevapla | Ekranda tek madde; önce okunacak ve karar verilecekler, görevler sonda. Telefonda ana düğme altta. "Atla" cevapsız geçer | Yok |
| Gönder ekranı | Sonda bütün cevaplar tek listede; "Değiştir" ile dönülür, "Ajana haber ver" ile gider | Yok |
| Satır listesi | Kısa kartta tür simgesi, iki satır başlık ve altında önerin ya da kullanıcının seçtiği | Yok |
| İki sütun | 1100 pikselden geniş masaüstünde liste solda, seçili kart sağda; j ve k gezdirir. Ayarlar, Kartlar'dan kapanır; kaynakta `"ayarlar": {"ikiSutun": false}` | Yok |
| Haber düğmesi | Gönderilecek cevap yokken susar, varken sayısını yazar | Yok |

## 37. Sürüm 76 ile gelenler: sade arayüz, karar günlüğü

Ekranda tek dolu düğme, üç yazı boyu, kutu yerine ince çizgi. Açıklama yazıları kalktı; gereken ⓘ simgesinin ya da Yardım'ın arkasında.

| Ne | Nasıl | Ajana maliyeti |
| --- | --- | --- |
| Alt çubuk | Artı (ajana yaz), Cevapla, Gönder. Gönder yalnız gidecek cevap varken görünür. Masaüstünde üst çubukta durur | Yok |
| Liste | Telefonda ve iPad'de her madde bir satırdır; dokununca tam ekranda açılır. Kırmızı nokta acil, turuncu nokta yeni ya da değişmiş. Dörtten çok görev varsa ilk üçü görünür | Yok |
| Tek madde | Üstte kapat, ileri, geri ve üç nokta; altta not çubuğu ve tek düğme. Düğmenin yazısı ne yapacağını söyler: Öneriyle (önerin seçilir), Tamam, Okudum, Yaptım ya da Atla | Yok |
| Üç nokta | Simge ve tek kelime: Soru sor, Sonra, Gerekçe, Bağlantı, Bunu sorma; görevde Takıldım. Madde numarası da burada. Ayrı "Açıkla" yok; Claude'a sorulabiliyorsa Soru sor sayfada cevap verir, yetmezse ajana gönderir | Yok |
| Menü | Ara, Toplu cevap, Yalnız acil, Dışa aktar, Yeni oturumda devam, Ayarlar, Yardım. Açık madde sınırı aşılınca "Eskileri arşivlet" eklenir | Yok |
| Bitti, karar günlüğü | Üstte ajanın henüz işlemediği cevaplar, altında ay ay eski kararlar: soru, cevap, ajanın yaptığı | Yok: ayrı `kararlar-<özet>.json` dosyasında, sayfanın içinde değil |
| Cevabını değiştir | Bitti'de satıra dokununca madde aynı ekranda, seçili cevabıyla açılır; Geri aç üç noktada | Yok |
| Önerilerle bitir | Alttan açılan liste: soru ve önerin; tek düğme hepsini kabul eder. Acil ve riskli maddeler girmez | Yok |
| Geri al | Her toplu ya da tek işlemden sonra altta aynı şerit | Yok |
| Kaydırma (telefon) | Satırı sağa çek: ana düğmenin işi (Öneriyle, Okudum, Yaptım, Tamam); acil ya da eksik maddede Aç. Sola çek: Sonra. İşin adı satırın altından çıkar; kısa çekiş hiçbir şey yapmaz. Madde, sahne ve görsel ekranında yana çekince yandaki gelir | Yok |
| Görsel (telefon) | Bakmak için açılır; çizmek için kalem düğmesine basılır. Yana çekince sıradaki görsel gelir | Yok |
| Yazarken (telefon) | Bütün yazı kutuları ekranın üst yarısına gelir; klavye üstlerini kapatmaz | Yok |
| Yarım form | Bir alan boşsa tamamlanmaz, sayfa boş alanı gösterir. Bütün alanlar boşsa düğme Öneriyle'dir | Yok |
| Arama | Önce maddeler, sonra sayfalar ve eski kararlar; şıklarda ve metinde de arar | Yok |
| Ajana yazdıkların | Kullanıcının açtığı istekler Açık sayısına girmez, listenin altında ayrı durur | Yok |
| Yeniden konuşalım | Eski kararın altındaki düğme, "Ajana yaz" kutusunu o kararla doldurur | Yok |
| Senaryo ve plan | Masaüstünde liste solda, seçilen sağda; telefonda satıra dokununca tam ekran. Altta ataş, not ve (planda) Onayla; sırayı değiştirmek ve Yayınladım üç noktada | Yok |

"Ajana haber ver" düğmesinin adı artık **Gönder** ve hiçbir zaman sormadan mesaj atmaz. Alttan iki yol açar: cevapları kopyala ya da Claude'a gönder. Mesajı hangi sohbetin karşılayacağını Claude seçer, sayfa bilemez; yeni sohbet açılabilir. Açık sohbete "defteri cevapladım" yazmak en kısa yoldur. Soru sor ve Takıldım yalnız deftere yazar. "Önerilenleri kabul et" kalktı; aynı işi "Önerilerle bitir" ve Toplu cevap yapar.

Eski kararlar kapalı gelir, çünkü defteri açabilen herkes onları okur. Bitti'deki "Ajandan iste" istek bırakır; ajan `~ kararGunlugu=true` ile açar.

"Nota yaz" diyen bir şık notsuz tamamlanırsa sayfa bir kez hatırlatır; ikinci basış geçer. Kaynakta şıkka `"not": true` yazmak da aynı işi görür.

Satır listesi istenmeyen defterde kaynağa `"kisaEsik": 15` yazılır: o sayıya kadar kartlar listede açık gelir.
