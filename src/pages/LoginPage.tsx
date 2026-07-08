import { useState } from "react";
import { supabase } from "@/lib/supabase";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError("Giriş başarısız. E-posta veya şifre yanlış.");
    setLoading(false);
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        backgroundColor: "var(--color-bone)",
        padding: "var(--space-8)",
      }}
    >
      <div style={{ width: "100%", maxWidth: "360px" }}>
        {/* Başlık */}
        <div style={{ marginBottom: "var(--space-10)", textAlign: "center" }}>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "28px",
              fontWeight: 600,
              color: "var(--color-ink)",
              marginBottom: "var(--space-2)",
            }}
          >
            MB Studio
          </h1>
          <p
            style={{
              fontSize: "11px",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "var(--color-taupe)",
            }}
          >
            Manavgat Butik
          </p>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)}>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            <div>
              <label
                htmlFor="email"
                style={{
                  display: "block",
                  fontSize: "11px",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--color-taupe)",
                  marginBottom: "var(--space-2)",
                }}
              >
                E-posta
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                style={{
                  width: "100%",
                  padding: "var(--space-3) var(--space-4)",
                  border: "1px solid var(--color-sand)",
                  borderRadius: 0,
                  backgroundColor: "var(--color-linen)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "14px",
                  color: "var(--color-ink)",
                  outline: "none",
                }}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                style={{
                  display: "block",
                  fontSize: "11px",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--color-taupe)",
                  marginBottom: "var(--space-2)",
                }}
              >
                Şifre
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                style={{
                  width: "100%",
                  padding: "var(--space-3) var(--space-4)",
                  border: "1px solid var(--color-sand)",
                  borderRadius: 0,
                  backgroundColor: "var(--color-linen)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "14px",
                  color: "var(--color-ink)",
                  outline: "none",
                }}
              />
            </div>

            {error && (
              <p
                style={{
                  fontSize: "12px",
                  color: "var(--color-rust)",
                  padding: "var(--space-2) var(--space-3)",
                  border: "1px solid var(--color-rust)",
                  backgroundColor: "rgba(140,59,46,0.06)",
                }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "var(--space-3) var(--space-4)",
                marginTop: "var(--space-2)",
                backgroundColor: loading ? "var(--color-taupe)" : "var(--color-ink)",
                color: "var(--color-bone)",
                border: "none",
                fontFamily: "var(--font-sans)",
                fontSize: "12px",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                cursor: loading ? "default" : "pointer",
                transition: "background-color 0.15s",
              }}
            >
              {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
