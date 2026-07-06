// Ortak slug yardımcıları — Türkçe karakter dönüşümü + doğrulama.
// Vitrin bu slug'ları URL query param'ı olarak kullanır; format tek yerden yönetilir.

const TR_MAP: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  I: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

// Vitrin query param'larıyla çakışamayacak rezerve slug'lar
// (CollectionClient: category / sort / q / gender / fiyat).
export const RESERVED_SLUGS = ["category", "sort", "q", "gender", "fiyat"];

export const SLUG_RE = /^[a-z0-9-]+$/;
export const SLUG_UNDERSCORE_RE = /^[a-z0-9_]+$/;

/** Türkçe karakterleri çevirip küçük-harf tire'li slug üretir. */
export function slugify(text: string, separator: "-" | "_" = "-"): string {
  const replaced = text.replace(/[çÇğĞıIİöÖşŞüÜ]/g, (ch) => TR_MAP[ch] ?? ch);
  const bad = separator === "-" ? /[^a-z0-9-]/g : /[^a-z0-9_]/g;
  return replaced
    .toLowerCase()
    .trim()
    .replace(/\s+/g, separator)
    .replace(bad, "")
    .replace(separator === "-" ? /-{2,}/g : /_{2,}/g, separator)
    .replace(separator === "-" ? /^-+|-+$/g : /^_+|_+$/g, "");
}

/** Benzersizlik çakışmasına karşı kısa rastgele ek. */
export function slugWithSuffix(slug: string): string {
  return `${slug}-${Math.random().toString(36).slice(2, 6)}`;
}
