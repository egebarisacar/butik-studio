import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Upload, Trash2, ArrowLeft, ChevronUp, ChevronDown } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import { slugify, slugWithSuffix } from "@/lib/slug";
import * as S from "@/lib/styles";
import type { Product, ProductStatus, Gender, Category, Filter } from "@/types";

const LOCALES = ["tr", "en", "de", "ru", "uk"] as const;
const LOCALE_LABEL: Record<string, string> = {
  tr: "Turkce",
  en: "English",
  de: "Deutsch",
  ru: "Русский",
  uk: "Українська",
};

// jsonb içerik: yalnız bilinen locale anahtarları, string, üst sınırlı (aşırı payload önlenir)
const LocaleContentSchema = z
  .object({
    tr: z.string().max(2000),
    en: z.string().max(2000).optional(),
    de: z.string().max(2000).optional(),
    ru: z.string().max(2000).optional(),
    uk: z.string().max(2000).optional(),
  })
  .strict();

// 9A.2 allow-list: yalnız bu alanlar yazılabilir
const ProductSchema = z.object({
  name: LocaleContentSchema.extend({ tr: z.string().min(1, "Urun adi zorunludur").max(200) }),
  description: LocaleContentSchema.partial(),
  price: z.number({ invalid_type_error: "Gecerli bir fiyat girin." }).min(0),
  stock_quantity: z.number({ invalid_type_error: "Gecerli bir stok girin." }).int().min(0),
  status: z.enum(["draft", "active", "archived"]),
  gender: z.enum(["kadin", "erkek", "unisex"]),
  category_id: z.string().nullable(),
  images: z.array(z.string()).max(5),
  // Migration 0018: ana sayfa "One Cikanlar" seridi (uygulanmadan kayit hata verir)
  is_featured: z.boolean(),
});

// Dosya güvenlik kontrolleri (9I.2)
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

async function fileToWebP(file: File, maxPx = 1200): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("canvas toBlob failed"))),
        "image/webp",
        0.88,
      );
    };
    img.onerror = reject;
    img.src = url;
  });
}

// Yalnız bilinen locale anahtarlarını (string değerli) tut — zod strict öncesi temizlik
function pickLocales(obj: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const loc of LOCALES) {
    if (typeof obj[loc] === "string" && obj[loc] !== "") out[loc] = obj[loc];
  }
  return out;
}

export function ProductFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isNew = !id || id === "yeni";
  const navigate = useNavigate();

  const [activeLocale, setActiveLocale] = useState<"tr" | "en" | "de" | "ru" | "uk">("tr");
  const [name, setName] = useState<Record<string, string>>({ tr: "" });
  const [description, setDescription] = useState<Record<string, string>>({ tr: "" });
  const [price, setPrice] = useState("0");
  const [stock, setStock] = useState("10");
  const [status, setStatus] = useState<ProductStatus>("draft");
  const [gender, setGender] = useState<Gender>("kadin");
  const [featured, setFeatured] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      const [{ data: cats }, { data: fils }] = await Promise.all([
        supabase.from("categories").select("id,slug,name").eq("is_active", true),
        supabase
          .from("filters")
          .select("*, filter_options(*)")
          .eq("is_active", true)
          .order("sort_order"),
      ]);
      setCategories((cats as Category[]) ?? []);
      setFilters((fils as Filter[]) ?? []);

      if (!isNew && id) {
        const [{ data: p }, { data: pfo }] = await Promise.all([
          supabase.from("products").select("*").eq("id", id).single(),
          supabase.from("product_filter_options").select("filter_option_id").eq("product_id", id),
        ]);
        if (p) {
          const prod = p as Product;
          setName((prod.name as Record<string, string>) ?? { tr: "" });
          setDescription((prod.description as Record<string, string>) ?? { tr: "" });
          setPrice(String(prod.price));
          setStock(String(prod.stock_quantity));
          setStatus(prod.status);
          setGender(prod.gender);
          setFeatured(Boolean(prod.is_featured));
          setCategoryId(prod.category_id);
          setImages(prod.images ?? []);
        }
        if (pfo) {
          setSelectedOptions(
            new Set((pfo as { filter_option_id: string }[]).map((r) => r.filter_option_id)),
          );
        }
      }
    }
    void load();
  }, [id, isNew]);

  function toggleOption(optionId: string) {
    setSelectedOptions((prev) => {
      const next = new Set(prev);
      if (next.has(optionId)) next.delete(optionId);
      else next.add(optionId);
      return next;
    });
  }

  function moveImage(i: number, dir: -1 | 1) {
    setImages((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setError("Yalnizca JPG, PNG veya WebP dosyasi yuklenebilir.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Dosya boyutu 5 MB'yi gecemez.");
      return;
    }
    if (images.length >= 5) {
      setError("En fazla 5 gorsel yuklenebilir.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const webpBlob = await fileToWebP(file);
      const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.webp`;
      const { error: upErr } = await supabase.storage
        .from("product-images")
        .upload(fileName, webpBlob, { contentType: "image/webp", upsert: false });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(fileName);
      setImages((prev) => [...prev, urlData.publicUrl]);
    } catch (err) {
      setError("Gorsel yuklenemedi. Tekrar deneyin.");
      console.error(err);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  // Junction tablo senkronu: mevcut atamalar silinir, seçili olanlar yazılır
  async function syncFilterOptions(productId: string) {
    const { error: delErr } = await supabase
      .from("product_filter_options")
      .delete()
      .eq("product_id", productId);
    if (delErr) throw delErr;
    if (selectedOptions.size === 0) return;
    const rows = Array.from(selectedOptions).map((optionId) => ({
      product_id: productId,
      filter_option_id: optionId,
    }));
    const { error: insErr } = await supabase.from("product_filter_options").insert(rows);
    if (insErr) throw insErr;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = ProductSchema.safeParse({
      name: pickLocales(name),
      description: pickLocales(description),
      price: parseFloat(price),
      stock_quantity: parseInt(stock, 10),
      status,
      gender,
      category_id: categoryId,
      images,
      is_featured: featured,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? "Gecersiz veri.");
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        const slug = slugify(parsed.data.name.tr) || slugWithSuffix("urun");
        let { data: inserted, error: insertErr } = await supabase
          .from("products")
          .insert({ ...parsed.data, slug })
          .select("id")
          .single();
        // Slug çakışması (unique violation) → rastgele ekle tekrar dene
        if (insertErr?.code === "23505") {
          ({ data: inserted, error: insertErr } = await supabase
            .from("products")
            .insert({ ...parsed.data, slug: slugWithSuffix(slug) })
            .select("id")
            .single());
        }
        if (insertErr) throw insertErr;
        if (inserted?.id) await syncFilterOptions(inserted.id as string);
      } else if (id) {
        const { error: updateErr } = await supabase
          .from("products")
          .update(parsed.data)
          .eq("id", id);
        if (updateErr) throw updateErr;
        await syncFilterOptions(id);
      }
      navigate("/urunler");
    } catch (err) {
      setError("Kaydedilemedi. Tekrar deneyin.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={S.pageWrap}>
      {/* Geri */}
      <button
        onClick={() => navigate("/urunler")}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-1)",
          background: "none",
          border: "none",
          color: "var(--color-taupe)",
          fontSize: "12px",
          cursor: "pointer",
          marginBottom: "var(--space-6)",
          padding: 0,
        }}
      >
        <ArrowLeft size={13} /> Urunler
      </button>

      <h1 style={{ ...S.pageTitle, marginBottom: "var(--space-8)" }}>
        {isNew ? "Yeni Urun" : "Urunu Duzenle"}
      </h1>

      <form onSubmit={(e) => void handleSave(e)}>
        {/* Dil sekmeleri */}
        <div
          style={{
            display: "flex",
            gap: 0,
            borderBottom: "1px solid var(--color-sand)",
            marginBottom: "var(--space-5)",
          }}
        >
          {LOCALES.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setActiveLocale(loc)}
              style={{
                padding: "var(--space-2) var(--space-4)",
                border: "none",
                borderBottom:
                  activeLocale === loc ? "2px solid var(--color-clay)" : "2px solid transparent",
                background: "transparent",
                fontFamily: "var(--font-sans)",
                fontSize: "11px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: activeLocale === loc ? "var(--color-clay)" : "var(--color-taupe)",
                cursor: "pointer",
              }}
            >
              {LOCALE_LABEL[loc]}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-5)" }}>
          {/* Ad */}
          <div>
            <label style={S.label}>
              Ad {activeLocale === "tr" && <span style={{ color: "var(--color-rust)" }}>*</span>}
            </label>
            <input
              style={S.input}
              value={name[activeLocale] ?? ""}
              onChange={(e) => setName({ ...name, [activeLocale]: e.target.value })}
            />
          </div>

          {/* Açıklama */}
          <div>
            <label style={S.label}>Aciklama</label>
            <textarea
              style={{ ...S.input, minHeight: "80px", resize: "vertical" }}
              value={description[activeLocale] ?? ""}
              onChange={(e) => setDescription({ ...description, [activeLocale]: e.target.value })}
            />
          </div>

          {/* Fiyat + Stok */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)" }}>
            <div>
              <label style={S.label}>Fiyat (TRY)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                style={S.input}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div>
              <label style={S.label}>Stok</label>
              <input
                type="number"
                min="0"
                style={S.input}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
          </div>

          {/* Durum + Cinsiyet */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)" }}>
            <div>
              <label style={S.label}>Durum</label>
              <select
                style={S.input}
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
              >
                <option value="draft">Taslak</option>
                <option value="active">Yayinda</option>
                <option value="archived">Arsivde</option>
              </select>
            </div>
            <div>
              <label style={S.label}>Cinsiyet</label>
              <select
                style={S.input}
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
              >
                <option value="kadin">Kadin</option>
                <option value="erkek">Erkek</option>
                <option value="unisex">Unisex</option>
              </select>
            </div>
          </div>

          {/* One cikan */}
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
            <input
              type="checkbox"
              id="featured"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              style={{ margin: 0 }}
            />
            <label
              htmlFor="featured"
              style={{ fontSize: "13px", color: "var(--color-charcoal)", cursor: "pointer" }}
            >
              One cikan urun (ana sayfada "One Cikanlar" seridinde goster — en yeni 4)
            </label>
          </div>

          {/* Kategori */}
          <div>
            <label style={S.label}>Kategori</label>
            <select
              style={S.input}
              value={categoryId ?? ""}
              onChange={(e) => setCategoryId(e.target.value || null)}
            >
              <option value="">Kategori secin</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {(c.name as Record<string, string>)?.tr ?? c.slug}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre secenekleri (renk, beden...) — vitrindeki filtrelerle eslesir */}
          {filters.length > 0 && (
            <div>
              <label style={S.label}>Filtre Secenekleri</label>
              <div
                style={{
                  border: "1px solid var(--color-sand)",
                  padding: "var(--space-4)",
                  display: "grid",
                  gap: "var(--space-4)",
                  backgroundColor: "var(--color-bone)",
                }}
              >
                {filters.map((f) => (
                  <div key={f.id}>
                    <p
                      style={{
                        fontSize: "11px",
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        color: "var(--color-charcoal)",
                        marginBottom: "var(--space-2)",
                      }}
                    >
                      {(f.name as Record<string, string>)?.tr ?? f.slug}
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                      {(f.filter_options ?? []).map((opt) => {
                        const checked = selectedOptions.has(opt.id);
                        return (
                          <label
                            key={opt.id}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "var(--space-1)",
                              padding: "var(--space-1) var(--space-3)",
                              border: checked
                                ? "1px solid var(--color-clay)"
                                : "1px solid var(--color-sand)",
                              backgroundColor: checked ? "var(--color-linen)" : "transparent",
                              fontSize: "12px",
                              cursor: "pointer",
                              color: "var(--color-charcoal)",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleOption(opt.id)}
                              style={{ margin: 0 }}
                            />
                            {(opt.label as Record<string, string>)?.tr ?? opt.slug}
                          </label>
                        );
                      })}
                      {(f.filter_options ?? []).length === 0 && (
                        <span style={S.mutedText}>Bu filtrede secenek yok.</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Görseller */}
          <div>
            <label style={S.label}>Gorseller (maks. 5 — ilk gorsel kapak)</label>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "var(--space-3)",
                marginBottom: "var(--space-3)",
              }}
            >
              {images.map((src, i) => (
                <div key={src} style={{ position: "relative" }}>
                  <img
                    src={src}
                    alt=""
                    style={{ width: 80, height: 80, objectFit: "cover", display: "block" }}
                  />
                  {i === 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: 2,
                        left: 2,
                        backgroundColor: "var(--color-clay)",
                        color: "var(--color-bone)",
                        fontSize: "8px",
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        padding: "1px 4px",
                      }}
                    >
                      Kapak
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, j) => j !== i))}
                    aria-label="Gorseli kaldir"
                    style={{
                      position: "absolute",
                      top: 2,
                      right: 2,
                      background: "rgba(18,17,16,0.7)",
                      border: "none",
                      color: "white",
                      cursor: "pointer",
                      padding: "2px",
                      display: "flex",
                    }}
                  >
                    <Trash2 size={10} />
                  </button>
                  {/* Sıralama okları */}
                  <div
                    style={{
                      position: "absolute",
                      bottom: 2,
                      right: 2,
                      display: "flex",
                      gap: 2,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => moveImage(i, -1)}
                      disabled={i === 0}
                      aria-label="One tasi"
                      style={{
                        background: "rgba(18,17,16,0.7)",
                        border: "none",
                        color: "white",
                        cursor: i === 0 ? "default" : "pointer",
                        opacity: i === 0 ? 0.4 : 1,
                        padding: "2px",
                        display: "flex",
                      }}
                    >
                      <ChevronUp size={10} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(i, 1)}
                      disabled={i === images.length - 1}
                      aria-label="Geriye tasi"
                      style={{
                        background: "rgba(18,17,16,0.7)",
                        border: "none",
                        color: "white",
                        cursor: i === images.length - 1 ? "default" : "pointer",
                        opacity: i === images.length - 1 ? 0.4 : 1,
                        padding: "2px",
                        display: "flex",
                      }}
                    >
                      <ChevronDown size={10} />
                    </button>
                  </div>
                </div>
              ))}
              {images.length < 5 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  style={{
                    width: 80,
                    height: 80,
                    border: "1px dashed var(--color-sand)",
                    background: "var(--color-linen)",
                    cursor: uploading ? "default" : "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "var(--space-1)",
                    color: "var(--color-taupe)",
                    fontSize: "10px",
                  }}
                >
                  <Upload size={14} />
                  {uploading ? "..." : "Ekle"}
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleImageUpload(e)}
              style={{ display: "none" }}
            />
            <p style={{ fontSize: "11px", color: "var(--color-taupe)" }}>
              JPG, PNG veya WebP, maks. 5 MB. SVG kabul edilmez. Ok butonlariyla siralayin.
            </p>
          </div>

          {error && <p style={{ ...S.errorBox, marginBottom: 0 }}>{error}</p>}

          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                ...S.btnPrimary,
                backgroundColor: saving ? "var(--color-taupe)" : "var(--color-ink)",
                cursor: saving ? "default" : "pointer",
              }}
            >
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/urunler")}
              style={{ ...S.btnOutline, letterSpacing: "0.1em", textTransform: "uppercase" }}
            >
              Iptal
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
