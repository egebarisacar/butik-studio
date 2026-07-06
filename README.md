# Manavgat Butik Studio

Manavgat Butik vitrininin içerik ve tasarım yönetim arayüzü. Vite + React + TypeScript PWA; Vercel'de host edilir. iPhone'da "Ana Ekrana Ekle" ile standalone çalışır (640px altında üst bar + çekmece navigasyon).

Vitrin deposu: `manavgat-butik` (GitHub Pages, salt-okunur statik). Studio, vitrine dokunmaz — Supabase üzerinden yazar, vitrin rebuild'ını Edge Function ile tetikler.

> **Migration bağımlılığı:** ~~0018+0019 push bekliyor~~ **UYGULANDI (2026-07-06, `migration list --linked` 0001-0019 tam).** "Öne çıkan" + animasyon/hero yüksekliği/kart oranı kontrolleri artık kaydedilebilir. Kalan tek kurulum eksiği: `trigger-rebuild` Edge Function deploy'u ("Yayınla" o yüzden hata verir; aşağıdaki Sırlar bölümü).

## Modüller

| Sayfa                | Yetenekler                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pano                 | Ürün/kategori istatistikleri, içerik sağlık uyarıları (görselsiz/Shopier'siz/kategorisiz/stoksuz yayında ürün), son yayın zamanı, son işlemler (audit_log)                                                                                                                                              |
| Ürünler + Ürün Formu | 5 dilli ad/açıklama, fiyat/stok/durum/cinsiyet/kategori, **öne çıkan işareti (ana sayfa şeridi)**, **filtre seçeneği atama (renk/beden)**, görsel yükleme (WebP dönüşümü) + **sıralama okları/kapak rozeti**                                                                                            |
| Kategoriler          | CRUD; Türkçe karakter dönüşümlü otomatik slug                                                                                                                                                                                                                                                           |
| Filtreler            | Filtre + seçenek CRUD; rezerve slug koruması (category/sort/q/gender/fiyat)                                                                                                                                                                                                                             |
| Sıralama             | sort_options CRUD                                                                                                                                                                                                                                                                                       |
| İçerik               | site_content 5 dilli editör: yasal metinler + **duyuru çubuğu (announcement — vitrin üst bandı)**                                                                                                                                                                                                       |
| Mağaza               | store_settings (telefon/WhatsApp/adres/Instagram/Shopier URL)                                                                                                                                                                                                                                           |
| Tasarım              | Renkler+kontrast guard'ı, tipografi/yoğunluk, **animasyon aç/kapa + hero yüksekliği + kart görsel oranı**, bölüm düzeni (sıra/görünürlük/varyant/bg-fg + **renk swatch + kontrast uyarısı**), görseller (kaldırma dahil), preset'ler, geri-al (site_images dahil), **kaydedilmemiş değişiklik uyarısı** |
| Yayınla              | trigger-rebuild Edge Function (rate-limit'li)                                                                                                                                                                                                                                                           |

## Hızlı Başlangıç

```bash
cp .env.example .env.local
# .env.local içini doldur (aşağıya bak)
npm install
npm run dev          # http://localhost:5173 (port doluysa 5174)
```

> **Yerel ortam notu (Mac):** Bu makinede sistem Node yoktur; node/npm yalnız conda env `manavgat-butik` içindedir. Komutlardan önce `conda activate manavgat-butik` çalıştırın (vitrin reposuyla aynı env). `vite.config.ts` `@` → `src/` alias'ı tanımlıdır (`@types/node` ile); bu olmadan `@/...` import'ları çözülmez.

## Env Değişkenleri

| Değişken                 | Açıklama                                             |
| ------------------------ | ---------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase proje URL (Project Settings > API)          |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key                             |
| `VITE_APP_URL`           | Yerelde `http://localhost:5173`; üretimde Vercel URL |

Gerçek değerler `.env.local` dosyasına girer — git'e girmez.

## Vercel Deploy

1. Bu repoyu Vercel'e import et (Framework Preset: **Vite** otomatik algılanır; build `npm run build`, çıktı `dist/`).
2. Environment Variables'a üç değişkeni gir (`VITE_APP_URL` = Vercel'in verdiği URL).
3. Deploy. Güvenlik başlıkları (CSP, X-Frame-Options, HSTS vb.) ve **SPA rewrites** (`/urunler` gibi rotalarda sayfa yenileme 404 vermesin diye tüm yollar `index.html`'e düşer — 2026-07-06'da eklendi) `vercel.json`'dan otomatik uygulanır.

## App Olarak Kurulum (iPhone + Mac)

Studio bir PWA'dır: `manifest.webmanifest` (standalone) + service worker (`vite-plugin-pwa`, autoUpdate) + 192/512 ikonlar + iOS meta etiketleri hazırdır. Kurulum HTTPS ister — yani önce Vercel deploy, sonra:

- **iPhone:** Safari'de Vercel URL'sini aç → Paylaş → **Ana Ekrana Ekle**. Uygulama Safari çerçevesiz (standalone) açılır; oturum localStorage'da kalıcıdır (`mb-studio-auth`), her açılışta login gerekmez. Yeni deploy'lar service worker autoUpdate ile kendiliğinden gelir.
- **Mac:** Safari'de URL'yi aç → Dosya → **Dock'a Ekle** (veya Chrome'da adres çubuğundaki Yükle simgesi). Aynı standalone davranış.

> `localhost:5173` üzerinden "app olarak kurulum" yapılamaz; tarayıcıdan kullanım yerelde, app kurulumu yalnız canlı HTTPS adresinde çalışır.

## Supabase Edge Function Sırları

`trigger-rebuild` fonksiyonu için Supabase CLI ile:

```bash
supabase secrets set GITHUB_PAT=<fine-grained-pat>
supabase secrets set GITHUB_REPO=<kullanici/manavgat-butik>
supabase secrets set STUDIO_URL=https://butik-studio.vercel.app
supabase functions deploy trigger-rebuild
```

## Komutlar

| Komut            | Ne yapar            |
| ---------------- | ------------------- |
| `npm run dev`    | Geliştirme sunucusu |
| `npm run build`  | Üretim build        |
| `npm run lint`   | ESLint              |
| `npm run format` | Prettier            |

## CI

Push + PR'da otomatik: TypeScript derleme · ESLint · Prettier · npm audit (high+critical).
