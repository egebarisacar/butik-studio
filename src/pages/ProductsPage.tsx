import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Product } from "@/types";

const STATUS_LABEL: Record<string, string> = {
  active: "Yayinda",
  draft: "Taslak",
  archived: "Arsiv",
};
const STATUS_COLOR: Record<string, string> = {
  active: "var(--color-clay)",
  draft: "var(--color-taupe)",
  archived: "var(--color-sand)",
};

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from("products")
        .select("id,slug,name,price,status,images,created_at")
        .order("created_at", { ascending: false });
      setProducts((data as Product[]) ?? []);
      setLoading(false);
    }
    void load();
  }, []);

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    const name = (p.name as Record<string, string>)?.tr ?? "";
    return name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  });

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "900px" }}>
      {/* Başlık */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "var(--space-6)",
          flexWrap: "wrap",
          gap: "var(--space-3)",
        }}
      >
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "22px",
            color: "var(--color-ink)",
          }}
        >
          Urunler
        </h1>
        <Link
          to="/urunler/yeni"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
            padding: "var(--space-2) var(--space-5)",
            backgroundColor: "var(--color-ink)",
            color: "var(--color-bone)",
            textDecoration: "none",
            fontSize: "12px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          <Plus size={14} /> Yeni Urun
        </Link>
      </div>

      {/* Arama */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          border: "1px solid var(--color-sand)",
          backgroundColor: "var(--color-linen)",
          padding: "var(--space-2) var(--space-4)",
          marginBottom: "var(--space-5)",
        }}
      >
        <Search size={14} style={{ color: "var(--color-taupe)", flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Urun ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            fontFamily: "var(--font-sans)",
            fontSize: "13px",
            color: "var(--color-ink)",
            outline: "none",
          }}
        />
      </div>

      {/* Liste */}
      {loading ? (
        <p style={{ color: "var(--color-taupe)", fontSize: "13px" }}>Yukleniyor...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: "var(--color-taupe)", fontSize: "13px" }}>Urun bulunamadi.</p>
      ) : (
        <div style={{ border: "1px solid var(--color-sand)" }}>
          {filtered.map((p, i) => (
            <Link
              key={p.id}
              to={`/urunler/${p.id}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--space-4)",
                padding: "var(--space-3) var(--space-5)",
                borderTop: i === 0 ? "none" : "1px solid var(--color-linen)",
                backgroundColor: "white",
                textDecoration: "none",
                color: "var(--color-ink)",
                transition: "background-color 0.1s",
              }}
            >
              {/* Kapak */}
              <div
                style={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  backgroundColor: "var(--color-linen)",
                  backgroundImage: p.images?.[0] ? `url(${p.images[0]})` : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              />
              {/* Bilgi */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--color-ink)" }}>
                  {(p.name as Record<string, string>)?.tr ?? p.slug}
                </div>
                <div style={{ fontSize: "11px", color: "var(--color-taupe)" }}>
                  {p.price.toFixed(2)} TRY
                </div>
              </div>
              {/* Durum */}
              <span
                style={{
                  fontSize: "10px",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: STATUS_COLOR[p.status] ?? "var(--color-taupe)",
                  flexShrink: 0,
                }}
              >
                {STATUS_LABEL[p.status] ?? p.status}
              </span>
              <ChevronRight size={14} style={{ color: "var(--color-sand)", flexShrink: 0 }} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
