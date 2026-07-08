import { useState, useEffect, useRef } from "react";
import {
  TriangleAlert,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  RotateCcw,
  Upload,
  Trash2,
} from "lucide-react";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import type {
  ThemeTokens,
  ThemeTypography,
  LayoutConfig,
  SectionConfig,
  SectionKey,
  ColorRole,
  SiteImageKey,
  ThemePreset,
} from "@/types";

// ── Allow-list'ler ────────────────────────────────────────────────────────────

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

const FONT_DISPLAY_OPTIONS = ["Playfair Display", "Lora", "Cormorant Garamond", "Georgia", "serif"];
const FONT_SANS_OPTIONS = ["Montserrat", "Inter", "Nunito", "Lato", "sans-serif"];
const COLOR_ROLE_OPTIONS: ColorRole[] = [
  "bone",
  "linen",
  "sand",
  "taupe",
  "clay",
  "charcoal",
  "ink",
];

const SECTION_LABELS: Record<SectionKey, string> = {
  hero: "Hero (tam genişlik banner)",
  category_tiles: "Kategori Kutuları",
  collection: "Koleksiyon (ürünler)",
  editorial: "Editoryal Bant",
  about_teaser: "Hakkımızda Özet",
  map: "Harita",
  footer_cta: "Alt CTA",
};

const SECTION_VARIANTS: Record<SectionKey, string[]> = {
  hero: ["full_image", "split", "minimal"],
  category_tiles: ["image", "overlay", "text"],
  collection: ["grid", "list"],
  editorial: ["image_left", "image_right", "text_only"],
  about_teaser: ["band", "hidden_inline"],
  map: ["embed", "static"],
  footer_cta: ["shopier", "shopier_whatsapp"],
};

const SITE_IMAGE_LABELS: Record<SiteImageKey, string> = {
  hero: "Hero arka plan",
  tile_1: "Kategori 1 görseli",
  tile_2: "Kategori 2 görseli",
  tile_3: "Kategori 3 görseli",
  editorial: "Editoryal görsel",
  about: "Hakkımızda görseli",
};

const SITE_IMAGE_KEYS: SiteImageKey[] = [
  "hero",
  "tile_1",
  "tile_2",
  "tile_3",
  "editorial",
  "about",
];

// ── Zod doğrulama ─────────────────────────────────────────────────────────────

const TypographySchema = z.object({
  heading_scale: z.enum(["sm", "md", "lg"]).optional(),
  tracking: z.enum(["normal", "wide", "widest"]).optional(),
  uppercase_labels: z.enum(["true", "false"]).optional(),
  button_style: z.enum(["outline", "solid", "ghost"]).optional(),
});

// ── WCAG AA kontrast yardımcısı ───────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex);
  if (!m) return null;
  return [
    parseInt(m[1].slice(0, 2), 16),
    parseInt(m[1].slice(2, 4), 16),
    parseInt(m[1].slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const s = [r, g, b].map((c) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
}

function contrastRatio(hex1: string, hex2: string): number | null {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  if (!c1 || !c2) return null;
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

// ── Defaults ──────────────────────────────────────────────────────────────────

const DEFAULT_COLORS: Record<string, string> = {
  bone: "#F6F4EF",
  linen: "#ECE8DF",
  sand: "#D8D2C4",
  taupe: "#9C8E78",
  clay: "#A67C52",
  charcoal: "#26231F",
  ink: "#121110",
  rust: "#8C3B2E",
};
const DEFAULT_FONTS = { display: "Playfair Display", sans: "Montserrat" };
const DEFAULT_TYPOGRAPHY: ThemeTypography = {
  heading_scale: "md",
  tracking: "wide",
  uppercase_labels: "true",
  button_style: "outline",
};
const DEFAULT_SECTIONS: SectionConfig[] = [
  { key: "hero", variant: "full_image", visible: true, bg: "charcoal", fg: "bone", sort_order: 1 },
  { key: "category_tiles", variant: "image", visible: true, bg: "linen", fg: "ink", sort_order: 2 },
  { key: "collection", variant: "grid", visible: true, bg: "bone", fg: "ink", sort_order: 3 },
  { key: "editorial", variant: "text_only", visible: true, bg: "linen", fg: "ink", sort_order: 4 },
  { key: "about_teaser", variant: "band", visible: false, bg: "linen", fg: "ink", sort_order: 5 },
  { key: "map", variant: "embed", visible: false, bg: "bone", fg: "ink", sort_order: 6 },
  { key: "footer_cta", variant: "shopier", visible: false, bg: "bone", fg: "ink", sort_order: 7 },
];

// ── Ortak stil sabitleri ───────────────────────────────────────────────────────

const S = {
  label: {
    display: "block",
    fontSize: "11px",
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: "var(--color-taupe)",
    marginBottom: "var(--space-1)",
  },
  select: {
    padding: "var(--space-2) var(--space-3)",
    border: "1px solid var(--color-sand)",
    borderRadius: 0,
    backgroundColor: "var(--color-linen)",
    fontFamily: "var(--font-sans)",
    fontSize: "13px",
    outline: "none",
    color: "var(--color-ink)",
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
  sectionTitle: {
    fontFamily: "var(--font-display)",
    fontSize: "14px",
    color: "var(--color-taupe)",
    letterSpacing: "0.12em",
    textTransform: "uppercase" as const,
    marginBottom: "var(--space-4)",
  },
  errorBox: {
    fontSize: "12px",
    color: "var(--color-rust)",
    padding: "var(--space-2) var(--space-3)",
    border: "1px solid var(--color-rust)",
    backgroundColor: "rgba(140,59,46,0.06)",
    marginBottom: "var(--space-4)",
  },
};

const BTN_PRIMARY = {
  padding: "var(--space-3) var(--space-8)",
  backgroundColor: "var(--color-ink)",
  color: "var(--color-bone)",
  border: "none",
  fontFamily: "var(--font-sans)",
  fontSize: "12px",
  letterSpacing: "0.1em",
  textTransform: "uppercase" as const,
  cursor: "pointer",
};
const BTN_OUTLINE = {
  padding: "var(--space-3) var(--space-6)",
  border: "1px solid var(--color-sand)",
  background: "transparent",
  fontFamily: "var(--font-sans)",
  fontSize: "12px",
  cursor: "pointer",
  color: "var(--color-charcoal)",
};

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

async function fileToWebP(file: File, maxPx = 1600): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("canvas blob failed"))),
        "image/webp",
        0.88,
      );
    };
    img.onerror = reject;
    img.src = url;
  });
}

// ── Tab type ─────────────────────────────────────────────────────────────────

type Tab = "colors" | "typography" | "layout" | "images" | "presets" | "rollback";

// ── Ana bileşen ───────────────────────────────────────────────────────────────

export function DesignPage() {
  const [tab, setTab] = useState<Tab>("colors");

  // Draft state
  const [colors, setColors] = useState<Record<string, string>>(DEFAULT_COLORS);
  const [fonts, setFonts] = useState(DEFAULT_FONTS);
  const [typo, setTypo] = useState<ThemeTypography>(DEFAULT_TYPOGRAPHY);
  const [sections, setSections] = useState<SectionConfig[]>(DEFAULT_SECTIONS);
  const [density, setDensity] = useState<LayoutConfig["density"]>("balanced");
  const [gridCols, setGridCols] = useState<2 | 3 | 4>(3);
  const [cardStyle, setCardStyle] = useState<LayoutConfig["card_style"]>("bordered");
  // Migration 0018 kontrolleri
  const [motion, setMotion] = useState<NonNullable<LayoutConfig["motion"]>>("on");
  const [heroHeight, setHeroHeight] =
    useState<NonNullable<LayoutConfig["hero_height"]>>("standard");
  const [cardRatio, setCardRatio] = useState<NonNullable<LayoutConfig["card_ratio"]>>("portrait");

  // Görseller: DB path + public URL (path eski dosya temizliği/kaldırma için gerekli)
  const [siteImages, setSiteImages] = useState<
    Partial<Record<SiteImageKey, { url: string; path: string }>>
  >({});

  // Presets
  const [presets, setPresets] = useState<ThemePreset[]>([]);
  const [presetName, setPresetName] = useState("");

  // Audit for rollback
  const [auditRows, setAuditRows] = useState<
    { id: number; table_name: string; old_data: unknown; created_at: string }[]
  >([]);

  // Status
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<SiteImageKey | null>(null);
  const [loaded, setLoaded] = useState(false);

  const fileRefs = useRef<Partial<Record<SiteImageKey, HTMLInputElement | null>>>({});

  // ── Kaydedilmemiş değişiklik takibi (snapshot karşılaştırması) ─────────────
  // İlk yükleme sonrası ilk render'da anlık görüntü alınır; sonraki her fark
  // "dirty" sayılır. Kaydetme başarılı olunca görüntü tazelenir.
  const initialSnapRef = useRef<string | null>(null);
  const snap = JSON.stringify({
    colors,
    fonts,
    typo,
    sections,
    density,
    gridCols,
    cardStyle,
    motion,
    heroHeight,
    cardRatio,
  });
  const dirty = initialSnapRef.current !== null && initialSnapRef.current !== snap;

  useEffect(() => {
    if (loaded && initialSnapRef.current === null) initialSnapRef.current = snap;
  }, [loaded, snap]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // ── Load from DB ────────────────────────────────────────────────────────────
  useEffect(() => {
    void (async () => {
      const [tokensRes, layoutRes, imgRes, presetsRes, auditRes] = await Promise.all([
        supabase
          .from("theme_tokens")
          .select("colors,fonts,spacing,radius,typography")
          .eq("id", 1)
          .maybeSingle(),
        // select("*"): migration 0018 kolonları eski DB'de yokken açık liste
        // tüm satırı düşürürdü; "*" eksik kolonu yok sayar (vitrinle aynı desen)
        supabase.from("layout_config").select("*").eq("id", 1).maybeSingle(),
        supabase.from("site_images").select("key,path"),
        supabase.from("theme_presets").select("*").order("created_at", { ascending: false }),
        supabase
          .from("audit_log")
          .select("id,table_name,old_data,created_at")
          .in("table_name", ["theme_tokens", "layout_config", "site_images"])
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      if (tokensRes.data) {
        const d = tokensRes.data as ThemeTokens;
        setColors({ ...DEFAULT_COLORS, ...d.colors });
        setFonts({
          display: d.fonts?.display ?? "Playfair Display",
          sans: d.fonts?.sans ?? "Montserrat",
        });
        if (d.typography) setTypo({ ...DEFAULT_TYPOGRAPHY, ...d.typography });
      }
      if (layoutRes.data) {
        const l = layoutRes.data as LayoutConfig;
        if (Array.isArray(l.sections) && l.sections.length) setSections(l.sections);
        if (l.density) setDensity(l.density);
        if (l.grid_cols) setGridCols(l.grid_cols as 2 | 3 | 4);
        if (l.card_style) setCardStyle(l.card_style);
        if (l.motion === "on" || l.motion === "off") setMotion(l.motion);
        if (l.hero_height && ["standard", "tall", "full"].includes(l.hero_height))
          setHeroHeight(l.hero_height);
        if (l.card_ratio && ["portrait", "square", "tall"].includes(l.card_ratio))
          setCardRatio(l.card_ratio);
      }
      if (imgRes.data) {
        const imgs: Partial<Record<SiteImageKey, { url: string; path: string }>> = {};
        for (const r of imgRes.data as { key: string; path: string | null }[]) {
          if (!r.path) continue;
          const { data: u } = supabase.storage.from("site-assets").getPublicUrl(r.path);
          if (u?.publicUrl) imgs[r.key as SiteImageKey] = { url: u.publicUrl, path: r.path };
        }
        setSiteImages(imgs);
      }
      if (presetsRes.data) setPresets(presetsRes.data as ThemePreset[]);
      if (auditRes.data)
        setAuditRows(
          auditRes.data as {
            id: number;
            table_name: string;
            old_data: unknown;
            created_at: string;
          }[],
        );
      setLoaded(true);
    })();
  }, []);

  // ── Kaydet (theme_tokens + layout_config) ────────────────────────────────────
  async function handleSave() {
    setError(null);
    for (const [, val] of Object.entries(colors)) {
      if (!/^#[0-9a-fA-F]{6}$/.test(val)) {
        setError("Geçersiz renk değeri. Tüm renkler #rrggbb formatında olmalıdır.");
        return;
      }
    }
    const typoResult = TypographySchema.safeParse(typo);
    if (!typoResult.success) {
      setError("Geçersiz tipografi değeri.");
      return;
    }

    setSaving(true);
    try {
      const [tErr, lErr] = await Promise.all([
        supabase
          .from("theme_tokens")
          .upsert(
            { id: 1, colors, fonts, spacing: {}, radius: {}, typography: typo },
            { onConflict: "id" },
          )
          .then((r) => r.error),
        supabase
          .from("layout_config")
          .upsert(
            {
              id: 1,
              sections,
              density,
              grid_cols: gridCols,
              card_style: cardStyle,
              motion,
              hero_height: heroHeight,
              card_ratio: cardRatio,
            },
            { onConflict: "id" },
          )
          .then((r) => r.error),
      ]);
      if (tErr) throw tErr;
      if (lErr) throw lErr;
      initialSnapRef.current = snap;
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError(
        "Kaydedilemedi. Tekrar deneyin. (Not: migration 0018 uygulanmadıysa yeni tasarım alanları kaydedilemez.)",
      );
    }
    setSaving(false);
  }

  // ── Site image upload ─────────────────────────────────────────────────────────
  async function handleImageUpload(imgKey: SiteImageKey, file: File) {
    if (!ALLOWED_MIME.includes(file.type)) {
      setError("Yalnız JPG/PNG/WebP yüklenebilir.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Görsel 5 MB'yi aşamaz.");
      return;
    }
    setError(null);
    setUploading(imgKey);
    try {
      const webp = await fileToWebP(file);
      const path = `site/${imgKey}-${Date.now()}.webp`;
      const { error: upErr } = await supabase.storage.from("site-assets").upload(path, webp, {
        contentType: "image/webp",
        upsert: true,
      });
      if (upErr) throw upErr;
      const { error: dbErr } = await supabase
        .from("site_images")
        .upsert({ key: imgKey, path }, { onConflict: "key" });
      if (dbErr) throw dbErr;
      // Eski dosyayı temizle (best-effort) — storage'da yetim dosya birikmesin
      const oldPath = siteImages[imgKey]?.path;
      if (oldPath && oldPath !== path) {
        await supabase.storage
          .from("site-assets")
          .remove([oldPath])
          .catch(() => {});
      }
      const { data: u } = supabase.storage.from("site-assets").getPublicUrl(path);
      if (u?.publicUrl)
        setSiteImages((prev) => ({ ...prev, [imgKey]: { url: u.publicUrl, path } }));
    } catch {
      setError("Görsel yüklenemedi.");
    }
    setUploading(null);
  }

  // ── Site image kaldır (varsayılana dön) ──────────────────────────────────────
  async function handleImageRemove(imgKey: SiteImageKey) {
    const current = siteImages[imgKey];
    if (!current) return;
    if (!confirm("Bu görseli kaldırmak istediğinizden emin misiniz? Vitrin varsayılana döner."))
      return;
    setError(null);
    try {
      const { error: dbErr } = await supabase
        .from("site_images")
        .upsert({ key: imgKey, path: null }, { onConflict: "key" });
      if (dbErr) throw dbErr;
      await supabase.storage
        .from("site-assets")
        .remove([current.path])
        .catch(() => {});
      setSiteImages((prev) => {
        const next = { ...prev };
        delete next[imgKey];
        return next;
      });
    } catch {
      setError("Görsel kaldırılamadı.");
    }
  }

  // ── Preset kaydet ──────────────────────────────────────────────────────────────
  async function handleSavePreset() {
    if (!presetName.trim()) {
      setError("Preset adı gerekli.");
      return;
    }
    const { data, error: pErr } = await supabase
      .from("theme_presets")
      .insert({
        name: presetName.trim(),
        theme: { colors, fonts, typography: typo },
        layout: {
          sections,
          density,
          grid_cols: gridCols,
          card_style: cardStyle,
          motion,
          hero_height: heroHeight,
          card_ratio: cardRatio,
        },
      })
      .select()
      .single();
    if (pErr) {
      setError("Preset kaydedilemedi.");
      return;
    }
    setPresets((prev) => [data as ThemePreset, ...prev]);
    setPresetName("");
  }

  // ── Preset uygula ──────────────────────────────────────────────────────────────
  function applyPreset(p: ThemePreset) {
    if (!confirm(`"${p.name}" presetini uygulamak istediğinizden emin misiniz?`)) return;
    if (p.theme.colors) setColors({ ...DEFAULT_COLORS, ...p.theme.colors });
    if (p.theme.fonts) setFonts((f) => ({ ...f, ...p.theme.fonts }));
    if (p.theme.typography) setTypo((t) => ({ ...t, ...p.theme.typography }));
    if (Array.isArray(p.layout.sections) && p.layout.sections.length)
      setSections(p.layout.sections);
    if (p.layout.density) setDensity(p.layout.density);
    if (p.layout.grid_cols) setGridCols(p.layout.grid_cols);
    if (p.layout.card_style) setCardStyle(p.layout.card_style);
    if (p.layout.motion === "on" || p.layout.motion === "off") setMotion(p.layout.motion);
    if (p.layout.hero_height && ["standard", "tall", "full"].includes(p.layout.hero_height))
      setHeroHeight(p.layout.hero_height);
    if (p.layout.card_ratio && ["portrait", "square", "tall"].includes(p.layout.card_ratio))
      setCardRatio(p.layout.card_ratio);
  }

  // ── Preset sil ────────────────────────────────────────────────────────────────
  async function deletePreset(id: string) {
    const { error: delErr } = await supabase.from("theme_presets").delete().eq("id", id);
    if (delErr) {
      setError("Preset silinemedi.");
      return;
    }
    setPresets((prev) => prev.filter((p) => p.id !== id));
  }

  // ── Geri-al (audit_log) ───────────────────────────────────────────────────────
  async function handleRollback(row: { id: number; table_name: string; old_data: unknown }) {
    if (!confirm("Bu eski tasarım durumuna dönmek istediğinizden emin misiniz?")) return;
    const old = row.old_data as Record<string, unknown> | null;
    if (!old) {
      setError("Geri alınacak veri yok.");
      return;
    }
    if (row.table_name === "theme_tokens") {
      const { error: e } = await supabase.from("theme_tokens").upsert(
        {
          id: 1,
          colors: old.colors ?? {},
          fonts: old.fonts ?? {},
          spacing: old.spacing ?? {},
          radius: old.radius ?? {},
          typography: old.typography ?? DEFAULT_TYPOGRAPHY,
        },
        { onConflict: "id" },
      );
      if (e) {
        setError("Geri alınamadı.");
        return;
      }
      if (old.colors) setColors({ ...DEFAULT_COLORS, ...(old.colors as Record<string, string>) });
      if (old.fonts) setFonts((f) => ({ ...f, ...(old.fonts as Record<string, string>) }));
      if (old.typography)
        setTypo({ ...DEFAULT_TYPOGRAPHY, ...(old.typography as ThemeTypography) });
    } else if (row.table_name === "layout_config") {
      const oldLayout = old as unknown as LayoutConfig;
      const { error: e } = await supabase.from("layout_config").upsert(
        {
          id: 1,
          sections: oldLayout.sections ?? DEFAULT_SECTIONS,
          density: oldLayout.density ?? "balanced",
          grid_cols: oldLayout.grid_cols ?? 3,
          card_style: oldLayout.card_style ?? "bordered",
          motion: oldLayout.motion ?? "on",
          hero_height: oldLayout.hero_height ?? "standard",
          card_ratio: oldLayout.card_ratio ?? "portrait",
        },
        { onConflict: "id" },
      );
      if (e) {
        setError("Geri alınamadı.");
        return;
      }
      if (Array.isArray(oldLayout.sections)) setSections(oldLayout.sections);
      if (oldLayout.density) setDensity(oldLayout.density);
      if (oldLayout.grid_cols) setGridCols(oldLayout.grid_cols);
      if (oldLayout.card_style) setCardStyle(oldLayout.card_style);
      setMotion(oldLayout.motion ?? "on");
      setHeroHeight(oldLayout.hero_height ?? "standard");
      setCardRatio(oldLayout.card_ratio ?? "portrait");
    } else if (row.table_name === "site_images") {
      // site_images geri-al: eski path'i key'e geri yaz (dosya silinmişse görsel boş görünür)
      const key = old.key as SiteImageKey | undefined;
      if (!key) {
        setError("Geri alınacak görsel kaydı eksik.");
        return;
      }
      const path = (old.path as string | null) ?? null;
      const { error: e } = await supabase
        .from("site_images")
        .upsert({ key, path }, { onConflict: "key" });
      if (e) {
        setError("Geri alınamadı.");
        return;
      }
      if (path) {
        const { data: u } = supabase.storage.from("site-assets").getPublicUrl(path);
        if (u?.publicUrl) setSiteImages((prev) => ({ ...prev, [key]: { url: u.publicUrl, path } }));
      } else {
        setSiteImages((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    } else {
      setError("Bu kayıt türü için geri-al desteklenmiyor.");
      return;
    }
    setError(null);
    alert("Geri alındı. Vitrin rebuild ile güncellenecek.");
  }

  // ── Section helpers ───────────────────────────────────────────────────────────
  function moveSection(i: number, dir: -1 | 1) {
    setSections((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next.map((s, idx) => ({ ...s, sort_order: idx + 1 }));
    });
  }

  function toggleVisible(i: number) {
    setSections((prev) => prev.map((s, idx) => (idx === i ? { ...s, visible: !s.visible } : s)));
  }

  function updateSection(i: number, field: keyof SectionConfig, val: string | boolean) {
    setSections((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: val } : s)));
  }

  // ── Tab styles ────────────────────────────────────────────────────────────────
  const tabStyle = (active: boolean): React.CSSProperties => ({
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
  });

  const TABS: { id: Tab; label: string }[] = [
    { id: "colors", label: "Renkler" },
    { id: "typography", label: "Tipografi" },
    { id: "layout", label: "Düzen" },
    { id: "images", label: "Görseller" },
    { id: "presets", label: "Presetler" },
    { id: "rollback", label: "Geri Al" },
  ];

  return (
    <div style={{ padding: "var(--space-8)", maxWidth: "780px" }}>
      <div style={{ marginBottom: "var(--space-6)" }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "22px",
            color: "var(--color-ink)",
            marginBottom: "var(--space-1)",
          }}
        >
          Tasarım
        </h1>
        <p style={{ fontSize: "12px", color: "var(--color-taupe)" }}>
          Renk, tipografi, düzen, görsel — whitelist token sınırları içinde. Serbest CSS/HTML
          girilmez.
        </p>
      </div>

      {/* Tab bar */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid var(--color-sand)",
          marginBottom: "var(--space-8)",
          flexWrap: "wrap",
        }}
      >
        {TABS.map((t) => (
          <button key={t.id} style={tabStyle(tab === t.id)} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── RENKLER ────────────────────────────────────────────────────────────── */}
      {tab === "colors" && (
        <div>
          <h2 style={S.sectionTitle}>Renk Paleti</h2>
          <div style={{ display: "grid", gap: "var(--space-4)", marginBottom: "var(--space-8)" }}>
            {COLOR_TOKENS.map(({ key, label }) => {
              const val = colors[key] ?? "#cccccc";
              // Kontrast guard: bu renk ile ink arasında
              const contrastWithInk = contrastRatio(val, colors.ink ?? "#121110");
              const lowContrast =
                contrastWithInk !== null &&
                contrastWithInk < 4.5 &&
                key !== "ink" &&
                key !== "charcoal";
              return (
                <div
                  key={key}
                  style={{ display: "flex", alignItems: "center", gap: "var(--space-4)" }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      flexShrink: 0,
                      backgroundColor: val,
                      border: "1px solid var(--color-sand)",
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <label style={S.label} htmlFor={`c-${key}`}>
                      {label}
                    </label>
                    <input
                      id={`c-${key}`}
                      type="text"
                      value={val}
                      maxLength={7}
                      onChange={(e) => setColors((c) => ({ ...c, [key]: e.target.value }))}
                      placeholder="#rrggbb"
                      style={{ ...S.input, width: "140px" }}
                    />
                    {lowContrast && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          marginTop: 4,
                          fontSize: "11px",
                          color: "var(--color-rust)",
                        }}
                      >
                        <TriangleAlert size={12} />
                        <span>
                          Bu renk ink ile düşük kontrast (WCAG AA: {contrastWithInk?.toFixed(1)}:1)
                        </span>
                      </div>
                    )}
                  </div>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : "#000000"}
                    onChange={(e) => setColors((c) => ({ ...c, [key]: e.target.value }))}
                    title="Renk seç"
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
              );
            })}
          </div>

          <h2 style={S.sectionTitle}>Fontlar</h2>
          <div style={{ display: "grid", gap: "var(--space-5)", marginBottom: "var(--space-8)" }}>
            {[
              { key: "display", label: "Başlık Fontu", opts: FONT_DISPLAY_OPTIONS },
              { key: "sans", label: "Metin Fontu", opts: FONT_SANS_OPTIONS },
            ].map(({ key, label, opts }) => (
              <div key={key}>
                <label style={S.label}>{label}</label>
                <div
                  style={{
                    marginBottom: "var(--space-2)",
                    fontFamily: fonts[key as keyof typeof fonts] ?? "serif",
                    fontSize: 18,
                    color: "var(--color-ink)",
                  }}
                >
                  Manavgat Butik
                </div>
                <select
                  value={fonts[key as keyof typeof fonts] ?? ""}
                  onChange={(e) => setFonts((f) => ({ ...f, [key]: e.target.value }))}
                  style={S.select}
                >
                  {opts.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <SaveBar saving={saving} saved={saved} error={error} dirty={dirty} onSave={handleSave} />
        </div>
      )}

      {/* ── TİPOGRAFİ + YOĞUNLUK ───────────────────────────────────────────────── */}
      {tab === "typography" && (
        <div>
          <h2 style={S.sectionTitle}>Tipografi</h2>
          <div style={{ display: "grid", gap: "var(--space-5)", marginBottom: "var(--space-8)" }}>
            <div>
              <label style={S.label}>Başlık Ölçeği</label>
              <select
                value={typo.heading_scale ?? "md"}
                onChange={(e) =>
                  setTypo((t) => ({ ...t, heading_scale: e.target.value as "sm" | "md" | "lg" }))
                }
                style={S.select}
              >
                {["sm", "md", "lg"].map((v) => (
                  <option key={v} value={v}>
                    {v.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={S.label}>Harf Aralığı</label>
              <select
                value={typo.tracking ?? "wide"}
                onChange={(e) =>
                  setTypo((t) => ({
                    ...t,
                    tracking: e.target.value as "normal" | "wide" | "widest",
                  }))
                }
                style={S.select}
              >
                {["normal", "wide", "widest"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={S.label}>Buton Stili</label>
              <select
                value={typo.button_style ?? "outline"}
                onChange={(e) =>
                  setTypo((t) => ({
                    ...t,
                    button_style: e.target.value as "outline" | "solid" | "ghost",
                  }))
                }
                style={S.select}
              >
                {["outline", "solid", "ghost"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
              <input
                type="checkbox"
                id="upper"
                checked={typo.uppercase_labels === "true"}
                onChange={(e) =>
                  setTypo((t) => ({ ...t, uppercase_labels: e.target.checked ? "true" : "false" }))
                }
              />
              <label
                htmlFor="upper"
                style={{ fontSize: "13px", color: "var(--color-charcoal)", cursor: "pointer" }}
              >
                Etiketleri büyük harf yaz
              </label>
            </div>
          </div>

          <h2 style={S.sectionTitle}>Yoğunluk</h2>
          <div style={{ display: "grid", gap: "var(--space-5)", marginBottom: "var(--space-8)" }}>
            <div>
              <label style={S.label}>Boşluk (density)</label>
              <select
                value={density}
                onChange={(e) => setDensity(e.target.value as LayoutConfig["density"])}
                style={S.select}
              >
                {["airy", "balanced", "compact"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={S.label}>Grid Sütun Sayısı</label>
              <select
                value={gridCols}
                onChange={(e) => setGridCols(Number(e.target.value) as 2 | 3 | 4)}
                style={S.select}
              >
                {[2, 3, 4].map((v) => (
                  <option key={v} value={v}>
                    {v} sütun
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={S.label}>Kart Stili</label>
              <select
                value={cardStyle}
                onChange={(e) => setCardStyle(e.target.value as LayoutConfig["card_style"])}
                style={S.select}
              >
                {["bordered", "borderless", "overlay"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={S.label}>Kart Görsel Oranı</label>
              <select
                value={cardRatio}
                onChange={(e) =>
                  setCardRatio(e.target.value as NonNullable<LayoutConfig["card_ratio"]>)
                }
                style={S.select}
              >
                <option value="portrait">Dikey 3:4 (varsayılan)</option>
                <option value="square">Kare 1:1</option>
                <option value="tall">Uzun 2:3</option>
              </select>
            </div>
            <div>
              <label style={S.label}>Hero Yüksekliği</label>
              <select
                value={heroHeight}
                onChange={(e) =>
                  setHeroHeight(e.target.value as NonNullable<LayoutConfig["hero_height"]>)
                }
                style={S.select}
              >
                <option value="standard">Standart (ekranın %80'i)</option>
                <option value="tall">Uzun (ekranın %92'si)</option>
                <option value="full">Tam ekran</option>
              </select>
            </div>
            <div>
              <label style={S.label}>Animasyonlar</label>
              <select
                value={motion}
                onChange={(e) => setMotion(e.target.value as NonNullable<LayoutConfig["motion"]>)}
                style={S.select}
              >
                <option value="on">Açık (yumuşak geçişler)</option>
                <option value="off">Kapalı (tamamen sade)</option>
              </select>
            </div>
          </div>

          <SaveBar saving={saving} saved={saved} error={error} dirty={dirty} onSave={handleSave} />
        </div>
      )}

      {/* ── DÜZEN ──────────────────────────────────────────────────────────────── */}
      {tab === "layout" && (
        <div>
          <h2 style={S.sectionTitle}>Bölüm Sırası ve Görünürlüğü</h2>
          <p
            style={{
              fontSize: "12px",
              color: "var(--color-taupe)",
              marginBottom: "var(--space-6)",
            }}
          >
            Ok butonlarıyla sıralayın. Göz ikonu ile gizleyin/gösterin. Varyant ve renk rolü seçin.
          </p>
          <div style={{ display: "grid", gap: "var(--space-4)", marginBottom: "var(--space-8)" }}>
            {sections.map((sec, i) => (
              <div
                key={sec.key}
                style={{
                  border: "1px solid var(--color-sand)",
                  padding: "var(--space-4)",
                  backgroundColor: sec.visible ? "var(--color-bone)" : "var(--color-linen)",
                  opacity: sec.visible ? 1 : 0.6,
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
                  {/* Sıralama */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <button
                      onClick={() => moveSection(i, -1)}
                      disabled={i === 0}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: i === 0 ? "default" : "pointer",
                        color: "var(--color-taupe)",
                        opacity: i === 0 ? 0.3 : 1,
                        padding: 2,
                      }}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      onClick={() => moveSection(i, 1)}
                      disabled={i === sections.length - 1}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: i === sections.length - 1 ? "default" : "pointer",
                        color: "var(--color-taupe)",
                        opacity: i === sections.length - 1 ? 0.3 : 1,
                        padding: 2,
                      }}
                    >
                      <ChevronDown size={14} />
                    </button>
                  </div>
                  {/* Başlık + görünürlük */}
                  <span
                    style={{
                      flex: 1,
                      fontFamily: "var(--font-sans)",
                      fontSize: "13px",
                      color: "var(--color-charcoal)",
                    }}
                  >
                    {SECTION_LABELS[sec.key]}
                  </span>
                  <button
                    onClick={() => toggleVisible(i)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: sec.visible ? "var(--color-clay)" : "var(--color-taupe)",
                      padding: 2,
                    }}
                    title={sec.visible ? "Gizle" : "Göster"}
                  >
                    {sec.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>
                {/* Varyant + renk */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: "var(--space-3)",
                  }}
                >
                  <div>
                    <label style={S.label}>Varyant</label>
                    <select
                      value={sec.variant}
                      onChange={(e) => updateSection(i, "variant", e.target.value)}
                      style={{ ...S.select, width: "100%" }}
                    >
                      {SECTION_VARIANTS[sec.key].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={S.label}>
                      Arka Plan
                      <span
                        aria-hidden
                        style={{
                          display: "inline-block",
                          width: 10,
                          height: 10,
                          marginLeft: 6,
                          verticalAlign: "middle",
                          backgroundColor: colors[sec.bg] ?? DEFAULT_COLORS[sec.bg],
                          border: "1px solid var(--color-sand)",
                        }}
                      />
                    </label>
                    <select
                      value={sec.bg}
                      onChange={(e) => updateSection(i, "bg", e.target.value)}
                      style={{ ...S.select, width: "100%" }}
                    >
                      {COLOR_ROLE_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={S.label}>
                      Ön Plan
                      <span
                        aria-hidden
                        style={{
                          display: "inline-block",
                          width: 10,
                          height: 10,
                          marginLeft: 6,
                          verticalAlign: "middle",
                          backgroundColor: colors[sec.fg] ?? DEFAULT_COLORS[sec.fg],
                          border: "1px solid var(--color-sand)",
                        }}
                      />
                    </label>
                    <select
                      value={sec.fg}
                      onChange={(e) => updateSection(i, "fg", e.target.value)}
                      style={{ ...S.select, width: "100%" }}
                    >
                      {COLOR_ROLE_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {/* Kontrast guard: seçilen bg/fg çifti (10C.2) — yumuşak uyarı */}
                {(() => {
                  const ratio = contrastRatio(
                    colors[sec.bg] ?? DEFAULT_COLORS[sec.bg],
                    colors[sec.fg] ?? DEFAULT_COLORS[sec.fg],
                  );
                  if (ratio === null || ratio >= 4.5) return null;
                  return (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        marginTop: "var(--space-2)",
                        fontSize: "11px",
                        color: "var(--color-rust)",
                      }}
                    >
                      <TriangleAlert size={12} />
                      <span>
                        Düşük kontrast: {sec.bg}/{sec.fg} = {ratio.toFixed(1)}:1 (WCAG AA için en az
                        4.5:1 önerilir)
                      </span>
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>

          {/* Önizleme */}
          <h2 style={S.sectionTitle}>Düzen Önizlemesi</h2>
          <div
            style={{
              border: "1px solid var(--color-sand)",
              padding: "var(--space-4)",
              marginBottom: "var(--space-8)",
            }}
          >
            {sections
              .filter((s) => s.visible)
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((s) => (
                <div
                  key={s.key}
                  style={{
                    padding: "var(--space-2) var(--space-4)",
                    marginBottom: "var(--space-1)",
                    backgroundColor: `var(--color-${s.bg})`,
                    color: `var(--color-${s.fg})`,
                    fontSize: "11px",
                    fontFamily: "var(--font-sans)",
                    letterSpacing: "0.05em",
                  }}
                >
                  {SECTION_LABELS[s.key]} — {s.variant}
                </div>
              ))}
          </div>

          <SaveBar saving={saving} saved={saved} error={error} dirty={dirty} onSave={handleSave} />
        </div>
      )}

      {/* ── GÖRSELLER ──────────────────────────────────────────────────────────── */}
      {tab === "images" && (
        <div>
          <h2 style={S.sectionTitle}>Site Görselleri</h2>
          <p
            style={{
              fontSize: "12px",
              color: "var(--color-taupe)",
              marginBottom: "var(--space-6)",
            }}
          >
            JPG/PNG/WebP — maks 5 MB. SVG kabul edilmez. Görsel WebP'e dönüştürülür.
          </p>
          {error && <div style={S.errorBox}>{error}</div>}
          <div style={{ display: "grid", gap: "var(--space-6)" }}>
            {SITE_IMAGE_KEYS.map((imgKey) => (
              <div key={imgKey}>
                <label style={S.label}>{SITE_IMAGE_LABELS[imgKey]}</label>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-4)" }}>
                  {siteImages[imgKey] ? (
                    <img
                      src={siteImages[imgKey]?.url}
                      alt={imgKey}
                      style={{
                        width: 120,
                        height: 80,
                        objectFit: "cover",
                        border: "1px solid var(--color-sand)",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 120,
                        height: 80,
                        backgroundColor: "var(--color-linen)",
                        border: "1px solid var(--color-sand)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <span style={{ fontSize: "10px", color: "var(--color-taupe)" }}>
                        Görsel yok
                      </span>
                    </div>
                  )}
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      ref={(el) => {
                        fileRefs.current[imgKey] = el;
                      }}
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImageUpload(imgKey, f);
                        e.target.value = "";
                      }}
                    />
                    <button
                      onClick={() => fileRefs.current[imgKey]?.click()}
                      disabled={uploading === imgKey}
                      style={{
                        ...BTN_OUTLINE,
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--space-2)",
                      }}
                    >
                      <Upload size={13} />
                      {uploading === imgKey ? "Yükleniyor..." : "Görsel Yükle"}
                    </button>
                    {siteImages[imgKey] && (
                      <button
                        onClick={() => void handleImageRemove(imgKey)}
                        style={{
                          ...BTN_OUTLINE,
                          display: "flex",
                          alignItems: "center",
                          gap: "var(--space-2)",
                          color: "var(--color-rust)",
                          borderColor: "var(--color-rust)",
                        }}
                      >
                        <Trash2 size={13} />
                        Kaldır
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── PRESET'LER ──────────────────────────────────────────────────────────── */}
      {tab === "presets" && (
        <div>
          <h2 style={S.sectionTitle}>Tema Presetleri</h2>
          <p
            style={{
              fontSize: "12px",
              color: "var(--color-taupe)",
              marginBottom: "var(--space-6)",
            }}
          >
            Mevcut renk + tipografi + düzen ayarlarını bir preset olarak kaydedin. Mevsimsel
            tasarımlar için kullanın.
          </p>
          {error && <div style={S.errorBox}>{error}</div>}

          <div
            style={{
              display: "flex",
              gap: "var(--space-3)",
              marginBottom: "var(--space-8)",
              alignItems: "flex-end",
            }}
          >
            <div style={{ flex: 1 }}>
              <label style={S.label}>Preset Adı</label>
              <input
                type="text"
                value={presetName}
                maxLength={60}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="örnek: Yaz 2026, Klasik, Koyu..."
                style={S.input}
              />
            </div>
            <button onClick={() => void handleSavePreset()} style={BTN_PRIMARY}>
              Kaydet
            </button>
          </div>

          {presets.length === 0 && (
            <p style={{ fontSize: "12px", color: "var(--color-taupe)" }}>
              Henüz kayıtlı preset yok.
            </p>
          )}
          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            {presets.map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-4)",
                  border: "1px solid var(--color-sand)",
                  padding: "var(--space-3) var(--space-4)",
                }}
              >
                <span style={{ flex: 1, fontSize: "13px", color: "var(--color-charcoal)" }}>
                  {p.name}
                </span>
                <span style={{ fontSize: "11px", color: "var(--color-taupe)" }}>
                  {new Date(p.created_at).toLocaleDateString("tr-TR")}
                </span>
                <button onClick={() => applyPreset(p)} style={BTN_OUTLINE}>
                  Uygula
                </button>
                <button
                  onClick={() => void deletePreset(p.id)}
                  style={{
                    ...BTN_OUTLINE,
                    color: "var(--color-rust)",
                    borderColor: "var(--color-rust)",
                  }}
                >
                  Sil
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── GERİ-AL ─────────────────────────────────────────────────────────────── */}
      {tab === "rollback" && (
        <div>
          <h2 style={S.sectionTitle}>Geçmiş Tasarım Değişiklikleri</h2>
          <p
            style={{
              fontSize: "12px",
              color: "var(--color-taupe)",
              marginBottom: "var(--space-6)",
            }}
          >
            Son 20 değişiklik listelenir. "Geri Al" ile o anki tasarım durumuna dönebilirsiniz.
          </p>
          {error && <div style={S.errorBox}>{error}</div>}
          {auditRows.length === 0 && (
            <p style={{ fontSize: "12px", color: "var(--color-taupe)" }}>
              Henüz kayıtlı değişiklik yok.
            </p>
          )}
          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            {auditRows.map((row) => (
              <div
                key={row.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-4)",
                  border: "1px solid var(--color-sand)",
                  padding: "var(--space-3) var(--space-4)",
                }}
              >
                <span style={{ flex: 1, fontSize: "12px", color: "var(--color-charcoal)" }}>
                  {row.table_name} — {new Date(row.created_at).toLocaleString("tr-TR")}
                </span>
                <button
                  onClick={() => void handleRollback(row)}
                  disabled={!row.old_data}
                  style={{
                    ...BTN_OUTLINE,
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                    opacity: row.old_data ? 1 : 0.4,
                  }}
                >
                  <RotateCcw size={12} />
                  Geri Al
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── SaveBar ───────────────────────────────────────────────────────────────────

function SaveBar({
  saving,
  saved,
  error,
  dirty = false,
  onSave,
}: {
  saving: boolean;
  saved: boolean;
  error: string | null;
  dirty?: boolean;
  onSave: () => void;
}) {
  return (
    <div>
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
          onClick={onSave}
          disabled={saving}
          style={{
            ...BTN_PRIMARY,
            backgroundColor: saving ? "var(--color-taupe)" : "var(--color-ink)",
            cursor: saving ? "default" : "pointer",
          }}
        >
          {saving ? "Kaydediliyor..." : "Kaydet"}
        </button>
        {saved && (
          <span style={{ fontSize: "12px", color: "var(--color-clay)" }}>
            Kaydedildi. Yayınla ile vitrini güncelle.
          </span>
        )}
        {!saved && dirty && (
          <span style={{ fontSize: "12px", color: "var(--color-taupe)" }}>
            Kaydedilmemiş değişiklikler var.
          </span>
        )}
      </div>
    </div>
  );
}
