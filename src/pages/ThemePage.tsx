import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { ThemeTokens } from "@/types";

// Renk token adları ve etiketleri (9A.3 + vitrin allow-list ile birebir)
const COLOR_TOKENS = [
  { key: "bone", label: "Bone (arka plan)" },
  { key: "linen", label: "Linen (kart/panel)" },
  { key: "sand", label: "Sand (kenarlık)" },
  { key: "taupe", label: "Taupe (ikincil metin)" },
  { key: "clay", label: "Clay (vurgu)" },
  { key: "charcoal", label: "Charcoal (metin)" },
  { key: "ink", label: "Ink (koyu metin)" },
  { key: "rust", label: "Rust (hata rengi)" },
] as const;

// Font whitelist (DB fonksiyon allowlist ile birebir)
const FONT_DISPLAY_OPTIONS = ["Playfair Display", "Lora", "Cormorant Garamond", "Georgia", "serif"];
const FONT_SANS_OPTIONS = ["Montserrat", "Inter", "Nunito", "Lato", "sans-serif"];

const DEFAULT_TOKENS: ThemeTokens = {
  colors: {
    bone: "#F6F4EF",
    linen: "#ECE8DF",
    sand: "#D8D2C4",
    taupe: "#9C8E78",
    clay: "#A67C52",
    charcoal: "#26231F",
    ink: "#121110",
    rust: "#8C3B2E",
  },
  fonts: { display: "Playfair Display", sans: "Montserrat" },
  spacing: {},
  radius: {},
};

export function ThemePage() {
  const [tokens, setTokens] = useState<ThemeTokens>(DEFAULT_TOKENS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("theme_tokens")
        .select("colors,fonts,spacing,radius")
        .eq("id", 1)
        .maybeSingle();
      if (data) {
        setTokens({
          colors: { ...DEFAULT_TOKENS.colors, ...(data as ThemeTokens).colors },
          fonts: { ...DEFAULT_TOKENS.fonts, ...(data as ThemeTokens).fonts },
          spacing: (data as ThemeTokens).spacing ?? {},
          radius: (data as ThemeTokens).radius ?? {},
        });
      }
    }
    void load();
  }, []);

  function setColor(key: string, val: string) {
    setTokens((t) => ({ ...t, colors: { ...t.colors, [key]: val } }));
  }

  function setFont(key: string, val: string) {
    setTokens((t) => ({ ...t, fonts: { ...t.fonts, [key]: val } }));
  }

  // Değerleri hex regex ile doğrula (DB CHECK ile aynı kural — ikinci katman)
  function validateColors(): boolean {
    for (const [, val] of Object.entries(tokens.colors)) {
      if (!/^#[0-9a-fA-F]{6}$/.test(val)) return false;
    }
    return true;
  }

  async function handleSave() {
    setError(null);
    if (!validateColors()) {
      setError("Gecersiz renk degeri var. Tum renkler #rrggbb formatinda olmalidir.");
      return;
    }
    setSaving(true);
    try {
      const { error: upsertErr } = await supabase.from("theme_tokens").upsert(
        {
          id: 1,
          colors: tokens.colors,
          fonts: tokens.fonts,
          spacing: tokens.spacing,
          radius: tokens.radius,
        },
        { onConflict: "id" },
      );
      if (upsertErr) throw upsertErr;
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError("Kaydedilemedi. Tekrar deneyin.");
    }
    setSaving(false);
  }

  async function handleReset() {
    if (!confirm("Tasarım token'larini varsayılana sıfırlamak istediginizden emin misiniz?"))
      return;
    setTokens(DEFAULT_TOKENS);
  }

  const sectionTitle: React.CSSProperties = {
    fontFamily: "var(--font-display)",
    fontSize: "14px",
    color: "var(--color-taupe)",
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    marginBottom: "var(--space-4)",
  };

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "700px" }}>
      <div style={{ marginBottom: "var(--space-8)" }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "22px",
            color: "var(--color-ink)",
            marginBottom: "var(--space-2)",
          }}
        >
          Tasarim
        </h1>
        <p style={{ fontSize: "12px", color: "var(--color-taupe)" }}>
          Tier 1: Renk paleti ve font secimi. Vitrin rebuild sonrasi guncellenir. Serbest
          CSS/HTML/JS girilmez — yalniz token degerleri.
        </p>
      </div>

      {/* Renk paleti */}
      <div style={{ marginBottom: "var(--space-10)" }}>
        <h2 style={sectionTitle}>Renk Paleti</h2>
        <div style={{ display: "grid", gap: "var(--space-4)" }}>
          {COLOR_TOKENS.map(({ key, label }) => (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: "var(--space-4)" }}>
              {/* Renk önizleme */}
              <div
                style={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  backgroundColor: tokens.colors[key] ?? "#cccccc",
                  border: "1px solid var(--color-sand)",
                }}
              />
              {/* Hex giriş */}
              <div style={{ flex: 1 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "var(--color-taupe)",
                    marginBottom: "var(--space-1)",
                  }}
                  htmlFor={`color-${key}`}
                >
                  {label}
                </label>
                <input
                  id={`color-${key}`}
                  type="text"
                  value={tokens.colors[key] ?? ""}
                  onChange={(e) => setColor(key, e.target.value)}
                  placeholder="#rrggbb"
                  maxLength={7}
                  style={{
                    width: "140px",
                    padding: "var(--space-2) var(--space-3)",
                    border: "1px solid var(--color-sand)",
                    borderRadius: 0,
                    backgroundColor: "var(--color-linen)",
                    fontFamily: "var(--font-sans)",
                    fontSize: "13px",
                    color: "var(--color-ink)",
                    outline: "none",
                  }}
                />
              </div>
              {/* Native color picker (yardımcı) */}
              <input
                type="color"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(tokens.colors[key] ?? "")
                    ? tokens.colors[key]
                    : "#000000"
                }
                onChange={(e) => setColor(key, e.target.value)}
                title="Renk sec"
                style={{
                  width: 32,
                  height: 32,
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Fontlar */}
      <div style={{ marginBottom: "var(--space-10)" }}>
        <h2 style={sectionTitle}>Fontlar</h2>
        <div style={{ display: "grid", gap: "var(--space-4)" }}>
          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--color-taupe)",
                marginBottom: "var(--space-2)",
              }}
            >
              Baslik Fontu (display)
            </label>
            <div
              style={{
                marginBottom: "var(--space-2)",
                fontFamily: tokens.fonts.display ?? "serif",
                fontSize: "20px",
                color: "var(--color-ink)",
              }}
            >
              Manavgat Butik
            </div>
            <select
              value={tokens.fonts.display ?? "Playfair Display"}
              onChange={(e) => setFont("display", e.target.value)}
              style={{
                padding: "var(--space-2) var(--space-3)",
                border: "1px solid var(--color-sand)",
                borderRadius: 0,
                backgroundColor: "var(--color-linen)",
                fontFamily: "var(--font-sans)",
                fontSize: "13px",
                outline: "none",
              }}
            >
              {FONT_DISPLAY_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: "11px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--color-taupe)",
                marginBottom: "var(--space-2)",
              }}
            >
              Metin Fontu (sans)
            </label>
            <div
              style={{
                marginBottom: "var(--space-2)",
                fontFamily: tokens.fonts.sans ?? "sans-serif",
                fontSize: "14px",
                color: "var(--color-charcoal)",
              }}
            >
              Koleksiyonlarimizi kesfet — zarif, dogal, kalici.
            </div>
            <select
              value={tokens.fonts.sans ?? "Montserrat"}
              onChange={(e) => setFont("sans", e.target.value)}
              style={{
                padding: "var(--space-2) var(--space-3)",
                border: "1px solid var(--color-sand)",
                borderRadius: 0,
                backgroundColor: "var(--color-linen)",
                fontFamily: "var(--font-sans)",
                fontSize: "13px",
                outline: "none",
              }}
            >
              {FONT_SANS_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <p
          style={{
            fontSize: "12px",
            color: "var(--color-rust)",
            padding: "var(--space-2) var(--space-3)",
            border: "1px solid var(--color-rust)",
            backgroundColor: "rgba(140,59,46,0.06)",
            marginBottom: "var(--space-4)",
          }}
        >
          {error}
        </p>
      )}

      <div
        style={{ display: "flex", alignItems: "center", gap: "var(--space-4)", flexWrap: "wrap" }}
      >
        <button
          onClick={() => void handleSave()}
          disabled={saving}
          style={{
            padding: "var(--space-3) var(--space-8)",
            backgroundColor: saving ? "var(--color-taupe)" : "var(--color-ink)",
            color: "var(--color-bone)",
            border: "none",
            fontFamily: "var(--font-sans)",
            fontSize: "12px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: saving ? "default" : "pointer",
          }}
        >
          {saving ? "Kaydediliyor..." : "Kaydet"}
        </button>
        <button
          onClick={() => void handleReset()}
          style={{
            padding: "var(--space-3) var(--space-6)",
            border: "1px solid var(--color-sand)",
            background: "transparent",
            fontFamily: "var(--font-sans)",
            fontSize: "12px",
            cursor: "pointer",
            color: "var(--color-charcoal)",
          }}
        >
          Varsayilana Sifirla
        </button>
        {saved && (
          <span style={{ fontSize: "12px", color: "var(--color-clay)" }}>
            Kaydedildi. Vitrin rebuild ile guncellenir.
          </span>
        )}
      </div>
    </div>
  );
}
