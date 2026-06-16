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

export interface ThemeTokens {
  colors: Record<string, string>;
  fonts: Record<string, string>;
  spacing: Record<string, string>;
  radius: Record<string, string>;
}

export interface AppEditor {
  id: string;
  email: string;
  created_at: string;
}
