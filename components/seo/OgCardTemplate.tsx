import { ImageResponse } from "next/og";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

export const OG_IMAGE_CONTENT_TYPE = "image/png";

interface OgCardOptions {
  badge: string;
  headlinePrimary: string;
  headlineAccent: string;
  subtitle: string;
  accentColor?: string;
}

export function renderGitropolisOgCard({
  badge,
  headlinePrimary,
  headlineAccent,
  subtitle,
  accentColor = "#38bdf8",
}: OgCardOptions): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #060c1a 0%, #0d1b38 60%, #172554 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: "linear-gradient(135deg, #38bdf8, #6366f1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
            }}
          >
            <div style={{ width: 7, height: 16, background: "#091224", borderRadius: 2 }} />
            <div style={{ width: 8, height: 28, background: "#fbbf24", borderRadius: 2 }} />
            <div style={{ width: 7, height: 20, background: "#091224", borderRadius: 2 }} />
          </div>
          <span style={{ fontSize: 30, fontWeight: 800 }}>Gitropolis</span>
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              padding: "6px 14px",
              borderRadius: 999,
              background: "rgba(56, 189, 248, 0.16)",
              color: "#7dd3fc",
              marginLeft: 8,
            }}
          >
            {badge}
          </span>
          <span
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: "#94a3b8",
              marginLeft: "auto",
            }}
          >
            www.gitropolis.space
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 62,
              fontWeight: 800,
              lineHeight: 1.08,
            }}
          >
            <span>{headlinePrimary}</span>
            <span style={{ color: accentColor }}>{headlineAccent}</span>
          </div>
          <span style={{ fontSize: 24, color: "#cbd5e1", maxWidth: 860 }}>
            {subtitle}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
          {[74, 118, 56, 152, 96, 174, 68, 128, 142, 88, 110].map((h, idx) => (
            <div
              key={idx}
              style={{
                width: 78,
                height: h,
                borderTopLeftRadius: 8,
                borderTopRightRadius: 8,
                background:
                  idx === 5
                    ? "linear-gradient(180deg, #fbbf24, #d97706)"
                    : idx % 2 === 0
                      ? "linear-gradient(180deg, #38bdf8, #1e40af)"
                      : "linear-gradient(180deg, #818cf8, #312e81)",
                display: "flex",
              }}
            />
          ))}
        </div>
      </div>
    ),
    { ...OG_IMAGE_SIZE }
  );
}
