import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Tag,
  SlidersHorizontal,
  Send,
  TriangleAlert,
  History,
  Palette,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useEditor } from "@/hooks/useEditor";
import * as ST from "@/lib/styles";

interface ProductRow {
  id: string;
  status: string;
  images: string[] | null;
  shopier_url: string | null;
  category_id: string | null;
  stock_quantity: number;
}

interface AuditRow {
  id: number;
  action: string;
  table_name: string;
  created_at: string;
}

interface Stats {
  products: { active: number; draft: number; archived: number };
  categories: number;
  warnings: { label: string; count: number; to: string }[];
}

const ACTION_LABEL: Record<string, string> = {
  insert: "eklendi",
  update: "güncellendi",
  delete: "silindi",
};

const TABLE_LABEL: Record<string, string> = {
  products: "Ürün",
  categories: "Kategori",
  theme_tokens: "Tema",
  site_content: "İçerik",
  layout_config: "Düzen",
  theme_presets: "Preset",
  site_images: "Site görseli",
};

export function DashboardPage() {
  const editorState = useEditor();
  const [stats, setStats] = useState<Stats | null>(null);
  const [lastRebuild, setLastRebuild] = useState<string | null>(null);
  const [activity, setActivity] = useState<AuditRow[]>([]);

  useEffect(() => {
    async function loadStats() {
      const [{ data: products }, { count: catCount }, { data: rebuild }, { data: audit }] =
        await Promise.all([
          supabase
            .from("products")
            .select("id,status,images,shopier_url,category_id,stock_quantity"),
          supabase.from("categories").select("*", { count: "exact", head: true }),
          supabase
            .from("rebuild_log")
            .select("triggered_at")
            .order("triggered_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from("audit_log")
            .select("id,action,table_name,created_at")
            .order("created_at", { ascending: false })
            .limit(8),
        ]);

      if (products) {
        const rows = products as ProductRow[];
        const active = rows.filter((p) => p.status === "active");
        const draft = rows.filter((p) => p.status === "draft").length;
        const archived = rows.filter((p) => p.status === "archived").length;

        // İçerik sağlık uyarıları — yayındaki ürünlerde eksik veri
        const warnings = [
          {
            label: "Görselsiz yayında ürün",
            count: active.filter((p) => !p.images || p.images.length === 0).length,
            to: "/urunler",
          },
          {
            label: "Shopier linki olmayan yayında ürün",
            count: active.filter((p) => !p.shopier_url).length,
            to: "/urunler",
          },
          {
            label: "Kategorisiz yayında ürün",
            count: active.filter((p) => !p.category_id).length,
            to: "/urunler",
          },
          {
            label: "Stoğu tükenen yayında ürün",
            count: active.filter((p) => p.stock_quantity === 0).length,
            to: "/urunler",
          },
        ].filter((w) => w.count > 0);

        setStats({
          products: { active: active.length, draft, archived },
          categories: catCount ?? 0,
          warnings,
        });
      }
      if (rebuild) setLastRebuild((rebuild as { triggered_at: string }).triggered_at);
      if (audit) setActivity(audit as AuditRow[]);
    }
    void loadStats();
  }, []);

  const email = editorState.status === "editor" ? editorState.user.email : "";

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "800px" }}>
      <div style={{ marginBottom: "var(--space-8)" }}>
        <h1 style={{ ...ST.pageTitle, fontSize: "24px", marginBottom: "var(--space-1)" }}>Pano</h1>
        <p style={ST.mutedText}>
          {email}
          {lastRebuild && (
            <span> &middot; Son yayın: {new Date(lastRebuild).toLocaleString("tr-TR")}</span>
          )}
        </p>
      </div>

      {/* Hızlı istatistikler */}
      {stats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
            gap: "var(--space-4)",
            marginBottom: "var(--space-8)",
          }}
        >
          <StatCard label="Yayında Ürün" value={stats.products.active} color="var(--color-clay)" />
          <StatCard label="Taslak" value={stats.products.draft} color="var(--color-taupe)" />
          <StatCard label="Arşivlendi" value={stats.products.archived} color="var(--color-sand)" />
          <StatCard label="Kategori" value={stats.categories} color="var(--color-charcoal)" />
        </div>
      )}

      {/* İçerik sağlık uyarıları */}
      {stats && stats.warnings.length > 0 && (
        <div style={{ marginBottom: "var(--space-8)" }}>
          <h2 style={ST.sectionTitle}>İçerik Uyarıları</h2>
          <div style={{ display: "grid", gap: "var(--space-2)" }}>
            {stats.warnings.map((w) => (
              <Link
                key={w.label}
                to={w.to}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-3)",
                  padding: "var(--space-3) var(--space-4)",
                  border: "1px solid var(--color-sand)",
                  backgroundColor: "var(--color-linen)",
                  textDecoration: "none",
                  color: "var(--color-charcoal)",
                  fontSize: "13px",
                }}
              >
                <TriangleAlert size={14} style={{ color: "var(--color-rust)", flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{w.label}</span>
                <span style={{ fontWeight: 600 }}>{w.count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Hızlı erişim */}
      <div style={{ marginBottom: "var(--space-8)" }}>
        <h2 style={ST.sectionTitle}>Hızlı Erişim</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: "var(--space-3)",
          }}
        >
          <QuickLink to="/urunler/yeni" icon={Package} label="Yeni Ürün Ekle" />
          <QuickLink to="/kategoriler" icon={Tag} label="Kategoriler" />
          <QuickLink to="/filtreler" icon={SlidersHorizontal} label="Filtreler" />
          <QuickLink to="/tasarim" icon={Palette} label="Tasarım" />
          <QuickLink to="/yayinla" icon={Send} label="Vitrin Yayınla" />
        </div>
      </div>

      {/* Son işlemler (audit_log) */}
      {activity.length > 0 && (
        <div>
          <h2 style={ST.sectionTitle}>Son İşlemler</h2>
          <div style={{ border: "1px solid var(--color-sand)" }}>
            {activity.map((a, i) => (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-3)",
                  padding: "var(--space-2) var(--space-4)",
                  borderTop: i === 0 ? "none" : "1px solid var(--color-linen)",
                  backgroundColor: "white",
                  fontSize: "12px",
                }}
              >
                <History size={12} style={{ color: "var(--color-taupe)", flexShrink: 0 }} />
                <span style={{ flex: 1, color: "var(--color-charcoal)" }}>
                  {TABLE_LABEL[a.table_name] ?? a.table_name} {ACTION_LABEL[a.action] ?? a.action}
                </span>
                <span style={{ color: "var(--color-taupe)", fontSize: "11px" }}>
                  {new Date(a.created_at).toLocaleString("tr-TR")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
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
