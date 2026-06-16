import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Upload, Trash2, ArrowLeft } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import type { Product, ProductStatus, Gender, Category } from "@/types";

const LOCALES = ["tr", "en", "de", "ru", "uk"] as const;
const LOCALE_LABEL: Record<string, string> = {
  tr: "Turkce",
  en: "English",
  de: "Deutsch",
  ru: "Русский",
  uk: "Украинська",
};

// 9A.2 allow-list: yalnız bu alanlar yazılabilir
const ProductSchema = z.object({
  name: z.object({ tr: z.string().min(1, "Urun adi zorunludur") }).passthrough(),
  description: z.object({}).passthrough(),
  price: z.number().min(0),
  stock_quantity: z.number().int().min(0),
  status: z.enum(["draft", "active", "archived"]),
  gender: z.enum(["kadin", "erkek", "unisex"]),
  category_id: z.string().nullable(),
  images: z.array(z.string()),
});

// Dosya güvenlik kontrolleri (9I.2 hazırlık)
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
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      const [{ data: cats }] = await Promise.all([
        supabase.from("categories").select("id,slug,name").eq("is_active", true),
      ]);
      setCategories((cats as Category[]) ?? []);

      if (!isNew && id) {
        const { data: p } = await supabase.from("products").select("*").eq("id", id).single();
        if (p) {
          const prod = p as Product;
          setName((prod.name as Record<string, string>) ?? { tr: "" });
          setDescription((prod.description as Record<string, string>) ?? { tr: "" });
          setPrice(String(prod.price));
          setStock(String(prod.stock_quantity));
          setStatus(prod.status);
          setGender(prod.gender);
          setCategoryId(prod.category_id);
          setImages(prod.images ?? []);
        }
      }
    }
    void load();
  }, [id, isNew]);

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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = ProductSchema.safeParse({
      name,
      description,
      price: parseFloat(price),
      stock_quantity: parseInt(stock, 10),
      status,
      gender,
      category_id: categoryId,
      images,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? "Gecersiz veri.");
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        const slug = (name.tr ?? "")
          .toLowerCase()
          .replace(/\s+/g, "-")
          .replace(/[^a-z0-9-]/g, "");
        const { error: insertErr } = await supabase
          .from("products")
          .insert({ ...parsed.data, slug });
        if (insertErr) throw insertErr;
      } else {
        const { error: updateErr } = await supabase
          .from("products")
          .update(parsed.data)
          .eq("id", id);
        if (updateErr) throw updateErr;
      }
      navigate("/urunler");
    } catch (err) {
      setError("Kaydedilemedi. Tekrar deneyin.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "var(--space-2) var(--space-3)",
    border: "1px solid var(--color-sand)",
    borderRadius: 0,
    backgroundColor: "var(--color-linen)",
    fontFamily: "var(--font-sans)",
    fontSize: "13px",
    color: "var(--color-ink)",
    outline: "none",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "10px",
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--color-taupe)",
    marginBottom: "var(--space-1)",
  };

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "700px" }}>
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

      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "22px",
          color: "var(--color-ink)",
          marginBottom: "var(--space-8)",
        }}
      >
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
            <label style={labelStyle}>
              Ad {activeLocale === "tr" && <span style={{ color: "var(--color-rust)" }}>*</span>}
            </label>
            <input
              style={inputStyle}
              value={name[activeLocale] ?? ""}
              onChange={(e) => setName({ ...name, [activeLocale]: e.target.value })}
            />
          </div>

          {/* Açıklama */}
          <div>
            <label style={labelStyle}>Aciklama</label>
            <textarea
              style={{ ...inputStyle, minHeight: "80px", resize: "vertical" }}
              value={description[activeLocale] ?? ""}
              onChange={(e) => setDescription({ ...description, [activeLocale]: e.target.value })}
            />
          </div>

          {/* Fiyat + Stok */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)" }}>
            <div>
              <label style={labelStyle}>Fiyat (TRY)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                style={inputStyle}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>Stok</label>
              <input
                type="number"
                min="0"
                style={inputStyle}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
          </div>

          {/* Durum + Cinsiyet */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)" }}>
            <div>
              <label style={labelStyle}>Durum</label>
              <select
                style={inputStyle}
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
              >
                <option value="draft">Taslak</option>
                <option value="active">Yayinda</option>
                <option value="archived">Arsivde</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Cinsiyet</label>
              <select
                style={inputStyle}
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
              >
                <option value="kadin">Kadin</option>
                <option value="erkek">Erkek</option>
                <option value="unisex">Unisex</option>
              </select>
            </div>
          </div>

          {/* Kategori */}
          <div>
            <label style={labelStyle}>Kategori</label>
            <select
              style={inputStyle}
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

          {/* Görseller */}
          <div>
            <label style={labelStyle}>Gorseller (maks. 5)</label>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "var(--space-3)",
                marginBottom: "var(--space-3)",
              }}
            >
              {images.map((src, i) => (
                <div key={i} style={{ position: "relative" }}>
                  <img
                    src={src}
                    alt=""
                    style={{ width: 80, height: 80, objectFit: "cover", display: "block" }}
                  />
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, j) => j !== i))}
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
              JPG, PNG veya WebP, maks. 5 MB. SVG kabul edilmez.
            </p>
          </div>

          {error && (
            <p
              style={{
                fontSize: "12px",
                color: "var(--color-rust)",
                padding: "var(--space-2) var(--space-3)",
                border: "1px solid var(--color-rust)",
                backgroundColor: "rgba(140,59,46,0.06)",
              }}
            >
              {error}
            </p>
          )}

          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: "var(--space-3) var(--space-8)",
                backgroundColor: saving ? "var(--color-taupe)" : "var(--color-ink)",
                color: "var(--color-bone)",
                border: "none",
                fontFamily: "var(--font-sans)",
                fontSize: "12px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                cursor: saving ? "default" : "pointer",
              }}
            >
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/urunler")}
              style={{
                padding: "var(--space-3) var(--space-6)",
                border: "1px solid var(--color-sand)",
                background: "transparent",
                fontFamily: "var(--font-sans)",
                fontSize: "12px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                cursor: "pointer",
                color: "var(--color-charcoal)",
              }}
            >
              Iptal
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
