import { BarChart3, ExternalLink } from "lucide-react";
import * as ST from "@/lib/styles";

export function AnalyticsPage() {
  const shareUrl = (import.meta.env.VITE_UMAMI_SHARE_URL ?? "").trim();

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
