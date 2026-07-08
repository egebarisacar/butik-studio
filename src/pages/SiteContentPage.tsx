import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { SiteContent } from "@/types";

const LOCALES = ["tr", "en", "de", "ru", "uk"] as const;
const LOCALE_LABEL: Record<string, string> = { tr: "TR", en: "EN", de: "DE", ru: "RU", uk: "UK" };

// Bilinen içerik anahtarları
const CONTENT_KEYS = [
  { key: "announcement", label: "Duyuru Çubuğu" },
  { key: "legal.kvkk", label: "KVKK Aydınlatma" },
  { key: "legal.gizlilik", label: "Gizlilik ve Çerez" },
  { key: "legal.kullanim", label: "Kullanım Koşulları" },
  { key: "legal.satis", label: "Satış ve İade" },
];

export function SiteContentPage() {
  const [contents, setContents] = useState<Record<string, SiteContent>>({});
  const [activeKey, setActiveKey] = useState(CONTENT_KEYS[0].key);
  const [activeLocale, setActiveLocale] = useState<"tr" | "en" | "de" | "ru" | "uk">("tr");
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const { data } = await supabase
      .from("site_content")
      .select("*")
      .in(
        "key",
        CONTENT_KEYS.map((k) => k.key),
      );
    const map: Record<string, SiteContent> = {};
    for (const row of (data as SiteContent[]) ?? []) map[row.key] = row;
    setContents(map);
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const row = contents[activeKey];
    setValue((row?.value as Record<string, string>)?.[activeLocale] ?? "");
  }, [activeKey, activeLocale, contents]);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError(null);
    const existing = contents[activeKey];
    const newValue = {
      ...((existing?.value as Record<string, string>) ?? {}),
      [activeLocale]: value,
    };
    // Supabase istemcisi throw etmez — error alanı kontrol edilmezse
    // başarısız kayıt "Kaydedildi" gibi görünür (RLS/CHECK reddi dahil).
    const { error: upsertErr } = await supabase
      .from("site_content")
      .upsert({ key: activeKey, value: newValue }, { onConflict: "key" });
    if (upsertErr) {
      setError("Kaydedilemedi. Tekrar deneyin.");
    } else {
      await load();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  }

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "800px" }}>
      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "22px",
          color: "var(--color-ink)",
          marginBottom: "var(--space-6)",
        }}
      >
        İçerik
      </h1>

      {/* İçerik seçici */}
      <div
        style={{
          display: "flex",
          gap: "var(--space-2)",
          flexWrap: "wrap",
          marginBottom: "var(--space-5)",
        }}
      >
        {CONTENT_KEYS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveKey(key)}
            style={{
              padding: "var(--space-2) var(--space-4)",
              border:
                activeKey === key ? "1px solid var(--color-clay)" : "1px solid var(--color-sand)",
              background: activeKey === key ? "var(--color-clay)" : "transparent",
              color: activeKey === key ? "white" : "var(--color-charcoal)",
              fontFamily: "var(--font-sans)",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Dil sekmeleri */}
      <div
        style={{
          display: "flex",
          gap: 0,
          borderBottom: "1px solid var(--color-sand)",
          marginBottom: "var(--space-4)",
        }}
      >
        {LOCALES.map((loc) => (
          <button
            key={loc}
            type="button"
            onClick={() => setActiveLocale(loc)}
            style={{
              padding: "var(--space-2) var(--space-4)",
              border: "none",
              borderBottom:
                activeLocale === loc ? "2px solid var(--color-clay)" : "2px solid transparent",
              background: "transparent",
              fontFamily: "var(--font-sans)",
              fontSize: "11px",
              letterSpacing: "0.08em",
              color: activeLocale === loc ? "var(--color-clay)" : "var(--color-taupe)",
              cursor: "pointer",
            }}
          >
            {LOCALE_LABEL[loc]}
          </button>
        ))}
      </div>

      {/* Editör */}
      <div style={{ marginBottom: "var(--space-4)" }}>
        <p
          style={{ fontSize: "11px", color: "var(--color-taupe)", marginBottom: "var(--space-2)" }}
        >
          {activeKey === "announcement"
            ? "Vitrinin en üstündeki ince bantta görünür (tek satır). Boş bırakılırsa varsayılan slogan gösterilir."
            : activeLocale === "tr"
              ? "TR metni zorunludur; diğer diller boş bırakılırsa TR fallback görüntülenir."
              : "Boş bırakılırsa TR metni kullanılır. Çeviri pipeline K4 koruması: TR değişmemişse otomatik çeviri bu alanı ezmez."}
        </p>
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          style={{
            width: "100%",
            minHeight: "300px",
            padding: "var(--space-4)",
            border: "1px solid var(--color-sand)",
            borderRadius: 0,
            backgroundColor: "var(--color-linen)",
            fontFamily: "var(--font-sans)",
            fontSize: "13px",
            color: "var(--color-ink)",
            outline: "none",
            resize: "vertical",
            lineHeight: 1.7,
          }}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-4)" }}>
        <button
          onClick={() => void handleSave()}
          disabled={saving}
          style={{
            padding: "var(--space-2) var(--space-8)",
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
        {saved && <span style={{ fontSize: "12px", color: "var(--color-clay)" }}>Kaydedildi</span>}
        {error && <span style={{ fontSize: "12px", color: "var(--color-rust)" }}>{error}</span>}
      </div>
    </div>
  );
}
