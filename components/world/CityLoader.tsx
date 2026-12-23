/**
 * Loading screen: a small skyline that builds itself, a crown drops onto the tallest
 * tower and a helicopter flies by. Pure CSS animation, so it costs nothing while the
 * 3D world is busy loading.
 */
const TOWERS = [
  { x: 22, w: 30, h: 62, color: "#1e3a5f" },
  { x: 58, w: 26, h: 96, color: "#1d4e89" },
  { x: 90, w: 34, h: 74, color: "#0e7490" },
  { x: 130, w: 38, h: 128, color: "#38bdf8", crown: true },
  { x: 174, w: 30, h: 90, color: "#1d4e89" },
  { x: 210, w: 34, h: 66, color: "#1e3a5f" },
  { x: 250, w: 28, h: 104, color: "#0e7490" },
] as const;

const GROUND = 150;

function windowsFor(towerIndex: number, x: number, w: number, h: number) {
  const cols = Math.max(2, Math.floor((w - 8) / 9));
  const rows = Math.floor((h - 10) / 14);
  const cells: Array<{ cx: number; cy: number; key: string; delay: number; warm: boolean }> = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const hash = (towerIndex * 37 + r * 17 + c * 11) % 9;
      if (hash < 3) continue;
      cells.push({
        cx: x + 6 + c * 9,
        cy: GROUND - h + 8 + r * 14,
        key: `${r}-${c}`,
        delay: 0.9 + towerIndex * 0.12 + (hash % 5) * 0.35,
        warm: hash % 2 === 0,
      });
    }
  }
  return cells;
}

export function CityLoader({ fading = false }: { fading?: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading Gitropolis"
      className={`absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-[#070d1a] transition-opacity duration-700 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <svg viewBox="0 0 300 170" className="h-auto w-[min(78vw,380px)]" aria-hidden="true">
        {/* sky glow */}
        <defs>
          <radialGradient id="cl-glow" cx="50%" cy="85%" r="70%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="300" height="170" fill="url(#cl-glow)" />

        {/* helicopter */}
        <g className="cl-heli xmas-hide">
          <rect x="0" y="0" width="16" height="6" rx="3" fill="#fbbf24" />
          <rect x="-9" y="1.5" width="10" height="2" fill="#fbbf24" />
          <rect x="1" y="-4" width="14" height="1.6" rx="0.8" fill="#cbd5e1" className="cl-rotor" />
        </g>

        {/* Santa's sleigh and three reindeer, at Christmas */}
        <g className="cl-heli xmas-svg">
          <path d="M-12-5h3l2 5h10l3-5h2l-2 9h-15Z" fill="#d6202c" />
          <path d="M-13 7h19q3 0 3-3" fill="none" stroke="#f2b632" strokeWidth="1.300" />
          <circle cx="-2" cy="-4" r="3" fill="#d6202c" />
          <circle cx="-1.500" cy="-7.500" r="1.900" fill="#f5d0b0" />
          <path d="M-4-8.500h5l-3.500-4.500Z" fill="#d6202c" />
          <path d="M6-1h34" stroke="#f2b632" strokeWidth="0.600" />
          {[16, 27, 38].map((x) => (
            <g key={x} fill="#b98256" stroke="#b98256" strokeLinecap="round">
              <ellipse cx={x} cy="0" rx="4" ry="1.900" stroke="none" />
              <path d={`M${x + 3}-.5l2.500-4M${x - 3} 1l-2 4M${x - 2} 1l0 4M${x + 2} 1l3 3.500M${x + 5}-5l-1.500-3M${x + 5}-5l1-3`} fill="none" strokeWidth="1" />
              <circle cx={x + 6.300} cy="-4.300" r={x === 38 ? 1.300 : 0.800} fill={x === 38 ? "#ff3b30" : "#b98256"} stroke="none" />
            </g>
          ))}
        </g>

        {TOWERS.map((tower, i) => (
          <g key={i}>
            <rect
              className="cl-tower"
              x={tower.x}
              y={GROUND - tower.h}
              width={tower.w}
              height={tower.h}
              rx="2"
              fill={tower.color}
              style={{ animationDelay: `${i * 0.12}s` }}
            />
            {windowsFor(i, tower.x, tower.w, tower.h).map((cell) => (
              <rect
                key={cell.key}
                className="cl-window"
                x={cell.cx}
                y={cell.cy}
                width="5"
                height="7"
                rx="1"
                fill={cell.warm ? "#fef08a" : "#bae6fd"}
                style={{ animationDelay: `${cell.delay}s` }}
              />
            ))}
            <rect className="cl-crown xmas-svg" x={tower.x - 1} y={GROUND - tower.h - 2} width={tower.w + 2} height="4" rx="2" fill="#f8fafc" />
            {"crown" in tower && tower.crown && (
              <polygon
                className="cl-crown"
                points={`${tower.x},${GROUND - tower.h} ${tower.x + 4},${GROUND - tower.h - 16} ${tower.x + tower.w * 0.3},${GROUND - tower.h - 6} ${tower.x + tower.w / 2},${GROUND - tower.h - 22} ${tower.x + tower.w * 0.7},${GROUND - tower.h - 6} ${tower.x + tower.w - 4},${GROUND - tower.h - 16} ${tower.x + tower.w},${GROUND - tower.h}`}
                fill="#fbbf24"
              />
            )}
          </g>
        ))}
        <rect x="8" y={GROUND} width="284" height="3" rx="1.5" fill="#1e293b" />
      </svg>

      <p className="text-sm font-medium tracking-wide text-slate-300">
        <span className="xmas-hide">Building</span>
        <span className="xmas-inline">Decorating</span> Gitropolis
        <span className="cl-dots" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </p>
    </div>
  );
}
