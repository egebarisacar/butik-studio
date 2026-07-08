import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BarChart3, ExternalLink } from "lucide-react";
import * as ST from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { fetchProductInterest, type Range } from "@/lib/umami-share";
import type { LocaleContent } from "@/types";

type View = "urun-ilgisi" | "genel-pano";

export function AnalyticsPage() {
  const shareUrl = (import.meta.env.VITE_UMAMI_SHARE_URL ?? "").trim();
  const [view, setView] = useState<View>("urun-ilgisi");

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
          Urun Ilgisi
        </ViewToggleButton>
        <ViewToggleButton active={view === "genel-pano"} onClick={() => setView("genel-pano")}>
          Genel Pano
        </ViewToggleButton>
      </div>
      {view === "urun-ilgisi" ? (
        <ProductInterestView shareUrl={shareUrl} />
      ) : (
        <GeneralDashboard shareUrl={shareUrl} />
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

// ── Genel Pano (Faz 13 — DEĞİŞMEZ) ──────────────────────────────────────────

function GeneralDashboard({ shareUrl }: { shareUrl: string }) {
  if (!shareUrl) {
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-3)",
              marginBottom: "var(--space-3)",
            }}
          >
            <BarChart3 size={18} style={{ color: "var(--color-taupe)", flexShrink: 0 }} />
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "14px",
                color: "var(--color-charcoal)",
              }}
            >
              Analitik panosu bagli degil
            </h3>
          </div>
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
              Umami Cloud &rarr; website Ayarlar &rarr; &quot;Share URL&quot; ozelligini etkinlestir
              &rarr; linki kopyala
            </li>
            <li>
              Vercel &rarr; Environment Variables &rarr; <code>VITE_UMAMI_SHARE_URL</code> = link
              &rarr; Redeploy
            </li>
          </ol>
          <p style={{ fontSize: "11px", color: "var(--color-taupe)", margin: 0 }}>
            Bu link herkese aciktir, sir degildir.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "var(--space-6)" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--space-4)",
          marginBottom: "var(--space-4)",
        }}
      >
        <div>
          <h1 style={{ ...ST.pageTitle, marginBottom: "var(--space-1)" }}>Site Analizi</h1>
          <p style={ST.mutedText}>
            Cerezsiz Umami analitigi. Pano yuklenmezse &quot;Yeni sekmede ac&quot;i kullanin.
          </p>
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
          Yeni sekmede ac
        </a>
      </div>
      <iframe
        src={shareUrl}
        title="Umami Site Analizi"
        loading="lazy"
        style={{
          width: "100%",
          height: "calc(100dvh - 150px)",
          minHeight: 520,
          border: "none",
          backgroundColor: "var(--color-linen)",
        }}
      />
    </div>
  );
}

// ── Urun Ilgisi (Faz 14) ─────────────────────────────────────────────────────

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: "7d", label: "Son 7 Gun" },
  { value: "30d", label: "Son 30 Gun" },
  { value: "365d", label: "Son 1 Yil" },
];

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

function ProductInterestView({ shareUrl }: { shareUrl: string }) {
  const [range, setRange] = useState<Range>("30d");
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
      setError("Veri yuklenemedi.");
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
          Once Genel Pano&apos;yu baglayin: <code>VITE_UMAMI_SHARE_URL</code>
        </p>
      </div>
    );
  }

  const hasData = rows.some((r) => r.views > 0 || r.buys > 0 || r.wa > 0);

  return (
    <div style={ST.pageWrap}>
      <h1 style={{ ...ST.pageTitle, marginBottom: "var(--space-4)" }}>Site Analizi</h1>

      <div style={{ display: "flex", gap: "var(--space-2)", marginBottom: "var(--space-5)" }}>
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
        <p style={ST.mutedText}>Yukleniyor...</p>
      ) : !hasData ? (
        <p style={ST.mutedText}>Henuz veri yok (Umami toplamaya devam ediyor).</p>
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
              <Th>Urun</Th>
              <Th align="right">Goruntulenme</Th>
              <Th align="right">Satin-Al</Th>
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
