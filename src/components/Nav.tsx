import { NavLink, useNavigate } from "react-router-dom";
import {
  Package,
  Tag,
  SlidersHorizontal,
  ArrowUpDown,
  FileText,
  Palette,
  Send,
  LogOut,
  LayoutDashboard,
  Store,
  BarChart3,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const NAV_ITEMS = [
  { to: "/", label: "Pano", icon: LayoutDashboard, end: true },
  { to: "/urunler", label: "Ürünler", icon: Package },
  { to: "/kategoriler", label: "Kategoriler", icon: Tag },
  { to: "/filtreler", label: "Filtreler", icon: SlidersHorizontal },
  { to: "/siralama", label: "Sıralama", icon: ArrowUpDown },
  { to: "/icerik", label: "İçerik", icon: FileText },
  { to: "/ayarlar", label: "Mağaza", icon: Store },
  { to: "/tasarim", label: "Tasarım", icon: Palette },
  { to: "/yayinla", label: "Yayınla", icon: Send },
  { to: "/analiz", label: "Site Analizi", icon: BarChart3 },
];

interface NavProps {
  // Mobil çekmecede bağlantı tıklanınca çekmeceyi kapatmak için
  onNavigate?: () => void;
}

export function Nav({ onNavigate }: NavProps) {
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate("/");
  }

  return (
    <nav
      style={{
        width: "220px",
        minWidth: "220px",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "var(--color-ink)",
        color: "var(--color-linen)",
        borderRight: "1px solid var(--color-charcoal)",
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: "var(--space-6) var(--space-5)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "15px",
            fontWeight: 600,
            color: "var(--color-bone)",
            letterSpacing: "0.04em",
          }}
        >
          MB Studio
        </span>
        <div
          style={{
            marginTop: "2px",
            fontSize: "10px",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--color-taupe)",
          }}
        >
          Manavgat Butik
        </div>
      </div>

      {/* Nav items */}
      <div style={{ flex: 1, overflowY: "auto", padding: "var(--space-3) 0" }}>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            style={({ isActive }) => ({
              display: "flex",
              alignItems: "center",
              gap: "var(--space-3)",
              padding: "var(--space-2) var(--space-5)",
              fontSize: "13px",
              color: isActive ? "var(--color-bone)" : "var(--color-taupe)",
              backgroundColor: isActive ? "rgba(255,255,255,0.06)" : "transparent",
              borderLeft: isActive ? "2px solid var(--color-clay)" : "2px solid transparent",
              textDecoration: "none",
              transition: "color 0.15s, background-color 0.15s",
              cursor: "pointer",
            })}
          >
            <Icon size={15} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>

      {/* Sign out */}
      <div style={{ padding: "var(--space-4)", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <button
          onClick={() => void handleSignOut()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
            width: "100%",
            background: "transparent",
            border: "none",
            color: "var(--color-taupe)",
            fontSize: "12px",
            cursor: "pointer",
            padding: "var(--space-2) 0",
          }}
        >
          <LogOut size={14} />
          <span>Çıkış Yap</span>
        </button>
        <div
          style={{
            marginTop: "var(--space-2)",
            paddingTop: "var(--space-2)",
            borderTop: "1px solid rgba(255,255,255,0.08)",
            fontSize: "10px",
            letterSpacing: "0.06em",
            color: "var(--color-taupe)",
          }}
        >
          sürüm {__APP_BUILD__}
        </div>
      </div>
    </nav>
  );
}
