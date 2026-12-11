# Karar Defteri

Claude sana sohbette dağınık soru sormaz; soruları, kendi verdiği teknik kararları, raporları ve senin yapacağın işleri tek bir sayfada toplar. Sayfa claude.ai'da özel bir artifact olarak yayınlanır. Sen şıkkı işaretlersin ya da not yazarsın; Claude cevabını sayfanın veritabanından okur ve işine devam eder.

*A decision notebook for Claude: instead of scattering questions across the chat, Claude collects its questions, technical decisions, reports and your to-dos on one page, published as a private claude.ai artifact. You answer by ticking an option or writing a note; Claude reads your answers from the page's database. The interface and the rules are in Turkish for now.*

#### İçinde ne var

| Komut | Ne yapar |
| --- | --- |
| `/defter:karar` | Karar defteri: soru, dosya sunumu, cevap okuma |
| `/defter:arastirma` | Araştırma defteri: tez ve akademik kaynak taraması için silinmez defter |
| `/defter:senaryo` | Senaryo defteri: film ya da sahne sahne ilerleyen bir anlatı; senaryo sekmesi, sürümler, md dışa aktarım |

Komutlara gerek yok: "defter aç", "defteri oku" demen yeter, beceri kendiliğinden devreye girer.

#### Kurulum

| Nerede | Nasıl |
| --- | --- |
| claude.ai, Claude uygulaması, Cowork | Customize → Plugins sayfasında eklentiyi ekle: ya bu repoyu pazar olarak ekleyip Defter'i kur ya da eklenti zip'ini yükle. Bir kez yapılır; telefon, masaüstü ve Claude Code bulut oturumları hesaptan alır |
| Claude Code (bilgisayar) | Aynı hesapla giriş yaptıysan eklenti hesaptan gelir. Elle kurmak için Claude Code'un eklenti belgelerindeki yolla bu repoyu pazar olarak ekle |

Ayrıntı: `KURULUM.md`.

#### İlk kullanım

Claude'a "defter aç" de. İlk seferde adını sorar ve `docs/defterler/ayar.json` dosyasına yazar:

```json
{"ad": "Adın", "eposta": ""}
```

#### Veri

Cevaplar yalnız defter sayfasının kendi veritabanında durur. Araştırma defteri (`/defter:arastirma`) kaynak ararken akademik dizinlere arama sorgusu gönderir: OpenAlex, Crossref, Unpaywall, Semantic Scholar, CORE; `ayar.json`'a e-posta yazdıysan OpenAlex ve Unpaywall'a iletişim adresi olarak gider. Bunların dışında hiçbir yere veri gitmez. Defter dışarıdan kod indirmez, kendini güncellemez.

*Data: answers stay in the notebook artifact's own database. The research skill sends search queries (and, if set, the user's contact e-mail) to OpenAlex, Crossref, Unpaywall, Semantic Scholar and CORE. Nothing else leaves the platform. The plugin downloads no code and does not update itself.*

#### Lisans

MIT. Artcycle LABS & @gurugurs.
