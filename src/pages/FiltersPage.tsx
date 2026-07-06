import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { slugify, SLUG_RE, RESERVED_SLUGS } from "@/lib/slug";
import type { Filter, FilterOption } from "@/types";

export function FiltersPage() {
  const [filters, setFilters] = useState<Filter[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editingFilter, setEditingFilter] = useState<Filter | null>(null);
  const [isNewFilter, setIsNewFilter] = useState(false);
  const [editingOption, setEditingOption] = useState<FilterOption | null>(null);
  const [isNewOption, setIsNewOption] = useState<string | null>(null); // filterId
  const [filterName, setFilterName] = useState("");
  const [filterSlug, setFilterSlug] = useState("");
  const [optionLabel, setOptionLabel] = useState("");
  const [optionSlug, setOptionSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase
      .from("filters")
      .select("*, filter_options(*)")
      .order("sort_order");
    setFilters((data as Filter[]) ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveFilter() {
    if (!filterName.trim()) {
      setError("Filtre adi zorunludur.");
      return;
    }
    const s = filterSlug.trim() ? slugify(filterSlug) : slugify(filterName);
    if (!s || !SLUG_RE.test(s)) {
      setError("Gecerli bir slug uretilemedi (yalniz kucuk harf, rakam, tire).");
      return;
    }
    // Vitrin query param'lariyla cakisan slug'lar yasak (gender/fiyat dahil)
    if (RESERVED_SLUGS.includes(s)) {
      setError("Bu slug rezerve edilmistir.");
      return;
    }
    setSaving(true);
    setError(null);
    // Supabase istemcisi throw etmez — error alanı kontrol edilir (RLS/unique reddi dahil)
    let dbError = null;
    if (isNewFilter) {
      const max = Math.max(0, ...filters.map((f) => f.sort_order));
      ({ error: dbError } = await supabase
        .from("filters")
        .insert({ slug: s, name: { tr: filterName }, sort_order: max + 1 }));
    } else if (editingFilter) {
      ({ error: dbError } = await supabase
        .from("filters")
        .update({ slug: s, name: { ...(editingFilter.name as object), tr: filterName } })
        .eq("id", editingFilter.id));
    }
    if (dbError) {
      setError(dbError.code === "23505" ? "Bu slug zaten kullaniliyor." : "Kaydedilemedi.");
    } else {
      setIsNewFilter(false);
      setEditingFilter(null);
      setFilterName("");
      setFilterSlug("");
      await load();
    }
    setSaving(false);
  }

  async function deleteFilter(id: string) {
    if (!confirm("Bu filtreyi (tum secenekleriyle birlikte) silmek istediginizden emin misiniz?"))
      return;
    const { error: delErr } = await supabase.from("filters").delete().eq("id", id);
    if (delErr) {
      setError("Silinemedi.");
      return;
    }
    await load();
  }

  async function saveOption(filterId: string) {
    if (!optionLabel.trim()) {
      setError("Secenek etiketi zorunludur.");
      return;
    }
    const s = optionSlug.trim() ? slugify(optionSlug) : slugify(optionLabel);
    if (!s || !SLUG_RE.test(s)) {
      setError("Gecerli bir slug uretilemedi (yalniz kucuk harf, rakam, tire).");
      return;
    }
    setSaving(true);
    setError(null);
    const filter = filters.find((f) => f.id === filterId);
    const existingOptions = filter?.filter_options ?? [];
    let dbError = null;
    if (isNewOption) {
      const max = Math.max(0, ...existingOptions.map((o) => o.sort_order));
      ({ error: dbError } = await supabase.from("filter_options").insert({
        filter_id: filterId,
        slug: s,
        label: { tr: optionLabel },
        sort_order: max + 1,
      }));
    } else if (editingOption) {
      ({ error: dbError } = await supabase
        .from("filter_options")
        .update({ slug: s, label: { ...(editingOption.label as object), tr: optionLabel } })
        .eq("id", editingOption.id));
    }
    if (dbError) {
      setError(dbError.code === "23505" ? "Bu slug zaten kullaniliyor." : "Kaydedilemedi.");
    } else {
      setIsNewOption(null);
      setEditingOption(null);
      setOptionLabel("");
      setOptionSlug("");
      await load();
    }
    setSaving(false);
  }

  async function deleteOption(id: string) {
    const { error: delErr } = await supabase.from("filter_options").delete().eq("id", id);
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
          Filtreler
        </h1>
        <button
          onClick={() => {
            setIsNewFilter(true);
            setEditingFilter(null);
            setFilterName("");
            setFilterSlug("");
            setError(null);
          }}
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
          <Plus size={14} /> Yeni Filtre
        </button>
      </div>

      {/* Yeni/edit filtre formu */}
      {(isNewFilter || editingFilter) && (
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
              fontSize: "15px",
              marginBottom: "var(--space-4)",
            }}
          >
            {isNewFilter ? "Yeni Filtre" : "Duzenle"}
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "var(--space-3)",
              marginBottom: "var(--space-3)",
            }}
          >
            <div>
              <label style={labelStyle}>Ad (TR)</label>
              <input
                style={inputStyle}
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>Slug</label>
              <input
                style={inputStyle}
                value={filterSlug}
                onChange={(e) => setFilterSlug(e.target.value)}
                placeholder="otomatik"
              />
            </div>
          </div>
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
              onClick={() => void saveFilter()}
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
                setIsNewFilter(false);
                setEditingFilter(null);
              }}
              style={{
                padding: "var(--space-2) var(--space-5)",
                border: "1px solid var(--color-sand)",
                background: "transparent",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              Iptal
            </button>
          </div>
        </div>
      )}

      {/* Filtre listesi */}
      <div style={{ border: "1px solid var(--color-sand)" }}>
        {filters.map((f, fi) => (
          <div key={f.id} style={{ borderTop: fi === 0 ? "none" : "1px solid var(--color-linen)" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "var(--space-3) var(--space-5)",
                backgroundColor: "white",
                cursor: "pointer",
              }}
              onClick={() => setExpanded(expanded === f.id ? null : f.id)}
            >
              {expanded === f.id ? (
                <ChevronDown
                  size={14}
                  style={{ color: "var(--color-taupe)", marginRight: "var(--space-2)" }}
                />
              ) : (
                <ChevronRight
                  size={14}
                  style={{ color: "var(--color-taupe)", marginRight: "var(--space-2)" }}
                />
              )}
              <span style={{ flex: 1, fontSize: "13px", fontWeight: 500 }}>
                {(f.name as Record<string, string>)?.tr ?? f.slug}
              </span>
              <span
                style={{
                  fontSize: "11px",
                  color: "var(--color-taupe)",
                  marginRight: "var(--space-4)",
                }}
              >
                {f.slug}
              </span>
              <div
                style={{ display: "flex", gap: "var(--space-2)" }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setEditingFilter(f);
                    setIsNewFilter(false);
                    setFilterName((f.name as Record<string, string>)?.tr ?? "");
                    setFilterSlug(f.slug);
                    setError(null);
                  }}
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
                  onClick={() => void deleteFilter(f.id)}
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

            {/* Seçenekler */}
            {expanded === f.id && (
              <div
                style={{
                  backgroundColor: "var(--color-bone)",
                  padding: "var(--space-4) var(--space-8)",
                }}
              >
                {(f.filter_options ?? []).map((opt) => (
                  <div
                    key={opt.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "var(--space-2) 0",
                      borderBottom: "1px solid var(--color-linen)",
                    }}
                  >
                    <span style={{ flex: 1, fontSize: "12px" }}>
                      {(opt.label as Record<string, string>)?.tr ?? opt.slug}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        color: "var(--color-taupe)",
                        marginRight: "var(--space-4)",
                      }}
                    >
                      {opt.slug}
                    </span>
                    <div style={{ display: "flex", gap: "var(--space-2)" }}>
                      <button
                        onClick={() => {
                          setEditingOption(opt);
                          setIsNewOption(null);
                          setOptionLabel((opt.label as Record<string, string>)?.tr ?? "");
                          setOptionSlug(opt.slug);
                          setError(null);
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "var(--color-taupe)",
                        }}
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={() => void deleteOption(opt.id)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "var(--color-rust)",
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}

                {(isNewOption === f.id || (editingOption && editingOption.filter_id === f.id)) && (
                  <div style={{ padding: "var(--space-3) 0" }}>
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
                          value={optionLabel}
                          onChange={(e) => setOptionLabel(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Slug</label>
                        <input
                          style={inputStyle}
                          value={optionSlug}
                          onChange={(e) => setOptionSlug(e.target.value)}
                          placeholder="otomatik"
                        />
                      </div>
                    </div>
                    {error && (
                      <p
                        style={{
                          fontSize: "12px",
                          color: "var(--color-rust)",
                          marginBottom: "var(--space-2)",
                        }}
                      >
                        {error}
                      </p>
                    )}
                    <div style={{ display: "flex", gap: "var(--space-2)" }}>
                      <button
                        onClick={() => void saveOption(f.id)}
                        disabled={saving}
                        style={{
                          padding: "var(--space-1) var(--space-4)",
                          backgroundColor: "var(--color-charcoal)",
                          color: "var(--color-bone)",
                          border: "none",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                      >
                        {saving ? "..." : "Kaydet"}
                      </button>
                      <button
                        onClick={() => {
                          setIsNewOption(null);
                          setEditingOption(null);
                        }}
                        style={{
                          padding: "var(--space-1) var(--space-4)",
                          border: "1px solid var(--color-sand)",
                          background: "transparent",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                      >
                        Iptal
                      </button>
                    </div>
                  </div>
                )}

                <button
                  onClick={() => {
                    setIsNewOption(f.id);
                    setEditingOption(null);
                    setOptionLabel("");
                    setOptionSlug("");
                    setError(null);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-1)",
                    marginTop: "var(--space-3)",
                    background: "none",
                    border: "none",
                    color: "var(--color-clay)",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  <Plus size={12} /> Secenek Ekle
                </button>
              </div>
            )}
          </div>
        ))}
        {filters.length === 0 && (
          <p style={{ padding: "var(--space-5)", color: "var(--color-taupe)", fontSize: "13px" }}>
            Henuz filtre yok.
          </p>
        )}
      </div>
    </div>
  );
}
