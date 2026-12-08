import { ImageResponse } from "next/og";

// Link preview image (WhatsApp, Telegram, Instagram DMs…) for every page.
export const alt = "Lectova: snap the whiteboard, get exam-ready notes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#f6f5f1",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "28px" }}>
          <svg width="120" height="120" viewBox="0 0 64 64">
            <defs>
              <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#7a6af5" />
                <stop offset="1" stopColor="#4936bf" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="url(#g)" />
            <path d="M14 22v-8h8M42 14h8v8M50 42v8h-8M22 50h-8v-8" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55" />
            <path d="M27 21v22h12" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
          <div style={{ fontSize: 84, fontWeight: 800, color: "#191827" }}>Lectova</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 60, fontWeight: 800, color: "#191827", lineHeight: 1.1 }}>Snap the whiteboard.</div>
        <div style={{ fontSize: 60, fontWeight: 800, color: "#5a48dc", lineHeight: 1.1 }}>Get exam-ready notes.</div>
        <div style={{ marginTop: 32, fontSize: 32, color: "#6b6a78" }}>Clean notes from lecture photos, sorted by class and week.</div>
      </div>
    ),
    size,
  );
}
