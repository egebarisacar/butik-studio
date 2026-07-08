import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { slugify, SLUG_RE } from "@/lib/slug";
import type { Category } from "@/types";

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Category | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [nameTr, setNameTr] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase.from("categories").select("*").order("sort_order");
    setCategories((data as Category[]) ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  function openNew() {
    setEditing(null);
    setIsNew(true);
    setNameTr("");
    setSlug("");
    setError(null);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setIsNew(false);
    setNameTr((cat.name as Record<string, string>)?.tr ?? "");
    setSlug(cat.slug);
    setError(null);
  }

  async function handleSave() {
    if (!nameTr.trim()) {
      setError("Kategori adı zorunludur.");
      return;
    }
    const s = slug.trim() ? slugify(slug) : slugify(nameTr);
    if (!s || !SLUG_RE.test(s)) {
      setError("Geçerli bir slug üretilemedi (yalnız küçük harf, rakam, tire).");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (isNew) {
        const maxOrder = Math.max(0, ...categories.map((c) => c.sort_order));
        const { error: e } = await supabase.from("categories").insert({
          slug: s,
          name: { tr: nameTr },
          sort_order: maxOrder + 1,
        });
        if (e) throw e;
      } else if (editing) {
        const { error: e } = await supabase
          .from("categories")
          .update({ slug: s, name: { ...(editing.name as object), tr: nameTr } })
          .eq("id", editing.id);
        if (e) throw e;
      }
      setIsNew(false);
      setEditing(null);
      await load();
    } catch (e) {
      setError(
        (e as { code?: string })?.code === "23505"
          ? "Bu slug zaten kullanılıyor."
          : "Kaydedilemedi.",
      );
    }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu kategoriyi silmek istediğinizden emin misiniz?")) return;
    const { error: delErr } = await supabase.from("categories").delete().eq("id", id);
    if (delErr) {
      setError("Silinemedi.");
      return;
    }
    await load();
  }

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "700px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "var(--space-6)",
        }}
      >
        <h1
          style={{ fontFamily: "var(--font-display)", fontSize: "22px", color: "var(--color-ink)" }}
        >
          Kategoriler
        </h1>
        <button
          onClick={openNew}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
            padding: "var(--space-2) var(--space-5)",
            backgroundColor: "var(--color-ink)",
            color: "var(--color-bone)",
            border: "none",
            fontFamily: "var(--font-sans)",
            fontSize: "12px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          <Plus size={14} /> Yeni
        </button>
      </div>

      {(isNew || editing) && (
        <div
          style={{
            padding: "var(--space-5)",
            border: "1px solid var(--color-sand)",
            backgroundColor: "var(--color-linen)",
            marginBottom: "var(--space-5)",
          }}
        >
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "16px",
              marginBottom: "var(--space-4)",
            }}
          >
            {isNew ? "Yeni Kategori" : "Düzenle"}
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
            <label
              style={{
                fontSize: "10px",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-taupe)",
              }}
            >
              Ad (TR)
              <input
                value={nameTr}
                onChange={(e) => setNameTr(e.target.value)}
                style={{
                  display: "block",
                  width: "100%",
                  marginTop: "var(--space-1)",
                  padding: "var(--space-2) var(--space-3)",
                  border: "1px solid var(--color-sand)",
                  background: "white",
                  fontFamily: "var(--font-sans)",
                  fontSize: "13px",
                  outline: "none",
                  borderRadius: 0,
                }}
              />
            </label>
            <label
              style={{
                fontSize: "10px",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-taupe)",
              }}
            >
              Slug (boş bırakılırsa otomatik)
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                style={{
                  display: "block",
                  width: "100%",
                  marginTop: "var(--space-1)",
                  padding: "var(--space-2) var(--space-3)",
                  border: "1px solid var(--color-sand)",
                  background: "white",
                  fontFamily: "var(--font-sans)",
                  fontSize: "13px",
                  outline: "none",
                  borderRadius: 0,
                }}
              />
            </label>
            {error && <p style={{ fontSize: "12px", color: "var(--color-rust)" }}>{error}</p>}
            <div style={{ display: "flex", gap: "var(--space-3)" }}>
              <button
                onClick={() => void handleSave()}
                disabled={saving}
                style={{
                  padding: "var(--space-2) var(--space-6)",
                  backgroundColor: "var(--color-ink)",
                  color: "var(--color-bone)",
                  border: "none",
                  fontFamily: "var(--font-sans)",
                  fontSize: "12px",
                  cursor: saving ? "default" : "pointer",
                }}
              >
                {saving ? "..." : "Kaydet"}
              </button>
              <button
                onClick={() => {
                  setIsNew(false);
                  setEditing(null);
                }}
                style={{
                  padding: "var(--space-2) var(--space-6)",
                  border: "1px solid var(--color-sand)",
                  background: "transparent",
                  fontFamily: "var(--font-sans)",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ border: "1px solid var(--color-sand)" }}>
        {categories.length === 0 && (
          <p style={{ padding: "var(--space-5)", color: "var(--color-taupe)", fontSize: "13px" }}>
            Henüz kategori yok.
          </p>
        )}
        {categories.map((cat, i) => (
          <div
            key={cat.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-4)",
              padding: "var(--space-3) var(--space-5)",
              borderTop: i === 0 ? "none" : "1px solid var(--color-linen)",
              backgroundColor: "white",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "13px", fontWeight: 500 }}>
                {(cat.name as Record<string, string>)?.tr ?? cat.slug}
              </div>
              <div style={{ fontSize: "11px", color: "var(--color-taupe)" }}>{cat.slug}</div>
            </div>
            <div style={{ display: "flex", gap: "var(--space-2)" }}>
              <button
                onClick={() => openEdit(cat)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--color-taupe)",
                  padding: "var(--space-1)",
                }}
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={() => void handleDelete(cat.id)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--color-rust)",
                  padding: "var(--space-1)",
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
