import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { slugify, SLUG_UNDERSCORE_RE } from "@/lib/slug";
import type { SortOption } from "@/types";

export function SortOptionsPage() {
  const [options, setOptions] = useState<SortOption[]>([]);
  const [editing, setEditing] = useState<SortOption | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState({
    label: "",
    slug: "",
    field: "created_at" as "created_at" | "price",
    direction: "desc" as "asc" | "desc",
    is_default: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase.from("sort_options").select("*").order("sort_order");
    setOptions((data as SortOption[]) ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  function openNew() {
    setIsNew(true);
    setEditing(null);
    setForm({ label: "", slug: "", field: "created_at", direction: "desc", is_default: false });
    setError(null);
  }

  function openEdit(opt: SortOption) {
    setEditing(opt);
    setIsNew(false);
    setForm({
      label: (opt.label as Record<string, string>)?.tr ?? "",
      slug: opt.slug,
      field: opt.field,
      direction: opt.direction,
      is_default: opt.is_default,
    });
    setError(null);
  }

  async function handleSave() {
    if (!form.label.trim()) {
      setError("Etiket zorunludur.");
      return;
    }
    const s = form.slug.trim() ? slugify(form.slug, "_") : slugify(form.label, "_");
    if (!s || !SLUG_UNDERSCORE_RE.test(s)) {
      setError("Geçerli bir slug üretilemedi (yalnız küçük harf, rakam, alt çizgi).");
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      slug: s,
      field: form.field,
      direction: form.direction,
      is_default: form.is_default,
    };
    // Supabase istemcisi throw etmez — error alanı kontrol edilir
    let dbError = null;
    if (isNew) {
      const max = Math.max(0, ...options.map((o) => o.sort_order));
      ({ error: dbError } = await supabase
        .from("sort_options")
        .insert({ ...payload, label: { tr: form.label }, sort_order: max + 1 }));
    } else if (editing) {
      ({ error: dbError } = await supabase
        .from("sort_options")
        .update({ ...payload, label: { ...(editing.label as object), tr: form.label } })
        .eq("id", editing.id));
    }
    if (dbError) {
      setError(dbError.code === "23505" ? "Bu slug zaten kullanılıyor." : "Kaydedilemedi.");
    } else {
      setIsNew(false);
      setEditing(null);
      await load();
    }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu sıralama seçeneğini silmek istediğinizden emin misiniz?")) return;
    const { error: delErr } = await supabase.from("sort_options").delete().eq("id", id);
    if (delErr) {
      setError("Silinemedi.");
      return;
    }
    await load();
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "var(--space-2) var(--space-3)",
    border: "1px solid var(--color-sand)",
    borderRadius: 0,
    background: "white",
    fontFamily: "var(--font-sans)",
    fontSize: "13px",
    outline: "none",
  };
  const labelStyle: React.CSSProperties = {
    fontSize: "10px",
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--color-taupe)",
    display: "block",
    marginBottom: "var(--space-1)",
  };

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
          Sıralama Seçenekleri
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
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "var(--space-3)",
              marginBottom: "var(--space-3)",
            }}
          >
            <div>
              <label style={labelStyle}>Etiket (TR)</label>
              <input
                style={inputStyle}
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
              />
            </div>
            <div>
              <label style={labelStyle}>Slug</label>
              <input
                style={inputStyle}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="otomatik"
              />
            </div>
            <div>
              <label style={labelStyle}>Alan</label>
              <select
                style={inputStyle}
                value={form.field}
                onChange={(e) =>
                  setForm({ ...form, field: e.target.value as "created_at" | "price" })
                }
              >
                <option value="created_at">Oluşturulma tarihi</option>
                <option value="price">Fiyat</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Yon</label>
              <select
                style={inputStyle}
                value={form.direction}
                onChange={(e) => setForm({ ...form, direction: e.target.value as "asc" | "desc" })}
              >
                <option value="desc">Azalan</option>
                <option value="asc">Artan</option>
              </select>
            </div>
          </div>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-2)",
              marginBottom: "var(--space-4)",
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
            />
            Varsayılan sırala
          </label>
          {error && (
            <p
              style={{
                fontSize: "12px",
                color: "var(--color-rust)",
                marginBottom: "var(--space-3)",
              }}
            >
              {error}
            </p>
          )}
          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            <button
              onClick={() => void handleSave()}
              disabled={saving}
              style={{
                padding: "var(--space-2) var(--space-5)",
                backgroundColor: "var(--color-ink)",
                color: "var(--color-bone)",
                border: "none",
                fontSize: "12px",
                cursor: "pointer",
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
                padding: "var(--space-2) var(--space-5)",
                border: "1px solid var(--color-sand)",
                background: "transparent",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              İptal
            </button>
          </div>
        </div>
      )}

      <div style={{ border: "1px solid var(--color-sand)" }}>
        {options.length === 0 && (
          <p style={{ padding: "var(--space-5)", color: "var(--color-taupe)", fontSize: "13px" }}>
            Henüz seçenek yok.
          </p>
        )}
        {options.map((opt, i) => (
          <div
            key={opt.id}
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
                {(opt.label as Record<string, string>)?.tr ?? opt.slug}
              </div>
              <div style={{ fontSize: "11px", color: "var(--color-taupe)" }}>
                {opt.field} {opt.direction} {opt.is_default && "· Varsayılan"}
              </div>
            </div>
            <div style={{ display: "flex", gap: "var(--space-2)" }}>
              <button
                onClick={() => openEdit(opt)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--color-taupe)",
                }}
              >
                <Pencil size={13} />
              </button>
              <button
                onClick={() => void handleDelete(opt.id)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--color-rust)",
                }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
