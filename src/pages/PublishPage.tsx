import { useState, useEffect } from "react";
import { RefreshCw, CheckCircle, AlertCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function PublishPage() {
  const [triggering, setTriggering] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [lastTrigger, setLastTrigger] = useState<string | null>(null);

  async function loadLastTrigger() {
    const { data } = await supabase
      .from("rebuild_log")
      .select("triggered_at")
      .order("triggered_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) setLastTrigger((data as { triggered_at: string }).triggered_at);
  }

  useEffect(() => {
    void loadLastTrigger();
  }, []);

  async function handleTrigger() {
    setTriggering(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("trigger-rebuild");
      if (error) {
        let msg = "Hata olustu.";
        try {
          const ctx = (error as { context?: Response }).context;
          if (ctx) {
            const body = (await ctx.json()) as { error?: string };
            if (body.error) msg = body.error;
          }
        } catch {
          /* ignore parse errors */
        }
        setResult({ ok: false, message: msg });
      } else {
        setResult({
          ok: true,
          message: (data as { message?: string }).message ?? "Rebuild tetiklendi.",
        });
        void loadLastTrigger();
      }
    } catch {
      setResult({ ok: false, message: "Ag hatasi. Tekrar deneyin." });
    }
    setTriggering(false);
  }

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "600px" }}>
      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "22px",
          color: "var(--color-ink)",
          marginBottom: "var(--space-4)",
        }}
      >
        Yayinla
      </h1>
      <p
        style={{
          fontSize: "12px",
          color: "var(--color-taupe)",
          marginBottom: "var(--space-8)",
          lineHeight: 1.7,
        }}
      >
        Bu buton, GitHub Actions uzerinden vitrin sitesinin yeniden insa ve yayinlanmasini tetikler.
        Icerik degisiklikleri (urun, kategori, tema) vitrine yalniz rebuild sonrasi yansir. Ard arda
        tetikleme 5 dakika kilitlenir.
      </p>

      {lastTrigger && (
        <p
          style={{ fontSize: "11px", color: "var(--color-taupe)", marginBottom: "var(--space-6)" }}
        >
          Son rebuild: {new Date(lastTrigger).toLocaleString("tr-TR")}
        </p>
      )}

      <button
        onClick={() => void handleTrigger()}
        disabled={triggering}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          padding: "var(--space-4) var(--space-8)",
          backgroundColor: triggering ? "var(--color-taupe)" : "var(--color-ink)",
          color: "var(--color-bone)",
          border: "none",
          fontFamily: "var(--font-sans)",
          fontSize: "13px",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          cursor: triggering ? "default" : "pointer",
        }}
      >
        <RefreshCw
          size={14}
          style={{ animation: triggering ? "spin 1s linear infinite" : "none" }}
        />
        {triggering ? "Tetikleniyor..." : "Vitrini Yeniden Insa Et"}
      </button>

      {result && (
        <div
          style={{
            marginTop: "var(--space-6)",
            display: "flex",
            alignItems: "flex-start",
            gap: "var(--space-3)",
            padding: "var(--space-4)",
            border: `1px solid ${result.ok ? "var(--color-sand)" : "var(--color-rust)"}`,
            backgroundColor: result.ok ? "var(--color-linen)" : "rgba(140,59,46,0.06)",
          }}
        >
          {result.ok ? (
            <CheckCircle
              size={16}
              style={{ color: "var(--color-clay)", flexShrink: 0, marginTop: 1 }}
            />
          ) : (
            <AlertCircle
              size={16}
              style={{ color: "var(--color-rust)", flexShrink: 0, marginTop: 1 }}
            />
          )}
          <p
            style={{
              fontSize: "12px",
              color: result.ok ? "var(--color-charcoal)" : "var(--color-rust)",
              lineHeight: 1.5,
              margin: 0,
            }}
          >
            {result.message}
          </p>
        </div>
      )}

      <div
        style={{
          marginTop: "var(--space-10)",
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
          Rebuild Sureci
        </h3>
        <ol
          style={{
            fontSize: "12px",
            color: "var(--color-taupe)",
            lineHeight: 2,
            paddingLeft: "var(--space-5)",
            margin: 0,
          }}
        >
          <li>Studio, Supabase Edge Function&apos;a imzali istek gonderir</li>
          <li>Edge Function JWT + is_editor() dogrular, rate limit kontrol eder</li>
          <li>GitHub Actions workflow tetiklenir (repository_dispatch)</li>
          <li>Next.js statik export olusturulur, GitHub Pages&apos;e deploy edilir</li>
          <li>Toplam sure yakl. 2-4 dakika</li>
        </ol>
      </div>
    </div>
  );
}
