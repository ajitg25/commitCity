"use client";

import { DISTRICT_SPECS } from "@/constants/districts";
import type { TowerData } from "@/types/developer";
import type { CameraTelemetry, CityWorldData } from "@/types/game";

interface RadarMinimapProps {
  worldData: CityWorldData;
  telemetry: CameraTelemetry | null;
  selectedTower: TowerData | null;
  onSelectTower: (tower: TowerData) => void;
}

export function RadarMinimap({
  worldData,
  telemetry,
  selectedTower,
  onSelectTower,
}: RadarMinimapProps) {
  const size = 136;
  const half = worldData.worldSize * 0.56;
  const toMapCoord = (v: number) => ((v + half) / (half * 2)) * size;

  const camX = telemetry ? Math.max(8, Math.min(size - 8, toMapCoord(telemetry.x))) : size / 2;
  const camY = telemetry ? Math.max(8, Math.min(size - 8, toMapCoord(telemetry.z))) : size / 2;
  const camDeg = telemetry ? (telemetry.yaw * 180) / Math.PI : 0;

  return (
    <div className="pointer-events-auto hidden overflow-hidden rounded-2xl border border-slate-400/25 bg-[#091224]/88 p-2 shadow-2xl backdrop-blur-xl sm:block">
      <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        <span>City Radar</span>
        {telemetry && (
          <span className="font-mono text-sky-300">ALT {telemetry.altitude}m</span>
        )}
      </div>

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="rounded-xl bg-slate-950/90 ring-1 ring-slate-400/15"
      >
        {/* District sector tints */}
        {worldData.districts.map((d) => {
          const x = toMapCoord(d.bounds.minX);
          const y = toMapCoord(d.bounds.minZ);
          const w = toMapCoord(d.bounds.maxX) - x;
          const h = toMapCoord(d.bounds.maxZ) - y;
          return (
            <rect
              key={d.id}
              x={x}
              y={y}
              width={Math.max(0, w)}
              height={Math.max(0, h)}
              fill={DISTRICT_SPECS[d.type].accentColor}
              fillOpacity={0.08}
            />
          );
        })}

        {/* Parks */}
        {worldData.blocks
          .filter((b) => b.isPark)
          .map((p) => (
            <rect
              key={p.id}
              x={toMapCoord(p.x - p.width / 2)}
              y={toMapCoord(p.z - p.depth / 2)}
              width={(p.width / (half * 2)) * size}
              height={(p.depth / (half * 2)) * size}
              fill="#34d399"
              fillOpacity={0.28}
              rx={1.5}
            />
          ))}

        {/* Developer towers */}
        {worldData.towers.map((t) => {
          const isSelected = selectedTower?.id === t.id;
          const x = toMapCoord(t.worldX);
          const y = toMapCoord(t.worldZ);
          const isPodium = t.cityRank >= 1 && t.cityRank <= 3;
          const podiumColor =
            t.cityRank === 1
              ? "#fbbf24"
              : t.cityRank === 2
                ? "#e2e8f0"
                : "#d97736";
          const r = isSelected
            ? 3.6
            : isPodium
              ? 3.1
              : t.isTopTen
                ? 2.3
                : t.tier >= 4
                  ? 1.9
                  : 1.3;
          return (
            <g
              key={t.id}
              className="cursor-pointer"
              onClick={() => onSelectTower(t)}
            >
              {isPodium && (
                <circle
                  cx={x}
                  cy={y}
                  r={5.8}
                  fill="none"
                  stroke={podiumColor}
                  strokeWidth={1.1}
                  strokeOpacity={0.9}
                />
              )}
              {!isPodium && t.isTopTen && (
                <circle
                  cx={x}
                  cy={y}
                  r={4.2}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={0.8}
                  strokeOpacity={0.55}
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={r}
                fill={
                  isSelected
                    ? "#fbbf24"
                    : isPodium
                      ? podiumColor
                      : t.isTopTen
                        ? "#7dd3fc"
                        : t.tier >= 5
                          ? "#f472b6"
                          : "#38bdf8"
                }
                fillOpacity={isSelected || t.isTopTen ? 1 : t.tier >= 4 ? 0.85 : 0.5}
              />
            </g>
          );
        })}

        {/* Live Camera Marker + Heading Cone */}
        {telemetry && (
          <g transform={`translate(${camX}, ${camY}) rotate(${camDeg})`}>
            <polygon
              points="0,-2 9,-16 -9,-16"
              fill="#38bdf8"
              fillOpacity={0.28}
            />
            <circle cx={0} cy={0} r={3.2} fill="#f8fafc" stroke="#0284c7" strokeWidth={1.5} />
          </g>
        )}
      </svg>
    </div>
  );
}
