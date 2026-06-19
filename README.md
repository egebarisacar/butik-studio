# Manavgat Butik Studio

Manavgat Butik vitrininin içerik ve tasarım yönetim arayüzü. Vite + React + TypeScript PWA; Vercel'de host edilir. iPhone'da "Ana Ekrana Ekle" ile standalone çalışır.

Vitrin deposu: `manavgat-butik` (GitHub Pages, salt-okunur statik). Studio, vitrine dokunmaz — Supabase üzerinden yazar, vitrin rebuild'ını Edge Function ile tetikler.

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

1. Bu repoyu Vercel'e import et.
2. Environment Variables'a üç değişkeni gir (`VITE_APP_URL` = Vercel'in verdiği URL).
3. Deploy.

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
