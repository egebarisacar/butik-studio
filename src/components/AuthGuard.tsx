import { supabase } from "@/lib/supabase";
import { useEditor } from "@/hooks/useEditor";
import { LoginPage } from "@/pages/LoginPage";

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const state = useEditor();

  if (state.status === "loading") {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          backgroundColor: "var(--color-bone)",
          fontFamily: "var(--font-display)",
          color: "var(--color-taupe)",
          fontSize: "13px",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
        }}
      >
        Yükleniyor
      </div>
    );
  }

  if (state.status === "unauthenticated") {
    return <LoginPage />;
  }

  if (state.status === "not_editor") {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          gap: "var(--space-4)",
          backgroundColor: "var(--color-bone)",
          padding: "var(--space-8)",
          textAlign: "center",
        }}
      >
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "20px",
            color: "var(--color-ink)",
          }}
        >
          Erişim Reddedildi
        </h2>
        <p style={{ color: "var(--color-taupe)", maxWidth: "320px", fontSize: "13px" }}>
          Bu uygulama yalnızca yetkili editörler içindir. Hesabınızın yetkilendirilmesi için
          yöneticinizle iletişime geçin.
        </p>
        <button
          onClick={() => void supabase.auth.signOut()}
          style={{
            border: "1px solid var(--color-charcoal)",
            background: "transparent",
            padding: "var(--space-2) var(--space-6)",
            fontFamily: "var(--font-sans)",
            fontSize: "12px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
            color: "var(--color-charcoal)",
          }}
        >
          Çıkış Yap
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
