import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Nav } from "@/components/Nav";

// Masaüstünde (>=640px) sabit kenar çubuğu; mobilde üst bar + çekmece.
// Mobil çekmece olmadan app iPhone'da (PWA birincil cihaz) kullanılamıyordu.
export function Layout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  // Rota değişince çekmeceyi kapat (geri tuşu / programatik gezinme dahil)
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <style>{`
        .mbs-desktop-nav { display: none; height: 100%; flex-shrink: 0; }
        .mbs-mobile-bar { display: flex; }
        @media (min-width: 640px) {
          .mbs-desktop-nav { display: flex !important; }
          .mbs-mobile-bar { display: none !important; }
        }
      `}</style>

      {/* Masaüstü kenar çubuğu */}
      <div className="mbs-desktop-nav">
        <Nav />
      </div>

      {/* Mobil çekmece + karartma */}
      {drawerOpen && (
        <div
          role="presentation"
          onClick={() => setDrawerOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(18,17,16,0.5)",
            zIndex: 40,
          }}
        />
      )}
      <div
        style={{
          position: "fixed",
          top: 0,
          bottom: 0,
          left: 0,
          zIndex: 50,
          transform: drawerOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.2s ease-out",
        }}
      >
        <Nav onNavigate={() => setDrawerOpen(false)} />
      </div>

      <main
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Mobil üst bar */}
        <div
          className="mbs-mobile-bar"
          style={{
            alignItems: "center",
            justifyContent: "space-between",
            padding: "var(--space-3) var(--space-4)",
            borderBottom: "1px solid var(--color-sand)",
            backgroundColor: "var(--color-bone)",
            position: "sticky",
            top: 0,
            zIndex: 30,
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "15px",
              fontWeight: 600,
              color: "var(--color-ink)",
            }}
          >
            MB Studio
          </span>
          <button
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label={drawerOpen ? "Menuyu kapat" : "Menuyu ac"}
            aria-expanded={drawerOpen}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--color-ink)",
              padding: "var(--space-1)",
              display: "flex",
            }}
          >
            {drawerOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <Outlet />
      </main>
    </div>
  );
}
