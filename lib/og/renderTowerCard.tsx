import { ImageResponse } from "next/og";
import { DISTRICT_SPECS } from "@/constants/districts";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import type { ContributionDay, TowerData } from "@/types/developer";

function buildWindowRows(rows: number, cols: number, seed: number) {
  const result: Array<Array<{ lit: boolean; warm: boolean }>> = [];
  for (let r = 0; r < rows; r += 1) {
    const row: Array<{ lit: boolean; warm: boolean }> = [];
    for (let c = 0; c < cols; c += 1) {
      const h = (r * 31 + c * 17 + seed) % 11;
      row.push({
        lit: h !== 2 && h !== 7 && h !== 10,
        warm: h < 7,
      });
    }
    result.push(row);
  }
  return result;
}

const HEAT_COLORS = ["#1e293b", "#0c4a6e", "#0284c7", "#38bdf8", "#fcd34d"] as const;

/** Splits the daily calendar into week columns (Sunday first), padding the first week. */
function buildHeatmapWeeks(calendar: ContributionDay[] | undefined) {
  if (!calendar || calendar.length === 0) return null;
  const firstDay = new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay();
  const cells: Array<ContributionDay | null> = [...Array(firstDay).fill(null), ...calendar];
  const weeks: Array<Array<ContributionDay | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * Renders a 1200x630 Open Graph / X share card PNG for a Gitropolis developer tower.
 */
export function renderDeveloperShareCardImage(
  tower: TowerData,
  asAttachment = false
): ImageResponse {
  const dev = tower.developer;
  const tierInfo = getBuildingTier(dev.publicCommits);
  const district = DISTRICT_SPECS[tower.districtType];

  // Height scaling inside the 380px skyline illustration box
  const bodyHeight = Math.min(240, Math.max(70, Math.round(tower.virtualHeight * 3.1)));
  const upperHeight = Math.min(110, Math.max(32, Math.round(bodyHeight * 0.45)));
  const podiumHeight = Math.max(24, Math.round(bodyHeight * 0.16));
  const spireHeight = tower.tier >= 3 ? (tower.tier === 5 ? 64 : 42) : 0;

  const bodyRows = buildWindowRows(Math.max(3, Math.floor(bodyHeight / 22)), 5, tower.appearanceSeed);
  const upperRows = buildWindowRows(Math.max(2, Math.floor(upperHeight / 22)), 4, tower.appearanceSeed + 7);
  const heatmapWeeks = buildHeatmapWeeks(dev.calendar);
  const activeDays = dev.calendar?.filter((d) => d.count > 0).length ?? 0;
  const isHttpAvatar = dev.avatarUrl.startsWith("http");
  const initials = dev.username.slice(0, 2).toUpperCase();

  const headers: Record<string, string> = {
    "Cache-Control": "public, max-age=300, s-maxage=900",
  };
  if (asAttachment) {
    headers["Content-Disposition"] = `attachment; filename="gitropolis-${dev.username}-2026.png"`;
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          padding: "52px 58px",
          background:
            "linear-gradient(135deg, #060c1a 0%, #0b1630 55%, #111c3f 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Left Column: Branding, Identity, Metrics */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "62%",
          }}
        >
          {/* Gitropolis Brand Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "linear-gradient(135deg, #38bdf8, #6366f1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 3,
              }}
            >
              <div style={{ width: 6, height: 14, background: "#091224", borderRadius: 2 }} />
              <div style={{ width: 7, height: 24, background: "#fbbf24", borderRadius: 2 }} />
              <div style={{ width: 6, height: 18, background: "#091224", borderRadius: 2 }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 24, fontWeight: 800, color: "#ffffff" }}>
                Gitropolis
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 2,
                  color: "#7dd3fc",
                }}
              >
                2026 GLOBAL METROPOLIS
              </span>
            </div>
          </div>

          {/* Developer Identity */}
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            {isHttpAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={dev.avatarUrl}
                alt={dev.username}
                width={96}
                height={96}
                style={{
                  borderRadius: 24,
                  border: "3px solid rgba(255,255,255,0.22)",
                }}
              />
            ) : (
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 24,
                  background: "linear-gradient(135deg, #1e293b, #0f172a)",
                  border: "3px solid rgba(56,189,248,0.45)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 34,
                  fontWeight: 800,
                  color: "#f8fafc",
                }}
              >
                {initials}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 40, fontWeight: 800, color: "#ffffff" }}>
                {dev.displayName}
              </span>
              <span style={{ fontSize: 22, fontWeight: 600, color: "#38bdf8" }}>
                @{dev.username}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
                <div
                  style={{
                    display: "flex",
                    padding: "5px 14px",
                    borderRadius: 999,
                    background: tierInfo.badgeColor,
                    color: "#091224",
                    fontSize: 15,
                    fontWeight: 800,
                  }}
                >
                  Tier {tower.tier} • {tower.tierName}
                </div>
                <div
                  style={{
                    display: "flex",
                    padding: "5px 14px",
                    borderRadius: 999,
                    background: "rgba(30, 41, 59, 0.9)",
                    border: "1px solid rgba(148, 163, 184, 0.28)",
                    color: "#e2e8f0",
                    fontSize: 15,
                    fontWeight: 600,
                  }}
                >
                  {district.label} • Ring {tower.ring}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Stats Row */}
          <div style={{ display: "flex", gap: 18 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "18px 24px",
                borderRadius: 20,
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid rgba(56, 189, 248, 0.28)",
                minWidth: 215,
              }}
            >
              <span style={{ fontSize: 14, color: "#94a3b8", fontWeight: 600 }}>
                2026 PUBLIC COMMITS
              </span>
              <span style={{ fontSize: 42, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
                {dev.publicCommits.toLocaleString()}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "18px 24px",
                borderRadius: 20,
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid rgba(251, 191, 36, 0.32)",
                minWidth: 215,
              }}
            >
              <span style={{ fontSize: 14, color: "#94a3b8", fontWeight: 600 }}>
                TOWER HEIGHT
              </span>
              <span style={{ fontSize: 42, fontWeight: 800, color: "#fbbf24", marginTop: 4 }}>
                {tower.virtualHeight.toFixed(1)}m
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "18px 22px",
                borderRadius: 20,
                background: "rgba(15, 23, 42, 0.88)",
                border: "1px solid rgba(148, 163, 184, 0.22)",
                flex: 1,
              }}
            >
              <span style={{ fontSize: 14, color: "#94a3b8", fontWeight: 600 }}>
                TOP STACK
              </span>
              <span style={{ fontSize: 26, fontWeight: 700, color: "#34d399", marginTop: 10 }}>
                {dev.primaryLanguage}
              </span>
            </div>
          </div>

          {/* Contribution heatmap (real daily data only) */}
          {heatmapWeeks && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600 }}>
                <span style={{ color: "#94a3b8" }}>2026 ACTIVITY</span>
                <span style={{ color: "#7dd3fc" }}>
                  {activeDays} active days
                  {dev.streakDays > 0 ? ` • ${dev.streakDays}-day best streak` : ""}
                </span>
              </div>
              <div style={{ display: "flex", gap: 2 }}>
                {heatmapWeeks.map((week, wIdx) => (
                  <div key={wIdx} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {week.map((day, dIdx) => (
                      <div
                        key={dIdx}
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 2,
                          background: day ? HEAT_COLORS[day.level] : "transparent",
                          display: "flex",
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Tagline & Plot */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16 }}>
              <span style={{ color: "#7dd3fc", fontWeight: 700 }}>
                www.gitropolis.space
              </span>
              <span style={{ color: "#64748b" }}>•</span>
              <span style={{ color: "#94a3b8" }}>
                Your year in code. Your place in the city.
              </span>
            </div>
            <span style={{ fontSize: 15, fontWeight: 700, color: "#fcd34d" }}>
              {tower.plotCode}
            </span>
          </div>
        </div>

        {/* Right Column: Stylized Architectural Tower Illustration */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-end",
            width: "34%",
            borderRadius: 28,
            background:
              "linear-gradient(180deg, rgba(56,189,248,0.14) 0%, rgba(15,23,42,0.92) 78%, rgba(30,41,59,0.98) 100%)",
            border: "1px solid rgba(148, 163, 184, 0.22)",
            padding: "28px 24px 0 24px",
            position: "relative",
          }}
        >
          {/* Background Silhouette Neighbor Towers */}
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 26,
              width: 58,
              height: 150,
              background: "rgba(30, 41, 59, 0.72)",
              borderTopLeftRadius: 6,
              borderTopRightRadius: 6,
              display: "flex",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              right: 26,
              width: 64,
              height: 185,
              background: "rgba(30, 41, 59, 0.72)",
              borderTopLeftRadius: 6,
              borderTopRightRadius: 6,
              display: "flex",
            }}
          />

          {/* Main Developer Tower */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {spireHeight > 0 && (
              <div
                style={{
                  width: 6,
                  height: spireHeight,
                  background: tower.accentColor,
                  borderTopLeftRadius: 4,
                  borderTopRightRadius: 4,
                  display: "flex",
                }}
              />
            )}

            {/* Crown */}
            <div
              style={{
                width: 82,
                height: 12,
                background: tower.accentColor,
                borderTopLeftRadius: 4,
                borderTopRightRadius: 4,
                display: "flex",
              }}
            />

            {/* Upper Setback */}
            <div
              style={{
                width: 102,
                height: upperHeight,
                background: tower.primaryColor,
                borderLeft: `10px solid ${tower.secondaryColor}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-around",
                padding: "8px 10px",
              }}
            >
              {upperRows.map((row, rIdx) => (
                <div
                  key={rIdx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  {row.map((cell, cIdx) => (
                    <div
                      key={cIdx}
                      style={{
                        width: 12,
                        height: 10,
                        borderRadius: 2,
                        background: cell.lit
                          ? cell.warm
                            ? "#fef08a"
                            : "#bae6fd"
                          : "rgba(15, 23, 42, 0.55)",
                        display: "flex",
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Tier 4-5 Halo Band */}
            {tower.tier >= 4 && (
              <div
                style={{
                  width: 118,
                  height: 7,
                  background: tower.accentColor,
                  display: "flex",
                }}
              />
            )}

            {/* Main Tower Shaft */}
            <div
              style={{
                width: 136,
                height: bodyHeight,
                background: tower.primaryColor,
                borderLeft: `14px solid ${tower.secondaryColor}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-around",
                padding: "10px 12px",
              }}
            >
              {bodyRows.map((row, rIdx) => (
                <div
                  key={rIdx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  {row.map((cell, cIdx) => (
                    <div
                      key={cIdx}
                      style={{
                        width: 14,
                        height: 11,
                        borderRadius: 2,
                        background: cell.lit
                          ? cell.warm
                            ? "#fef08a"
                            : "#bae6fd"
                          : "rgba(15, 23, 42, 0.55)",
                        display: "flex",
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Podium Base */}
            <div
              style={{
                width: 162,
                height: podiumHeight,
                background: tower.secondaryColor,
                borderTop: `3px solid ${tower.accentColor}`,
                display: "flex",
              }}
            />
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers,
    }
  );
}
