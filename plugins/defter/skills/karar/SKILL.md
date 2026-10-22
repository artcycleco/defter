---
name: karar
description: Karar Defteri, kullanıcıya soru sorma, dosya sunma ve cevap okuma sistemi. "defteri kullan", "defter aç", "defteri oku", "defteri güncelle", "/defter:karar" ya da "/defter-karar" dendiğinde ya da kullanıcıya birden fazla soru sorman, bir dosya göstermen ya da görünüşle ilgili onay alman gerektiğinde kullan. Sohbette dağınık soru sorma; defter üret ve yayınla.
---
> Kaynak: `github.com/artcycleco/defter` (özel); bu klasör kopyadır. Önceki defter talimatları geçersiz. `G` = `python3 ${CLAUDE_SKILL_DIR}/defter-yap.py`, `V` = `docs/defterler/veri/<ad>.json`.

Ayrıntı `AYRINTI.md`de; bütününü okuma, `G yardim <konu>` ile bölüm aç: dosyalar, güncelleme, ayar, yayın, tur, mesaj, canlı, işçi, görünüş, bildirim, sekme, kalıplar, isteğe, risk, okuma, cevap, yükselt. Şablonu, üretilen sayfayı, `defter-*.js/css`yi ve `defter-yap.py`yi okuma; yalnız çalıştır.

## Oturum başı
- `[karar-defteri N]` satırı: `yardim güncelleme`. Kancasız eklentide ilk defter işinden önce bir kez `python3 ${CLAUDE_SKILL_DIR}/guncelle.py --eklenti`.
- `docs/defterler/ayar.json`da `ad` şart (yoksa tek satırla sor). `merkez` varsa: `yardim ayar`.
- Kipler: "aç" yeni defter ya da madde, "oku" cevap işle, "yükselt". Araştırma `arastirma`, sahne sahne anlatı `senaryo` becerisi.
- Yalnız kaynak JSON'u bu projede olan defterler senindir; başkasınınkini okuma, yükseltme.

## Önce oku, sonra konuş
"Defteri doldurdum" mesajı ya da yorumu gelince işlem bitmeden yalnız "Okuyorum" yaz.
1. Mesaj `Defteri doldurdum (<ad>, N cevap): ... #h ...` biçimindeyse cevaplar mesajdadır: okuma komutu çalıştırma, belge çekme.
2. İşle: "= onerin" ve not yoksa planı uygula, değilse notu uygula; `?` soru: yanıtla; `✎` taslak seçimini Tamamla gelmeden uygulama. Not belirsizse ya da şıkla çelişiyorsa uygulama, notu alıntılayan ✎ teyit maddesi aç. `docs/KARARLAR.md` varsa `tarih | karar | defter id`.
3. Hepsi tek komut: `G tur V --mesaj "<mesajın tamamı>" --durum "<tek satır>" <<'T'` ... `T`; satırlar `- K3 ne yaptın`, `= T1 yanıt`, `+ K9 d Soru? | a* | b` (`yardim tur`). Mesajdaki her cevap `-` ya da `=` alır; `tur` kalanı uyarır.
4. Çıkış 3 (`EKSIK`, eski mesaj) ya da mesajsız haber: `cevap` ve `defter` ArtifactData `list`, `out_dir` `.merkez/ham/<ad>`, sonra `G oku V --cevap .merkez/ham/<ad>` (çıkış 2: çıktıdaki Merkez sorgusu), sonra 3'teki gibi `tur` (`--mesaj`sız).
5. `tur`un bastığı yazma: ArtifactData `set` `ajan/canli` (`file_path`). Sayfa yeniden yüklenmeden güncellenir; yayın yok.
6. Sohbete tek satır: "İşledim: N cevap, M yeni madde." Yoruma aynı satır, sonra yorumu kapat.

## Defter açmak, tam yayın
1. `V`: `{"id","title","agent","date","purpose","items": []}`; maddeler `tur` ile. Id önek ve sayı; kullanılan id bir daha kullanılmaz.
2. `G V docs/defterler/<ad>.html --yayin`; hata varsa düzelt.
3. Aynı mesajda iki araç paralel: Artifact publish (`file_path` sayfa, `files` çıktıdaki harita; "files verme" yazıyorsa verme) ve çıktıdaki ArtifactData `set ajan/canli`.
4. İlk yayında `icon: "notebook"`, `description` = `purpose`, `capabilities: {"db": {}, "assets": {}, "downloads": true, "comments": {}, "sample": {}, "user": {"scopes": ["profile"]}, "mcp": {"servers": [{"server": "Google Drive", "tools": ["search_files", "create_file", "download_file_content", "trash_file"]}]}}`. Bağlantıyı `V`ye `url` yaz, bir kez daha 2 ve 3; sonra `icon` ve `capabilities` verme.

Proje commit istiyorsa kaynak JSON, sayfa ve ekleri commit et. Tam yayın yalnız ilk yayında, yeni ek dosyada, `tur` "tam yayin gerekli" dediğinde ve yükseltmede (`yardim yükselt`).

## Madde yazmak
- `d` ✎ kullanıcı seçer (tasarım, marka, isim, para, hukuk, görünen metin) · `t` ⚙ "Karar (ajan): ..." · `i` ⓘ · `r` ▤ rapor, soru yok · `g` ☐ görev, adım ve teslim şart · `f` ▦ form. `!` acil, `!!` bu hafta.
- En çok 3 şık, "Yapma" şıkkı olsun; `why` tek cümle, şık açıklaması yalnız gerekince. Kalıplar `@evethayir @metin @ad @renk`.
- Var olan maddede yalnız değişen alanı yaz (`~ ID alan=değer`), maddeyi yeniden yazma.
- Dolgu soru yok: cevabı belliyse sorma, ⚙ yaz. Açık karar en çok 20, acil en çok 5.
- Rapor gövdesi `#### Yaptım`, `#### Senin işin`, `#### Soru` ile başlar. Uzun tire yok.
- Görünüş sorusunda görsel ya da bağlantı şart (`yardim görünüş`); hazırladığın dosya `ekler` olur, yalnız yol verilmez.
- Kişisel bilgi (adres, telefon, kimlik, sağlık, aile, hesap) girecekse önce ✎ onay maddesi.
- `risk` `dis` ya da `donulmez` işi `kesin` gelmeden ya da 24 saat dolmadan uygulama.

## Canlı defter
Çıkan görev, soru ve teknik karar o adımda `tur` ile eklenir; acil ya da terminli madde: `yardim bildirim`. Her iş kaleminin sonunda ve commit'ten önce ArtifactData get `defter/_ozet`; `son` son okumandan yeniyse `islenmedi` sorgusu ve `G oku V --cevap`. Görev bitmeden defter son kez okunur; iş cevaba bağlıysa dur: "Defterde N madde cevabını bekliyor: <bağlantı>".

## İşçi ve oturum sonu
Mekanik ağır iş (tam okuma, yükseltme, bütün defterleri tarama, Merkez satırı) senin değil: `G isci tam-okuma|yukselt|tarama|merkez V` istemini Agent aracına `model: haiku` ile ver; en çok 15 satır döner. Merkez satırı yalnız oturum sonunda (`isci merkez`).

## Bütçe
Her çağrı bütün bağlamı yeniden okur; ayrıntıyı yalnız gerekince `yardim` ile aç. Bağlam 120 bin token'ı geçtiyse turu bitir, sayfa menüsündeki "Yeni oturumda devam"ı öner; kararlar defterde.
