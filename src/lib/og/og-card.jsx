import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const DEFAULT_CHIPS = ["Free", "Exam-style timer", "Instant marking"];

export function ogCard({ eyebrow, title, subtitle, chips = DEFAULT_CHIPS }) {
  const titleSize = title.length > 60 ? 54 : title.length > 36 ? 64 : 76;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(135deg, #080b16 0%, #101a3d 55%, #2f47db 140%)", color: "#f8fafc", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="56" height="56" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill="#0f172a" />
            <path d="M32 9 37 24 53 19 43 32 55 42 39 41 32 56 25 41 9 42 21 32 11 19 27 24Z" fill="#38bdf8" />
            <circle cx="32" cy="32" r="6" fill="#e0f2fe" />
          </svg>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>
            Mukh4mmadov<span style={{ color: "#6b8cff", marginLeft: 8 }}>IELTS</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 600, letterSpacing: 3, textTransform: "uppercase", color: "#9db4ff" }}>{eyebrow}</div>
          <div style={{ display: "flex", fontSize: titleSize, fontWeight: 800, lineHeight: 1.08, maxWidth: 1040 }}>{title}</div>
          {subtitle && <div style={{ display: "flex", fontSize: 30, color: "#cbd5e1", lineHeight: 1.35, maxWidth: 1000 }}>{subtitle}</div>}
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {chips.map((chip) => (
            <div key={chip} style={{ display: "flex", padding: "10px 22px", borderRadius: 999, border: "2px solid rgba(157,180,255,0.35)", background: "rgba(61,92,245,0.18)", fontSize: 24, color: "#e2e8f0" }}>{chip}</div>
          ))}
        </div>
      </div>
    ),
    ogSize,
  );
}
