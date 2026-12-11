# Kurulum: Karar Defteri

Eklentide üç beceri var: `karar` (Karar Defteri), `arastirma` (Araştırma Defteri) ve `senaryo` (Senaryo Defteri). Üçü aynı sayfayı ve aynı üreteci kullanır; üreteç ve sayfa `karar` becerisindedir. Bu yüzden eklenti hep bütün olarak kurulur.

## 1. claude.ai hesabına (bir kez, her yerde geçerli)

1. claude.ai'da **Customize → Plugins** sayfasını aç.
2. Eklentiyi ekle: ya bu repoyu pazar olarak ekleyip **Defter**'i kur, ya da eklenti zip'ini yükle.
3. **Customize → Skills**'te `karar`, `arastirma` ve `senaryo` açık olsun. Elle yüklenmiş eski bir `defter` becerisi varsa kaldır; iki kopya yan yana durmasın.
4. Ayarlarda kod çalıştırma açık olsun; beceriler onsuz çalışmaz.

Hesaba eklenen eklenti telefon, masaüstü, Cowork ve Claude Code (aynı hesapla giriş yapınca, bulut oturumları dahil) için geçerlidir.

## 2. Claude Code'a elle

Hesap eklentisi Claude Code'a kendiliğinden iner. Elle kurmak gerekirse Claude Code'un eklenti belgelerindeki yolla bu repoyu pazar olarak ekleyip `defter` eklentisini kur.

## 3. Claude Science

Science'ta **Settings → Skills** içinden eklentinin becerilerini yükle. **Settings → Credentials** içine OpenAlex, Semantic Scholar ve CORE anahtarlarını gir; anahtar başka hiçbir yere yazılmaz: defter, repo, sohbet. İletişim adresi olarak `ayar.json`'daki e-posta kullanılır (OpenAlex, Unpaywall).

Science'taki ajan aday kaynakları kullanıcının isteğiyle Drive'da `Araştırma/aday` klasörüne `aday-kaynaklar.json` olarak bırakabilir; Araştırma Defteri'nin ajanı bunu okur, kartları açar.

## Yeni defter açmak

| Ne | Ajana söyle |
| --- | --- |
| Karar defteri | "defter aç" |
| Araştırma defteri | "araştırma defteri aç"; iskelet `arastirma/ornek-arastirma.json` |
| Senaryo defteri | "senaryo defteri aç"; iskelet `senaryo/ornek-senaryo.json` |
| Cevapları işlet | "defteri oku" |
| Eski defteri yeni şablona taşı | "defteri yükselt" |

Defter ilk yayından sonra bağlantısını kaynak JSON'a `url` olarak yazar.

## Güncelleme

Yeni sürüm çıkınca hesaptaki eklentiyi yeni zip'le yenile (ya da pazardan güncelle). Defter kendini güncellemez, dışarıdan dosya indirmez.

## Bakım (yalnız bu repoda)

Şablon ya da kural değişince zip'ler yeniden üretilir: `python3 kur/paketle.py`. `ARASTIRMA-PROTOKOLU.md` tek kaynaktır: `karar/` içindeki düzenlenir, `paketle.py` onu `arastirma/` içine eşitler. Sınamalar `sinama/` klasöründedir.
