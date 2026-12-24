# Defter: ayrıntılar

> SKILL.md'nin çekirdekte tutmadığı kurallar. Bütün dosyayı okuma; gereken bölümü aç:
> `python3 ${CLAUDE_SKILL_DIR}/defter-yap.py yardim <konu>` (ör. `yardim görünüş`). Konusuz çağrı bölüm listesini basar.

## Dosyalar yoksa
Beceri görünüyor ama `defter-yap.py` bulunamıyorsa eklenti eksik yüklenmiştir: kullanıcıya eklentiyi yeniden yüklemesini söyle (claude.ai: Customize → Plugins). Dışarıdan dosya indirme, repo kopyalama.

Akademik kaynak araştırmasının protokolü `${CLAUDE_SKILL_DIR}/ARASTIRMA-PROTOKOLU.md` (yalnız araştırma işinde, `arastirma` becerisi yoksa).

## Güncelleme
- Eklentinin yeni sürümü kullanıcının işidir: claude.ai'da yeni zip yüklenir, Claude Code'da eklenti kendi komutlarıyla güncellenir. Ajan dışarıdan kod indirmez, kendini güncellemez.
- Eski şablonla yayınlanmış bir defteri ilk dokunuşta "yükselt" (`yardim yükselt`).
- `goc` (oturum başı, yerel, ağ yok): eski kopya (`guncelle.py`, `merkez/`, eski şablon), eski indirme talimatlı beceri, `guncelle.py` kancası, ayardaki `merkez` için `ESKI` yazar; `--uygula` bunları temizler, eski kopyayı bu sürümle değiştirir (SKILL.md'de ad ve açıklama kalır). Eski şablonla yayınlanmış açık defterler `YUKSELT` olur; tam yayın kaynağa `sablon` yazar, sonra liste boşalır.
- Defter Merkezi 71'de kalktı ve geri gelmez. Kullanıcı Merkez isterse bu notu göster.

## Plan kipi
`senaryo.tur` `"plan"` ise Senaryo sekmesi sıralanabilir bir liste olur (sosyal medya, yayın takvimi, sıralı iş). Ayrıntı ve akış `sosyal` becerisinde.
- Sekme adı `senaryo.sekme`; `bolumler[].slotlar` sıraya bağlı tarih etiketi (satır taşınınca etiket yerinde kalır). Satırda `etiket`, `ozet`, `yanit`, `durum` (taslak, onay, hazir, yayinda); `sahne` komutu dördünü de yazar (`-` siler). Kullanıcının "Metni onayla"sı `oku`da `onay:` satırıyla gelir. Metin alanında sayaç ve Kopyala.
- Üreteç slot etiketinden yerel ISO tarih çıkarır (`bolumler[].tarihler`, yalnız sayfaya); `paylasim VERI P3` zamanlayıcı için metni (etiketlerle), tarihi ve görselleri JSON verir. Sayfada Liste ve Izgara görünümü, "Hepsini onayla".
- Film dışa aktarımları (Fountain, yazdırma), okuma modu, süre çizelgesi, karakterler ve üretim günlüğü bu kipte yok.
- `tur` canlı belgeye planı da yazar: sıra, özet ve yanıt yayınsız gider. Kapatılan notu sayfa kendisi temizler ve `temizlendi` diye işaretler; kalan görsel yeniden "işlenmedi" görünmez.

## Ayar
`docs/defterler/ayar.json`: `{"ad": "...", "eposta": "..."}`.
- `ad` şart: dosya yoksa ilk defterden önce tek satırla adını sor, yalnız `ad` ile yaz. Bilmediğin alanı yazma, boş bırakma.
- `eposta`: yalnız araştırmada (OpenAlex, Unpaywall iletişim adresi); başka yerde kullanılmaz.

## Yayın ve ince sayfa
Sayfa ince: maddeler sayfanın içinde; stil ve kod `defter-<özet>.css` ve `defter-<özet>.js` dosyalarında, adları içeriklerinin özeti.
- Tam yayın: `defter-yap.py VERI.json docs/defterler/<ad>.html --yayin`. İki satır basar: `yazildi` ve `yayin: files {...}` (yalnız son yayından beri yeni ya da değişen dosyalar; "files verme" yazıyorsa `files` alanını hiç verme, sunucudakiler kalır) ile `ajan/canli` yazması. Artifact publish ve ArtifactData `set` aynı mesajda paralel istenir.
- `--yayin` olmadan harita basılmaz; `--ayrinti` bütün uyarıları ve tam haritayı verir. Yerel durum `.merkez/<ad>/yayin.json`'dadır; başka makinede ya da yeni klonda harita yeniden tam basılır.
- İlk yayın: `icon: "notebook"`, `description` = `purpose`, `capabilities: {"db": {}, "assets": {}, "downloads": true, "comments": {}, "sample": {}, "user": {"scopes": ["profile"]}}`. Sonraki yayınlarda `url` ver; `icon` ve `capabilities` verme.
- Tam yayın gereken yerler: ilk yayın, yeni ek dosya, `tur` "tam yayin gerekli" dediğinde (canlı birikim 150 KB, yeni dosya, taban yok), yükseltme. Geri kalan her şey canlı belgeyle gider.
- Yeni bir oturumda yayın bir dosya için "okumadın" diye reddedilirse ve o dosyayı bu turda değiştirmediysen (kod dosyaları, eski ekler) haritadan çıkar, yeniden gönder; sunucudaki kalır.
- Sayfanın kendisi reddedilirse platformun verdiği canlı sürüme bak: fark yalnız senin değişikliğinse aynı yayını tekrar gönder; başka bir değişiklik varsa (başka oturum yayınlamış) kaynağına işle, sonra üret.
- Şablon 54'ten eski bir defteri ilk kez yükseltirken bir kez ilk yayındaki `capabilities`'i tam ver (yoksa "Bunu açıkla" ve ortak defter görünmez).

## Bildirim ve takvim
- Acil madde eklediysen ve `PushNotification` aracın varsa tek satır bildirim gönder.
- Terminli (`due`) madde açtıysan ve Google Takvim bağlayıcın varsa kullanıcının varsayılan takvimine etkinlik yaz (başlık `[Acil] ...` ya da `[Defter] ...`); 22.00 ile 08.00 arasına hatırlatma koyma.

## Görünüş
- Varyantlar `ekler`e: şık sırasıyla bir dosya bir varyant (`{"url": "ekler/<ad>/a.png", "ad": "A · Lacivert"}`); dört varyantı tek görselde gösterme. İkili önce/sonra: `"karsilastir": [{url, ad}, {url, ad}]`.
- `gorseller`: yalnız kullanıcının üzerine çizip iğneyle işaretleyeceği tek örnek görsel (`docs/defterler/ornek/`).
- Görsel yoksa resim üretmek zorunda değilsin: her varyantı küçük bir HTML sayfası olarak `ekler`e koy (sayfada açılır). Ekran görüntüsünü kendin açıp bakma; yalnız doğrulaman gerekiyorsa bak.

## Dosya, sekme, kaynakça
- `ekler`: `[{"url": "ekler/<ad>/rapor.pdf", "ad": "Rapor"}]`; tür uzantıdan. Sayfa açar: pdf, html, md, txt, görsel, video (mp4, webm), ses (mp3, wav, ogg; kartta çalar, "zaman notu" ile), tablo (csv), kod ve veri (json, yaml, srt, vtt, fountain). Yayınlanmayan tür (docx, xlsx, pptx, heic, m4a, glb) için üreteç çevirmeyi söyler: Word PDF ya da md, Excel CSV, ses mp3. `https://` adresi bağlantı ekidir. Dosyalar `docs/defterler/ekler/<ad>/`, `url` göreli. 15 MB'tan büyük dosya ayrı artifact olur, bağlantısı `ekler`e. Birden çok dosya tek zip: `{"url": "ekler/<ad>/paket", "tur": "paket", "dosyalar": [...], "zipAdi": "x.zip"}`.
- Okuma sayfaları: `"sayfalar": [{"id": "strateji", "ad": "Strateji", "body": "md"}]` sekme olur. Yalnız gerekeni aç: `"durum": "kapali"`, `"kosul": "ne zaman açılır"`, gerekirse `"m": "yüksek"`; kapalı sayfa "Diğer" altında listelenir, onu güncelleme. Koşul gelince `durum`u sil; `m` yüksekse önce tek ✎ maddeyle sor; başta onaylanan sayfa sormadan açılır.
- Kaynakça: `"kaynakca": [{baslik, yazar, yil, dergi, doi, url, grup, neden}]`.
- Yeni görsel ya da video için tam yayın gerekmez: Artifact publish `url` defter, `asset: true`, `file_path` dosya. Dönen adresi (`/_blob/<id>`) aynen `ekler`e `{"url": "/_blob/<id>", "ad": "...", "tur": "resim"}` (video `"video"`) olarak yaz, `tur` ile gönder; canlı belgeyle gider.
- Bir maddede iki ve üstü görsel varsa sayfa "hepsini indir" (zip) gösterir; telefonda tek görsel paylaşım menüsüyle kaydedilir.

## Kalıplar
- Metin onayı: şimdiki ve önerilen metin tablo ya da `> ` alıntı; şıklar "Böyle kalsın" ve "Değiştir (nota yaz)".
- Ad ya da isim: en çok 3 aday, her birinde `d`.
- Görev: `steps` `[{"go": "nereye", "do": "ne yap", "see": "ne görürsün", "keep": "takılırsa"}]`, `deliver` ne getireceği. Satın alma görevi kendiliğinden onay gerektirmez; ama kart, adres, kimlik isteme.
- Çoklu seçim: `"coklu": true`, `recv` liste olabilir, en çok 10 şık; why'a "İşaretlediğin kabul, işaretlemediğin ret".
- Kullanıcının bilmeyebileceği terim ya sade sözle yazılır ya da `"terimler": {"terim": "tek cümle"}`e girer.
- `tur` kalıpları: `+ K7 d @evethayir Soru?` (Evet, Hayır, Yapma); `+ K7 d @metin Başlık "şimdiki" -> "önerilen"`; `+ K7 d @ad Başlık? | Aday1 | Aday2 | Aday3`; `+ K7 d @renk Başlık? | Lacivert #1F3A5F* | Bordo #6B1F2A` (şıktaki `#kod` açıklamaya "Renk kodu" olarak girer, "Şimdiki renk kalsın" şıkkı eklenir).
- Okuma sırası JSON'da `"once": ["R1", "R2"]`; `tur`da `  önce: R1, R2`. Rapora bağlı kararlar raporun ardında tek küme olur.
- Senaryo dışa aktarımı: tam yayında üreteç `senaryo-<sürüm>.md`, `.fountain`, `-yazdir.html` ve `.json`'u ekler klasörüne yazar; PDF, yazdırma sayfasından tarayıcıyla alınır. Sahne metni ve sırası canlı belgeyle gider; dışa aktarım dosyaları yalnız tam yayında yenilenir.

## İsteğe bağlı alanlar
- `risk`: yalnız para, yayın, silme, sözleşme gibi dışa dönük ya da geri alınamayan işte (`dis | icerik | geri | donulmez`). Riskli ve acil madde sayfada şık seçmeden tamamlanmaz.
- `degisti`: yazma; sayfa son açılıştan beri değişen cümleyi ve şıkkı kendisi sarıyla işaretler. Yalnız cümlede görünmeyen değişiklik için (şık silindi gibi) tek satır.
- `sure`: Bugün kartı için tahmini dakika (yalnız görev ya da uzun okumada; yoksa sayfa kendisi tahmin eder). `yerine`: eski kararı değiştiren madde. `daci`: `{"karar": "kullanıcı", "danis": "...", "haber": "..."}`. `sonuc`: kapanan kararın sonucu. `due`: termin. `onay`: bitince teyidi gereken kişi.
- Defter düzeyinde: `"silinmez": true` (tez gibi; madde arşive geçer), `"sinir": 30` (kullanıcı onaylarsa), `"renk"`, `"butce"` (yalnız biliyorsan; tahmin uydurma).

## Risk ve kişisel bilgi
- `risk` `dis` ya da `donulmez` olan işi `kesin` gelmeden ya da 24 saat dolmadan uygulama (sayfada taslak süresi). Riskli ve acil madde sayfada şık seçmeden tamamlanmaz.
- Kişisel bilgi (adres, telefon, kimlik, sağlık, aile, hesap, gerçek kişinin tam adı) deftere ya da metne girecekse önce ✎ onay maddesi aç; onay gelmeden yazma.
- Satın alma görevi kendiliğinden onay gerektirmez; kart, adres, kimlik isteme.

## Madde alanları (JSON)
`ekle VERI.json -` ile JSON yazılacaksa: `id, priority, type, title, why`; türe göre `options, rec, recv, body, steps, deliver, ekler`.
- Şık `{"v": "a", "t": "kısa ad", "d": "ne demek (en çok iki cümle)", "m": "yok | düşük | orta | yüksek"}`; `rec` önerinin cümlesi, `recv` önerilen `v`. `m` yalnız token harcayan şıkta.
- Form `{"type": "form", "alanlar": [{"id": "K1", "soru": "...", "options": [...], "recv": "a"}]}`; karşılaştırma `"tablo": {"olcutler": [...], "satirlar": {"a": [...]}}`; koşul `"kosul": {"madde": "K3", "sik": "a"}`. Ayrıntı `KULLANIM.md` §4 ve §31.

## Biçim
Komut ve yol için özel alan yok; sayfa kendisi tanır. Komutu kod bloğuna ya da `` `git pull` `` gibi satır içine yaz: çerçeveli, renkli, "Kopyala" düğmeli kutu olur; altında kullanıcının çıktıyı yapıştırdığı alan çıkar. Yolu `` `docs/defterler/` `` gibi yaz (proje köküne göre ya da `C:\...`): tıklanınca kopyala, GitHub'da aç, Gezgin'de aç menüsü çıkar.
Boş satır paragraf, `**kalın**`, `- ` ve `1. ` liste, `> ` alıntı, `#### ` ara başlık, `| a | b |` tablo, kod bloğu. Uzun tire yok. Birine gönderilecek mesaj ```` ```mesaj Site ajanına ```` bloğunda. Kural: `${CLAUDE_SKILL_DIR}/YAZIM-KURALI.md`.

## Haber mesajı ve okuma
Sayfa "Ajana haber ver" ve "Cevapları kopyala" ile tek satır yollar:
`Defteri doldurdum (<id>, N cevap): K1 ✓ Belgesel, not: kısa · K2 ✓ b · T1 ? adım 3: kredi bitti · R4 okundu #h K1=5465b825 ...`
Durum `✓` tamam, `?` soru, `✎` taslak not, `✗` ret. Notlar kırpılır; sığmazsa `+N cevap daha (oku ile)`. `#h` bloğu her cevabın 8 haneli özetidir ve hep tamdır.

#### Gelen kutusu
- Doğruluk ölçütü özettir, zaman damgası değil: kaynak JSON'da `islendi: {id: özet}`. `oku` bir cevabı yalnız özeti haritadakinden farklıysa basar; `kapat`, `yanitla`, `tur` ve görülen taslak haritayı günceller.
- `oku --mesaj` mesajdaki cevapları basar (belge çekmeden). Kırpılmış ya da eksik cevap varsa `EKSIK ID`, çıkış 3: tam liste al.
- `--cevap KLASOR`: `cevap` ve `defter` koleksiyonlarının `out_dir`'i. Sorgu sabit: `query where [["islenmedi","==",true]]`. `oku` "sonraki okuma: list" derse (islenmedi alanı olmayan eski belge bekliyor) tam `list` yap.
- `--mesaj` ya da `--tetik` varken işlenecek cevap yoksa `SIFIR`, çıkış 3: tam liste al, `oku`yu mesajsız yeniden çalıştır. Aynı mesaj ikinci kez gelirse "hepsi islendi", çıkış 0.
- Eski sayfanın (sürüm 56) özetsiz mesajı: `ESKI MESAJ`, tam liste yolu. 70 öncesi defterde ilk okumada `list` yapılır; `oku` kapalı maddelerin cevaplarını işlenmiş sayar ve haritaya yazar.
- `--kuru`: hiçbir şey yazmaz (tarama işçisi için).

#### Satırlar
- `YENI` ilk kez, `BEKLIYOR` önceki okumada da basılmış, işlenmemiş cevap. `OKUNDU`: notsuz rapor ve bilgi kendiliğinden kapandı.
- `TASLAK`: Tamamla'ya basılmadan yazılan not ya da seçim. Soruysa yanıtla, istekse yap; seçimi Tamamla gelmeden uygulama. Görülen taslak değişmedikçe bir daha basılmaz.
- `DEGISTI`: işlendikten sonra değişen cevap; yeniden işle, `- ID` ile kapat.
- `UYARI`: maddesi kaynakta olmayan cevap; kaynak canlı defterden eski. Canlı sayfayı Artifact read ile al, kaynağa işle, sonra üret.
- `SAHNE`, `SIRA`: senaryo sayfasından; `senaryo` becerisindeki tabloya göre.
- `defter` koleksiyonunda kullanıcının eklediği `UG-` maddeleri (`SENDEN`) ve eski şablonların cevapları durur. `.merkez/` okuma önbelleğidir, git'e girmez.
- "Defteri doldurdum" yorumuyla gelen okumada: ArtifactComments `{"action": "reply", "url": <defter>, "thread_id": <yorum mesajındaki>, "text": "tek satır"}`, sonra aynı url ve thread_id ile `{"action": "resolve"}`.
- Hemen gelen mesajlar: yorum zincirine kısa yanıt, sonra `= ID yanıt` ile maddeye işle.

## Tur dilbilgisi
`defter-yap.py tur VERI.json [--durum "tek satır"] <<'T'` ... `T` (ya da dosya). Hepsi ya da hiçbiri: hatalı satır varsa hiçbir şey yazılmaz. Çıktı tek satır (eklenen, kapanan, yanıtlanan, değişen ve `ajan/canli` yazması); uyarı varsa ikinci satır.

| Satır | Ne |
| --- | --- |
| `+ K5 d Başlık? \| Şık1* \| Şık2 \| Yapma` | Yeni ya da yeniden yazılan madde; `*` önerilen; `Şık :: açıklama` şıkka `d` |
| `+ K5 d! ...`, `+ K5 d!! ...` | `!` acil (1), `!!` bu hafta (2); işaretsiz sonra (3) |
| `+ K6 ✎ ?K5=b,c Başlık` | Koşullu madde: K5'te b ya da c seçilirse görünür |
| `+ K7 d @metin Başlık "şimdiki" -> "önerilen"` | Kalıp; ayrıca `@evethayir`, `@ad` (en çok üç aday), `@renk` |
| `  ? neden cümlesi` | `why` |
| `  - adım => görülen`, `  => teslim` | Görev adımı ve `deliver` |
| `  > satır` | Rapor ve bilgi gövdesi (`body`), satır satır |
| `  K8 Soru? \| a* \| b` | Form (`f`) alanı; her alan ayrı karar gibi işlenir |
| `  ölçüt: Fiyat, Hız` ve `  Vercel* \| 20 $ \| hızlı` | Karşılaştırma tablosu; satır şıkkı seçer |
| `- K3 kısa not` | Kapat (karar kaydına `y`, haritaya özet) |
| `= T1 yanıt` | Açık maddedeki soruya yanıt; madde açık kalır |
| `~ K4 alan=değer` | Alan değiştir (JSON ya da düz metin; `-` siler) |
| `~ url=https://...` | Defterin kendi alanı (`url`, `title`, `subtitle`) |
| `@ kod Kod ve yayın [kod]` | Konu grubu: alttaki `+` maddeleri bu gruba girer; `@ -` gruplamayı bitirir. İkon: genel, donanim, kod, yayin, test, tasarim, belge, para, arastirma, takvim, film, hukuk. Yalnız iki ya da daha çok konu varsa grupla |
| `  önce: R1, R2` | Okuma sırası: bu madde onlardan sonra gelir; rapora bağlı kararlar raporun hemen ardında tek küme olur |
| `  kontrol: ne bakılır` | Görevde: kullanıcı bitti deyince ajanın doğrulayacağı şey (depo arşivli mi, sürüm kaç); `oku` `KONTROL` satırı basar |
| `@ kod =Yeni ad` | Var olan grubun adını değiştirir; `=` olmadan başka adla yazılan aynı kod hata verir |

Sayfada görevler en üstte kendi grubunda, kapalı başlar ("7 görev" ve altında ilk üç görev küçük puntoyla); grup içinde önce okunacaklar, sonra kararlar, sonra bilgi. Sırayı sayfa kurar (öncelik, termin, başlanmış, görevde bağımlı sona, kısa önce); ajan sıra yazmaz. Tür harfleri: `d` ✎, `t` ⚙, `i` ⓘ, `r` ▤, `g` ☐, `f` ▦ (sembol de olur). Kalıplarda "Yapma" şıkkı (`yapma: true`) hep vardır ve üç şık sınırına sayılmaz. Kapanan maddenin koşulunu tutmayan çocukları `gereksiz` kapanır; notsuz tamamlanan rapor ve bilgi `okundu` kapanır. Açık karar 20'yi geçerse uyarı: dolgu soruyu sil, ⚙ ile kendin ver. Kapanmış id yeniden kullanılamaz.

## Canlı belge
`tur` her çağrıda `.merkez/<ad>/canli.json`'ı hazırlar; ajan onu ArtifactData `set`, collection `ajan`, doc_id `canli` ile yazar (yalnız ajan yazar).
- İçerik: `taban` (son tam yayındaki maddelerin özeti; sayfada `D.taban`), `surum`, `at`, `items` (tabana göre yeni ya da değişen maddelerin tamamı, birikimli), `sil` (tabandan sonra kapananlar), `islendi` haritası, `rozet` (`durum`, `bekleyen`, `at`).
- `kararlar`: Bitti'deki karar günlüğüne son dosyadan sonra eklenenler. Eski kararlar `ekler/<ad>/kararlar-<özet>.json` dosyasında gider (haritada görürsen aynen ver; sen yazma, açma). Günlük kapalı gelir; kullanıcı ister ya da "Eski kararlar Bitti'de görünsün" maddesi gelirse `~ kararGunlugu=true` ve tam yayın (kapatmak `=false`). Haritada `null` yazan dosyayı aynen `null` ver.
- Sayfa belgeyi dinler, yeniden yüklenmeden uygular, yazılan metne dokunmaz; taban tutmazsa yok sayar.
- Tam yayın (`uret`) tabanı ve birikimi sıfırlar. Birikim 150 KB'ı geçerse, yeni ek dosya varsa ya da taban yoksa (defter 70 ile yayınlanmadıysa) `tur` "tam yayin gerekli" der.

## İşçi
Mekanik ağır iş ana ajanın bağlamını şişirmesin: `defter-yap.py isci <iş> [VERI.json]` küçük model için hazır istem basar. İstemi Agent aracına `model: haiku` ile ver; işçi araçları sırayla çağırır, en çok 15 satır döner, karar vermez.

| İş | Ne zaman |
| --- | --- |
| `tam-okuma` | `EKSIK`, `SIFIR` ya da ilk 70 okuması; çok belge |
| `yukselt` | Eski sürüm defteri 70'e taşımak |
| `tarama` | Bütün defterlerde işlenmemiş cevap var mı; `--kuru` okur, hiçbir şey yazmaz |

## Cevap alanları
Hepsi `oku` çıktısında yazılı; belgeyi ayrıca açma.
- `sinif` (onay, ret, soru, serbest, gereksiz): onay ve ret kısa işlenir, soru ve serbest notu dikkatle oku. `ret` Hayır nedeni; `ret: "Başka öner"` gelirse aynı id ile iki yeni şık sun.
- `gereksiz: true`: kararı kendin ver, ⚙ bildir, bu türü bir daha sorma. `gerekce`: karar kaydına aynen.
- `notlar`: dosyalara ve görseldeki iğnelere yazılmış notlar (`[{ad, tur, not}]`), her biri o yere dair. `bekledi`: kaç saat bekledi.
- `cikti [komut]`: Kullanıcının komut kutusunun altına yapıştırdığı çıktı (son satırlar); ekran görüntüsü isteme, buradan oku.
- Kullanıcının yükledikleri: png, jpg, webp, avif (sayfa JPEG'e çevirir; heic yalnız tarayıcı açabiliyorsa), gif, video, ses, PDF, csv, tsv, xlsx, docx, txt, md, json, srt, vtt, fountain, glb. Kayıtta `tur` ve uzantı `uz` durur; kodda arama.
- `ortak sahip | arkadas`: deftere birden çok kişi yazdı; sahibin sözü geçer, arkadaşın notu bilgi (çelişirse ✎ teyit sor).
- Rapora gelen not geri bildirimdir; kararı değiştirecekse ayrı ✎ madde açılır.

## Yükselt ve güncelle
- Yükselt: kaynak JSON aynı; önce tam okuma (`list`, cevap kaybolmasın), sonra `uret --yayin`, aynı bağlantıya publish; publish geçince `ajan/canli` yazması (yükseltmede paralel gönderme). Publish "canlı sürümü görmedin" diye reddedilirse canlı sayfa kaynağından yenidir: dur, canlıyı kaynağa al ya da defteri sahibi ajana bırak. Mekanik iş: `isci yukselt VERI.json` (haiku). İlk ince yayında platform eski kalın sayfayı bir kez geri verir; bu bir kezlik bedeldir.
- Sürüm 70'e ilk yükseltmede taban yoktur; `tur` tam yayın ister. Şablon 54'ten eskiyse ilk yayında `capabilities` tam verilir (`yardim yayın`).
- Başka oturumun defterini yükseltirken kaynak canlı sayfadan eski olabilir: `oku` UYARI verirse önce canlıyı al.
- Kaynak JSON yoksa (sohbet ortamı, başka oturumun defteri): canlı sayfayı Artifact read ile kaydet, ArtifactData get `ajan/canli` (`out_dir`), sonra `defter-yap.py ice-al SAYFA.html docs/defterler/veri/<ad>.json <canli dosyası>`: maddeler, sonraki değişiklikler ve işlendi kaydı kaynağa gelir, taban kurulur; işlenmiş cevaplar yeniden gelmez, ilk tur tam yayın istemez. Sayfa maddeleri ayrı `veri.json`'da tutuyorsa (şablon 50 ve öncesi) o dosyayı oku; kaynak odur.
- Kapanmış defter: kaynağa `"kapandi": "YYYY-AA-GG"`; kanca onu bildirmez, yükseltilmez.
- Güncelle: yeni sürümü kullanıcı eklenti olarak yükler; sen dışarıdan dosya indirmezsin. Sonra SKILL.md'yi yeniden oku.

## Bütçe
| İş | Ne okursun | Yaklaşık |
| --- | --- | --- |
| Beceri | SKILL.md, oturumda bir kez | 1,5 bin token |
| Bir ayrıntı bölümü | `yardim <konu>` çıktısı | 300 ile 900 |
| Okuma turu | Haber mesajı ve `oku` çıktısı | cevap başına ~100 |
| Tur | `tur` çıktısı | tek satır |
| Yeni oturumda ilk yayın | Platformun geri verdiği ince sayfa | 2 ile 10 bin |

- Her API çağrısı bütün bağlamı yeniden okur: büyük bağlamda (200 bin üstü) cevabı yeni bir oturumda okumak daha ucuzdur; kararlar defterde durur.
- Ara turlarda yayın yok: canlı belge yeter. Tam yayın yalnız gerekince.
- Yükseltme, tam okuma ve tarama işçiye (`yardim işçi`); karar ve metin işini kendin yap.
