import { RefreshCw, X } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";
import * as ST from "@/lib/styles";

export function ReloadPrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      setInterval(() => void registration.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      style={{
        position: "fixed",
        right: "var(--space-5)",
        bottom: "calc(env(safe-area-inset-bottom, 0px) + var(--space-5))",
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        gap: "var(--space-4)",
        padding: "var(--space-4) var(--space-5)",
        backgroundColor: "var(--color-ink)",
        color: "var(--color-bone)",
        border: "1px solid var(--color-charcoal)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.28)",
        maxWidth: "min(90vw, 380px)",
      }}
    >
      <RefreshCw size={18} style={{ flexShrink: 0, color: "var(--color-clay)" }} />
      <span style={{ fontSize: "13px", flex: 1 }}>Yeni sürüm hazır.</span>
      <button
        onClick={() => void updateServiceWorker(true)}
        style={{ ...ST.btnPrimary, padding: "var(--space-2) var(--space-4)" }}
      >
        Yenile
      </button>
      <button
        onClick={() => setNeedRefresh(false)}
        aria-label="Kapat"
        style={{ ...ST.btnIcon, color: "var(--color-taupe)" }}
      >
        <X size={16} />
      </button>
    </div>
  );
}
