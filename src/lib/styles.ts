import type { CSSProperties } from "react";

// Ortak stil sabitleri — sayfalar arasında tekrarlanan inline stillerin tek kaynağı.
// Tasarım değişmezleri: keskin köşe (radius 0), Playfair/Montserrat, palet token'ları.

export const pageWrap: CSSProperties = {
  padding: "var(--space-8)",
  maxWidth: "700px",
};

export const pageTitle: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontSize: "22px",
  color: "var(--color-ink)",
};

export const sectionTitle: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontSize: "14px",
  color: "var(--color-taupe)",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  marginBottom: "var(--space-4)",
};

export const label: CSSProperties = {
  display: "block",
  fontSize: "11px",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--color-taupe)",
  marginBottom: "var(--space-1)",
};

export const input: CSSProperties = {
  width: "100%",
  padding: "var(--space-2) var(--space-3)",
  border: "1px solid var(--color-sand)",
  borderRadius: 0,
  backgroundColor: "var(--color-linen)",
  fontFamily: "var(--font-sans)",
  fontSize: "13px",
  color: "var(--color-ink)",
  outline: "none",
};

export const select: CSSProperties = {
  ...input,
  width: undefined,
};

export const btnPrimary: CSSProperties = {
  padding: "var(--space-3) var(--space-8)",
  backgroundColor: "var(--color-ink)",
  color: "var(--color-bone)",
  border: "none",
  fontFamily: "var(--font-sans)",
  fontSize: "12px",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  cursor: "pointer",
};

export const btnOutline: CSSProperties = {
  padding: "var(--space-3) var(--space-6)",
  border: "1px solid var(--color-sand)",
  background: "transparent",
  fontFamily: "var(--font-sans)",
  fontSize: "12px",
  cursor: "pointer",
  color: "var(--color-charcoal)",
};

export const btnIcon: CSSProperties = {
  background: "none",
  border: "none",
  cursor: "pointer",
  color: "var(--color-taupe)",
  padding: "var(--space-1)",
};

export const errorBox: CSSProperties = {
  fontSize: "12px",
  color: "var(--color-rust)",
  padding: "var(--space-2) var(--space-3)",
  border: "1px solid var(--color-rust)",
  backgroundColor: "rgba(140,59,46,0.06)",
  marginBottom: "var(--space-4)",
};

export const mutedText: CSSProperties = {
  fontSize: "12px",
  color: "var(--color-taupe)",
};
