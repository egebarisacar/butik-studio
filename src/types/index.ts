// ── Ortak tip tanımları ──────────────────────────────────────────────────

export type Locale = "tr" | "en" | "de" | "ru" | "uk";
export type LocaleContent = Partial<Record<Locale, string>>;

export type ProductStatus = "draft" | "active" | "archived";
export type Gender = "kadin" | "erkek" | "unisex";

export interface Product {
  id: string;
  slug: string;
  name: LocaleContent;
  description: LocaleContent;
  price: number;
  currency: string;
  category_id: string | null;
  images: string[];
  stock_quantity: number;
  status: ProductStatus;
  gender: Gender;
  // Migration 0018 — eski DB'de kolon olmayabilir, bu yüzden opsiyonel
  is_featured?: boolean;
  shopier_url: string | null;
  shopier_product_id: string | null;
  sync_status: string;
  sync_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name: LocaleContent;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Filter {
  id: string;
  slug: string;
  name: LocaleContent;
  sort_order: number;
  is_active: boolean;
  filter_options?: FilterOption[];
}

export interface FilterOption {
  id: string;
  filter_id: string;
  slug: string;
  label: LocaleContent;
  sort_order: number;
}

export interface SortOption {
  id: string;
  slug: string;
  label: LocaleContent;
  field: "created_at" | "price";
  direction: "asc" | "desc";
  is_default: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface StoreSettings {
  id: number;
  shopier_store_url: string | null;
  phone: string | null;
  address: string | null;
  instagram_url: string | null;
  whatsapp_number: string | null;
  updated_at: string;
}

export interface SiteContent {
  key: string;
  value: LocaleContent;
  image_path: string | null;
  updated_at: string;
}

export interface ThemeTypography {
  heading_scale?: "sm" | "md" | "lg";
  tracking?: "normal" | "wide" | "widest";
  uppercase_labels?: "true" | "false";
  button_style?: "outline" | "solid" | "ghost";
}

export interface ThemeTokens {
  colors: Record<string, string>;
  fonts: Record<string, string>;
  spacing: Record<string, string>;
  radius: Record<string, string>;
  typography?: ThemeTypography;
}

export type SectionKey =
  | "hero"
  | "category_tiles"
  | "collection"
  | "editorial"
  | "about_teaser"
  | "map"
  | "footer_cta";

export type ColorRole = "bone" | "linen" | "sand" | "taupe" | "clay" | "charcoal" | "ink";

export interface SectionConfig {
  key: SectionKey;
  variant: string;
  visible: boolean;
  bg: ColorRole;
  fg: ColorRole;
  sort_order: number;
}

export interface LayoutConfig {
  sections: SectionConfig[];
  density: "airy" | "balanced" | "compact";
  grid_cols: 2 | 3 | 4;
  card_style: "bordered" | "borderless" | "overlay";
  // Migration 0018 alanları — eski DB satırında olmayabilir
  motion?: "on" | "off";
  hero_height?: "standard" | "tall" | "full";
  card_ratio?: "portrait" | "square" | "tall";
}

export type SiteImageKey = "hero" | "tile_1" | "tile_2" | "tile_3" | "editorial" | "about";

export interface SiteImage {
  key: SiteImageKey;
  path: string | null;
  updated_at: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  theme: Omit<ThemeTokens, "spacing" | "radius">;
  layout: LayoutConfig;
  created_at: string;
}

export interface AppEditor {
  id: string;
  email: string;
  created_at: string;
}
