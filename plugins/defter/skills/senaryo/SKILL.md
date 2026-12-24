---
name: senaryo
description: Senaryo Defteri; film, video, animasyon, sergi kurgusu ya da sahne sahne ilerleyen bir anlatının senaryosunu kullanıcıyla birlikte geliştirmek için. "senaryo defteri", "senaryo yaz", "senaryoyu geliştir", "sahne", "storyboard", "/defter:senaryo" ya da "/defter-senaryo" dendiğinde kullan. Sayfa ve üreteç `karar` becerisi (projede `defter-karar`)nden gelir; bu beceri senaryonun yapısını ve kurallarını verir.
---
> Kaynak: `github.com/artcycleco/defter` (açık repo), `plugins/defter/skills/senaryo/`. Komut: eklentide `/defter:senaryo`, projeye kopyalanmışsa `/defter-senaryo`.

Senaryo defteri bir karar defteridir: açmak, yayın, okuma ve `tur` `karar` becerisi (projede `defter-karar`)nin akışıdır. O beceri bu oturumda yüklü değilse Skill aracıyla `defter`i yükle; dosyasını `cat` ile okuma. Üreteç `G` = `defter-yap.py` (defter becerisinin klasöründe ya da projede `scripts/defter-yap.py`). İskelet: `${CLAUDE_SKILL_DIR}/ornek-senaryo.json`.

Kaynakta `"senaryo"` alanı senaryonun kendisidir; üreteç ondan **Senaryo** sekmesi ve `senaryo-<sürüm>.md`, `.fountain`, `-yazdir.html`, `.json` (sürüm karşılaştırma) üretir. Senaryoyu bir kez, sahne sahne yazarsın; tam metni hiçbir turda yeniden yazmaz ve okumazsın.

## Yapı
```json
{"ad": "...", "surum": "0.1", "tarih": "2026-10-12", "bilgi": {"Süre": "60 ile 90 saniye"}, "logline": "Tek cümle", "ana_fikir": "Bir paragraf", "hedef_sure": 90,
 "bolumler": [{"ad": "Bölüm 1", "zaman": "0:00 ile 0:30", "sahneler": [{"id": "S1", "ad": "Mağara", "sure": 8, "kimler": ["Sanatçı"],
   "alanlar": {"Görüntü": "...", "Ses": "...", "Prompt": "cave wall, 35mm"}, "kareler": [{"url": "ekler/<id>/s1-a.png", "ad": "Kare 1"}], "bagli": ["O3"]}]}],
 "karakterler": [{"ad": "Sanatçı", "rol": "ana", "gorunus": "...", "motivasyon": "...", "ses": "...", "not": "..."}],
 "gunluk": [{"surum": "0.1", "tarih": "2026-10-12", "ne": "İlk taslak"}]}
```
- Sahne id'si `S` ve sayı; karar maddeleri başka önekle (`O1`). Sahne alan adları her sahnede aynı (Görüntü, Ses, Işık, Kadraj, Not).
- `bagli`: sahnenin bağlı olduğu madde; sayfa "Bağlı karar" ve "Açık sorular" tablosunu kurar. Metindeki `[O3]` tıklanır.
- `sure` saniye; sayfa toplamı `hedef_sure` ile karşılaştırır. Adında "Prompt" geçen alan kopyalanır kutu olur, Fountain'de not.
- `kareler` senin storyboard karen; `uretim` sahne başına `{arac, prompt, deneme, secim, at}`, kapalı "Üretim günlüğü" sayfası kendiliğinden çıkar.

## Komutlar
```bash
G sahne VERI.json --toplu - <<'T'        # bir turdaki bütün sahne değişiklikleri tek çağrıda
S3 sure 25
S4 kimler Ali,Deniz
S5 not Daha karanlık
S2 kare ekler/x/s2.png|Başlangıç
S4 Görüntü Gece, modern bir oda
T
G sahne VERI.json S4 Görüntü "..."          # tek alan ("-" siler); ad, bagli, sure, kimler, kare da olur
G sahne-ekle VERI.json 2 S11 "Ad" --sonra S7
G sahne-sira VERI.json "S1,S2|S4,S3"        # | bölüm ayırır
G surum VERI.json 0.2 "O2 ve O3 cevaplarıyla"
G uretim VERI.json S4 "Runway" "slow pan" 3 "en akıcı"
G goster VERI.json S4
```

## Akış
1. **Aç:** iskeletten; logline, bölümler, kısa sahneler; açık kararlar `tur` ile ✎ madde, `why`'da etkilediği sahne.
2. **Cevap gelince:** kararı sahnelere `sahne --toplu` ile işle; maddeleri tek `tur` ile kapat; turdaki bütün cevaplar için bir kez `surum`. Ayrı rapor yazma; değişikliği `surum` cümlesi söyler.
3. **`oku` satırları:**

| Satır | Ne yaparsın |
| --- | --- |
| `SAHNE S4 -> not: ...` | `goster S4`, `sahne` ile değiştir, `tur`da `- SN-S4 ne yaptın` |
| `... sure: 12 sn (kaynakta 8)`, `kimler: ...` | Satırdaki değeri `sahne --toplu`ya ekle |
| `... kare ... [asset a9] \| iğne 1: ...` | Görmen gerekirse Artifact read `path` = asset id; notu uygula |
| `... uretim: N kayit kaynaga islendi` | Hiçbir şey |
| `SIRA önerilen sahne sırası` | Uygunsa satırdaki `sahne-sira`; değilse ✎ madde |

4. **Görsel:** kare ve storyboard `sahne S4 kare` ya da maddenin `ekler`i; görünüş kararı `G yardim görünüş` kuralıyla. Sahne komutları canlı belge yazmasını basar; sahne metni ve sırası için tam yayın yok. Yeni kare dosyası: dosya deposu (`G yardim dosya`) ya da tam yayın.

## Kurallar
- Tam metni maddeye, rapora ya da sohbete kopyalama; Senaryo sekmesi ve md dosyası taşır.
- Genel karar (süre, dil, format, müzik gibi) `bilgi`ye, sahneye ait karar sahnenin alanına işlenir. Dışa aktarımlar `bilgi`yi ve alınan kararları da taşır; son çıktı istenirse üretecin md ya da Fountain dosyasını ver, ayrıca yazma.
- Telif ve izin gerektiren şey (şarkı, alıntı, gerçek kişi) ✎ madde olur, `risk: "dis"`; hukuki görüş verme. Kişisel bilgi ve gerçek kişiler için defterin onay kuralı (`G yardim risk`).
- Değişiklikler ve Üretim günlüğü sayfaları kapalı durur; okuma modu, karşılaştırma, Fountain ve PDF sayfanın işidir.
