import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Package, Tag, SlidersHorizontal, Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useEditor } from "@/hooks/useEditor";

interface Stats {
  products: { active: number; draft: number; archived: number };
  categories: number;
}

export function DashboardPage() {
  const editorState = useEditor();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    async function loadStats() {
      const [{ data: products }, { count: catCount }] = await Promise.all([
        supabase.from("products").select("status"),
        supabase.from("categories").select("*", { count: "exact", head: true }),
      ]);

      if (products) {
        const active = products.filter((p) => p.status === "active").length;
        const draft = products.filter((p) => p.status === "draft").length;
        const archived = products.filter((p) => p.status === "archived").length;
        setStats({ products: { active, draft, archived }, categories: catCount ?? 0 });
      }
    }
    void loadStats();
  }, []);

  const email = editorState.status === "editor" ? editorState.user.email : "";

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "800px" }}>
      <div style={{ marginBottom: "var(--space-8)" }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "24px",
            color: "var(--color-ink)",
            marginBottom: "var(--space-1)",
          }}
        >
          Pano
        </h1>
        <p style={{ fontSize: "12px", color: "var(--color-taupe)" }}>{email}</p>
      </div>

      {/* Hızlı istatistikler */}
      {stats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
            gap: "var(--space-4)",
            marginBottom: "var(--space-10)",
          }}
        >
          <StatCard label="Yayinda Urun" value={stats.products.active} color="var(--color-clay)" />
          <StatCard label="Taslak" value={stats.products.draft} color="var(--color-taupe)" />
          <StatCard label="Arsivlendi" value={stats.products.archived} color="var(--color-sand)" />
          <StatCard label="Kategori" value={stats.categories} color="var(--color-charcoal)" />
        </div>
      )}

      {/* Hızlı erişim */}
      <div>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "14px",
            color: "var(--color-taupe)",
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            marginBottom: "var(--space-4)",
          }}
        >
          Hizli Erisim
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: "var(--space-3)",
          }}
        >
          <QuickLink to="/urunler/yeni" icon={Package} label="Yeni Urun Ekle" />
          <QuickLink to="/kategoriler" icon={Tag} label="Kategoriler" />
          <QuickLink to="/filtreler" icon={SlidersHorizontal} label="Filtreler" />
          <QuickLink to="/yayinla" icon={Send} label="Vitrin Yayinla" />
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      style={{
        padding: "var(--space-5)",
        backgroundColor: "var(--color-linen)",
        borderLeft: `3px solid ${color}`,
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "28px",
          fontWeight: 600,
          color: "var(--color-ink)",
          lineHeight: 1,
          marginBottom: "var(--space-2)",
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: "11px",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "var(--color-taupe)",
        }}
      >
        {label}
      </div>
    </div>
  );
}

function QuickLink({
  to,
  icon: Icon,
  label,
}: {
  to: string;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <Link
      to={to}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--space-3)",
        padding: "var(--space-4)",
        backgroundColor: "var(--color-linen)",
        border: "1px solid var(--color-sand)",
        color: "var(--color-charcoal)",
        textDecoration: "none",
        fontSize: "13px",
        transition: "background-color 0.15s, border-color 0.15s",
      }}
    >
      <Icon size={16} />
      <span>{label}</span>
    </Link>
  );
}
