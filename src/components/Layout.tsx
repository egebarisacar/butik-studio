import { Outlet } from "react-router-dom";
import { Nav } from "@/components/Nav";

export function Layout() {
  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      {/* Dar ekranda nav gizlenir (mobil: bottom-nav veya hamburger ileride eklenebilir) */}
      <div
        style={{
          display: "none",
          /* 640px üstünde göster */
        }}
        className="desktop-nav"
      >
        <Nav />
      </div>
      <NavDesktop />
      <main
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}

function NavDesktop() {
  return (
    <>
      <style>{`
        @media (min-width: 640px) {
          .mb-studio-desktop-nav { display: flex !important; }
        }
      `}</style>
      <div
        className="mb-studio-desktop-nav"
        style={{ display: "none", height: "100%", flexShrink: 0 }}
      >
        <Nav />
      </div>
    </>
  );
}
