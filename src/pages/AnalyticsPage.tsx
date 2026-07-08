import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import * as ST from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { fetchOverview, fetchProductInterest, type Overview, type Range } from "@/lib/umami-share";
import type { LocaleContent } from "@/types";

type View = "urun-ilgisi" | "genel-pano";

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: "7d", label: "Son 7 Gün" },
  { value: "14d", label: "Son 2 Hafta" },
  { value: "30d", label: "Son 30 Gün" },
  { value: "90d", label: "Son 3 Ay" },
  { value: "180d", label: "Son 6 Ay" },
  { value: "365d", label: "Son 1 Yıl" },
];

export function AnalyticsPage() {
  const shareUrl = (import.meta.env.VITE_UMAMI_SHARE_URL ?? "").trim();
  const [view, setView] = useState<View>("urun-ilgisi");
  const [range, setRange] = useState<Range>("30d");

  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: "var(--space-2)",
          padding: "var(--space-6) var(--space-6) 0",
        }}
      >
        <ViewToggleButton active={view === "urun-ilgisi"} onClick={() => setView("urun-ilgisi")}>
          Ürün İlgisi
        </ViewToggleButton>
        <ViewToggleButton active={view === "genel-pano"} onClick={() => setView("genel-pano")}>
          Genel Pano
        </ViewToggleButton>
      </div>
      {shareUrl && (
        <div
          style={{
            display: "flex",
            gap: "var(--space-2)",
            flexWrap: "wrap",
            padding: "var(--space-4) var(--space-6) 0",
          }}
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setRange(opt.value)}
              style={opt.value === range ? ST.btnPrimary : ST.btnOutline}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
      {view === "urun-ilgisi" ? (
        <ProductInterestView shareUrl={shareUrl} range={range} />
      ) : (
        <GeneralDashboard shareUrl={shareUrl} range={range} />
      )}
    </div>
  );
}

function ViewToggleButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "var(--space-2) var(--space-4)",
        fontSize: "12px",
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        cursor: "pointer",
        background: "transparent",
        border: "none",
        borderBottom: active ? "2px solid var(--color-clay)" : "2px solid transparent",
        color: active ? "var(--color-ink)" : "var(--color-taupe)",
        fontFamily: "var(--font-sans)",
      }}
    >
      {children}
    </button>
  );
}

// ── Genel Pano (Faz 15 — yerel pano; gömülü pencere kaldırıldı) ─────────────

function EmptyShareState() {
  return (
    <div style={ST.pageWrap}>
      <h1 style={{ ...ST.pageTitle, marginBottom: "var(--space-6)" }}>Site Analizi</h1>
      <div
        style={{
          padding: "var(--space-5)",
          border: "1px solid var(--color-sand)",
          backgroundColor: "var(--color-bone)",
        }}
      >
        <h3
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "14px",
            color: "var(--color-charcoal)",
            marginBottom: "var(--space-3)",
          }}
        >
          Analitik panosu bağlı değil
        </h3>
        <ol
          style={{
            fontSize: "12px",
            color: "var(--color-taupe)",
            lineHeight: 2,
            paddingLeft: "var(--space-5)",
            margin: 0,
            marginBottom: "var(--space-4)",
          }}
        >
          <li>
            Umami Cloud &rarr; website Ayarlar &rarr; &quot;Share URL&quot; özelliğini etkinleştir
            &rarr; linki kopyala
          </li>
          <li>
            Vercel &rarr; Environment Variables &rarr; <code>VITE_UMAMI_SHARE_URL</code> = link
            &rarr; Redeploy
          </li>
        </ol>
        <p style={{ fontSize: "11px", color: "var(--color-taupe)", margin: 0 }}>
          Bu link herkese açıktır, sır değildir.
        </p>
      </div>
    </div>
  );
}

function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "0:00";
  const m = Math.floor(totalSeconds / 60);
  const s = Math.round(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function SummaryCards({ stats }: { stats: Overview["stats"] }) {
  if (!stats) return null;
  const bounceRate = stats.visits > 0 ? Math.round((stats.bounces / stats.visits) * 100) : 0;
  const avgDuration = stats.visits > 0 ? formatDuration(stats.totaltime / stats.visits) : "0:00";
  const cards: { label: string; value: string }[] = [
    { label: "Ziyaretçi", value: String(stats.visitors) },
    { label: "Görüntülenme", value: String(stats.pageviews) },
    { label: "Ziyaret", value: String(stats.visits) },
    { label: "Hemen Çıkma", value: `%${bounceRate}` },
    { label: "Ort. Süre", value: avgDuration },
  ];
  return (
    <div
      style={{
        display: "flex",
        gap: "var(--space-3)",
        flexWrap: "wrap",
        marginBottom: "var(--space-6)",
      }}
    >
      {cards.map((c) => (
        <div
          key={c.label}
          style={{
            flex: "1 1 140px",
            padding: "var(--space-4)",
            backgroundColor: "var(--color-linen)",
            border: "1px solid var(--color-sand)",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "24px",
              color: "var(--color-ink)",
            }}
          >
            {c.value}
          </div>
          <div
            style={{
              fontSize: "11px",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--color-taupe)",
              marginTop: "var(--space-1)",
            }}
          >
            {c.label}
          </div>
        </div>
      ))}
    </div>
  );
}

function DailyBars({ daily }: { daily: { x: string; y: number }[] }) {
  if (daily.length === 0) return null;
  const max = Math.max(1, ...daily.map((d) => d.y));
  return (
    <div style={{ marginBottom: "var(--space-6)" }}>
      <div style={ST.sectionTitle}>Günlük Görüntülenme</div>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "2px",
          height: "64px",
          overflowX: "auto",
          padding: "var(--space-2)",
          border: "1px solid var(--color-sand)",
          backgroundColor: "var(--color-bone)",
        }}
      >
        {daily.map((d) => (
          <div
            key={d.x}
            title={`${d.x.slice(0, 10)}: ${d.y}`}
            style={{
              width: "6px",
              flexShrink: 0,
              height: `${Math.max(2, (d.y / max) * 100)}%`,
              backgroundColor: "var(--color-clay)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function MetricTable({ title, rows }: { title: string; rows: { x: string; y: number }[] }) {
  return (
    <div>
      <div style={ST.sectionTitle}>{title}</div>
      {rows.length === 0 ? (
        <p style={ST.mutedText}>Henüz veri yok.</p>
      ) : (
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            border: "1px solid var(--color-sand)",
          }}
        >
          <tbody>
            {rows.map((r) => (
              <tr key={r.x} style={{ borderTop: "1px solid var(--color-sand)" }}>
                <Td>{r.x}</Td>
                <Td align="right">{r.y}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function GeneralDashboard({ shareUrl, range }: { shareUrl: string; range: Range }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Overview | null>(null);

  const load = useCallback(async () => {
    if (!shareUrl) return;
    setLoading(true);
    setError(null);
    try {
      setData(await fetchOverview(shareUrl, range));
    } catch {
      setError("Veri yüklenemedi.");
    }
    setLoading(false);
  }, [shareUrl, range]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!shareUrl) return <EmptyShareState />;

  return (
    <div style={{ padding: "var(--space-6)" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--space-4)",
          marginBottom: "var(--space-5)",
        }}
      >
        <div>
          <h1 style={{ ...ST.pageTitle, marginBottom: "var(--space-1)" }}>Site Analizi</h1>
          <p style={ST.mutedText}>Çerezsiz Umami analitiği — Genel Pano.</p>
        </div>
        <a
          href={shareUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
            fontSize: "12px",
            color: "var(--color-charcoal)",
            textDecoration: "none",
            whiteSpace: "nowrap",
            flexShrink: 0,
            marginTop: "var(--space-1)",
          }}
        >
          <ExternalLink size={14} />
          Umami'de aç
        </a>
      </div>

      {error ? (
        <div
          style={{ ...ST.errorBox, display: "flex", alignItems: "center", gap: "var(--space-3)" }}
        >
          <span>{error}</span>
          <button
            onClick={() => void load()}
            style={{ ...ST.btnIcon, textDecoration: "underline" }}
          >
            Tekrar dene
          </button>
        </div>
      ) : loading ? (
        <p style={ST.mutedText}>Yükleniyor...</p>
      ) : !data ? null : (
        <>
          <SummaryCards stats={data.stats} />
          <DailyBars daily={data.daily} />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "var(--space-5)",
            }}
          >
            <MetricTable title="En Çok Sayfalar" rows={data.pages} />
            <MetricTable title="Yönlendirenler" rows={data.referrers} />
            <MetricTable title="Ülkeler" rows={data.countries} />
            <MetricTable title="Şehirler" rows={data.cities} />
            <MetricTable title="Tarayıcı" rows={data.browsers} />
            <MetricTable title="İşletim Sistemi" rows={data.os} />
            <MetricTable title="Cihaz" rows={data.devices} />
            <MetricTable title="Olaylar" rows={data.events} />
          </div>
        </>
      )}
    </div>
  );
}

// ── Ürün İlgisi (Faz 14/15 — aralık AnalyticsPage ile paylaşımlı) ───────────

interface ProductRow {
  id: string;
  slug: string;
  name: LocaleContent;
  status: string;
}

interface InterestRow {
  slug: string;
  name: string;
  views: number;
  buys: number;
  wa: number;
}

function slugFromPath(path: string): string | null {
  const match = path.match(/\/urun\/([^/?#]+)/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function ProductInterestView({ shareUrl, range }: { shareUrl: string; range: Range }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<InterestRow[]>([]);

  const load = useCallback(async () => {
    if (!shareUrl) return;
    setLoading(true);
    setError(null);
    try {
      const [{ data: products, error: dbError }, interest] = await Promise.all([
        supabase.from("products").select("id,slug,name,status"),
        fetchProductInterest(shareUrl, range),
      ]);
      if (dbError) throw dbError;

      const viewsBySlug = new Map<string, number>();
      for (const u of interest.urls) {
        const slug = slugFromPath(u.x);
        if (!slug) continue;
        viewsBySlug.set(slug, (viewsBySlug.get(slug) ?? 0) + u.y);
      }
      const ev = (name: string) => interest.events.find((e) => e.x === name)?.y ?? 0;

      const built: InterestRow[] = ((products ?? []) as ProductRow[]).map((p) => ({
        slug: p.slug,
        name: p.name.tr ?? p.slug,
        views: viewsBySlug.get(p.slug) ?? 0,
        buys: ev(`satin-al-tiklama-${p.slug}`),
        wa: ev(`whatsapp-urun-${p.slug}`),
      }));
      built.sort((a, b) => b.views - a.views);
      setRows(built);
    } catch {
      setError("Veri yüklenemedi.");
    }
    setLoading(false);
  }, [shareUrl, range]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!shareUrl) {
    return (
      <div style={ST.pageWrap}>
        <h1 style={{ ...ST.pageTitle, marginBottom: "var(--space-4)" }}>Site Analizi</h1>
        <p style={ST.mutedText}>
          Önce Genel Pano'yu bağlayın: <code>VITE_UMAMI_SHARE_URL</code>
        </p>
      </div>
    );
  }

  const hasData = rows.some((r) => r.views > 0 || r.buys > 0 || r.wa > 0);

  return (
    <div style={ST.pageWrap}>
      <h1 style={{ ...ST.pageTitle, marginBottom: "var(--space-5)" }}>Site Analizi</h1>

      {error ? (
        <div
          style={{
            ...ST.errorBox,
            display: "flex",
            alignItems: "center",
            gap: "var(--space-3)",
          }}
        >
          <span>{error}</span>
          <button
            onClick={() => void load()}
            style={{ ...ST.btnIcon, textDecoration: "underline" }}
          >
            Tekrar dene
          </button>
        </div>
      ) : loading ? (
        <p style={ST.mutedText}>Yükleniyor...</p>
      ) : !hasData ? (
        <p style={ST.mutedText}>Henüz veri yok (Umami toplamaya devam ediyor).</p>
      ) : (
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            border: "1px solid var(--color-sand)",
          }}
        >
          <thead>
            <tr style={{ backgroundColor: "var(--color-linen)" }}>
              <Th>Ürün</Th>
              <Th align="right">Görüntülenme</Th>
              <Th align="right">Shopier'e Giden</Th>
              <Th align="right">WhatsApp</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.slug}
                style={{
                  backgroundColor: i === 0 ? "var(--color-linen)" : "transparent",
                  borderTop: "1px solid var(--color-sand)",
                }}
              >
                <Td>{r.name}</Td>
                <Td align="right">{r.views}</Td>
                <Td align="right">{r.buys}</Td>
                <Td align="right">{r.wa}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p style={{ ...ST.mutedText, marginTop: "var(--space-3)" }}>
        Sayılar linke tıklamaları gösterir; satın alma garantisi değildir.
      </p>
    </div>
  );
}

function Th({ children, align }: { children: ReactNode; align?: "left" | "right" }) {
  return (
    <th
      style={{
        textAlign: align ?? "left",
        padding: "var(--space-2) var(--space-3)",
        fontSize: "11px",
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: "var(--color-taupe)",
      }}
    >
      {children}
    </th>
  );
}

function Td({ children, align }: { children: ReactNode; align?: "left" | "right" }) {
  return (
    <td
      style={{
        textAlign: align ?? "left",
        padding: "var(--space-2) var(--space-3)",
        fontSize: "13px",
        color: "var(--color-charcoal)",
      }}
    >
      {children}
    </td>
  );
}
