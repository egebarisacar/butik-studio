import { useState, useEffect } from "react";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import type { StoreSettings } from "@/types";

// Telefon: +, rakam, bosluk, parantez, tire — 7-25 karakter
const PHONE_RE = /^\+?[0-9\s()-]{7,25}$/;

const SettingsSchema = z.object({
  phone: z.string().regex(PHONE_RE, "Gecersiz telefon numarasi").optional().or(z.literal("")),
  whatsapp_number: z
    .string()
    .regex(PHONE_RE, "Gecersiz WhatsApp numarasi")
    .optional()
    .or(z.literal("")),
  address: z.string().max(300).optional().or(z.literal("")),
  instagram_url: z.string().url("Gecersiz URL").optional().or(z.literal("")),
  shopier_store_url: z.string().url("Gecersiz URL").optional().or(z.literal("")),
});

const S = {
  label: {
    display: "block",
    fontSize: "11px",
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: "var(--color-taupe)",
    marginBottom: "var(--space-1)",
  },
  input: {
    padding: "var(--space-2) var(--space-3)",
    border: "1px solid var(--color-sand)",
    borderRadius: 0,
    backgroundColor: "var(--color-linen)",
    fontFamily: "var(--font-sans)",
    fontSize: "13px",
    outline: "none",
    color: "var(--color-ink)",
    width: "100%",
  },
};

export function StoreSettingsPage() {
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [instagram, setInstagram] = useState("");
  const [shopierUrl, setShopierUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
      if (data) {
        const d = data as StoreSettings;
        setPhone(d.phone ?? "");
        setWhatsapp(d.whatsapp_number ?? "");
        setAddress(d.address ?? "");
        setInstagram(d.instagram_url ?? "");
        setShopierUrl(d.shopier_store_url ?? "");
      }
    })();
  }, []);

  async function handleSave() {
    setError(null);
    const result = SettingsSchema.safeParse({
      phone: phone || undefined,
      whatsapp_number: whatsapp || undefined,
      address: address || undefined,
      instagram_url: instagram || undefined,
      shopier_store_url: shopierUrl || undefined,
    });
    if (!result.success) {
      setError(result.error.errors[0]?.message ?? "Gecersiz deger.");
      return;
    }
    setSaving(true);
    try {
      const { error: upsertErr } = await supabase.from("store_settings").upsert(
        {
          id: 1,
          phone: phone || null,
          whatsapp_number: whatsapp || null,
          address: address || null,
          instagram_url: instagram || null,
          shopier_store_url: shopierUrl || null,
        },
        { onConflict: "id" },
      );
      if (upsertErr) throw upsertErr;
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("Kaydedilemedi. Tekrar deneyin.");
    }
    setSaving(false);
  }

  const fields = [
    { label: "Telefon", value: phone, set: setPhone, placeholder: "+90 551 276 02 07" },
    { label: "WhatsApp Numarasi", value: whatsapp, set: setWhatsapp, placeholder: "+905512760207" },
    {
      label: "Adres",
      value: address,
      set: setAddress,
      placeholder: "Kumkoy Mah., Manavgat, Antalya",
    },
    {
      label: "Instagram URL",
      value: instagram,
      set: setInstagram,
      placeholder: "https://instagram.com/...",
    },
    {
      label: "Shopier Magaza URL",
      value: shopierUrl,
      set: setShopierUrl,
      placeholder: "https://www.shopier.com/...",
    },
  ];

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "600px" }}>
      <div style={{ marginBottom: "var(--space-8)" }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "22px",
            color: "var(--color-ink)",
            marginBottom: "var(--space-2)",
          }}
        >
          Magaza Ayarlari
        </h1>
        <p style={{ fontSize: "12px", color: "var(--color-taupe)" }}>
          Iletisim bilgileri ve baglantilar. Degisiklikler vitrin rebuild ile guncellenir.
        </p>
      </div>

      <div style={{ display: "grid", gap: "var(--space-5)", marginBottom: "var(--space-8)" }}>
        {fields.map(({ label, value, set, placeholder }) => (
          <div key={label}>
            <label style={S.label}>{label}</label>
            <input
              type="text"
              value={value}
              onChange={(e) => set(e.target.value)}
              placeholder={placeholder}
              style={S.input}
            />
          </div>
        ))}
      </div>

      {error && (
        <div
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
        </div>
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
        {saved && (
          <span style={{ fontSize: "12px", color: "var(--color-clay)" }}>
            Kaydedildi. Yayinla ile vitrini guncelle.
          </span>
        )}
      </div>
    </div>
  );
}
