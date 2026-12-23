/**
 * Christmas dressing for the site. Everything is always in the markup and shown by CSS only
 * when <html data-season="christmas"> is set (see lib/season/christmas.ts and globals.css).
 */

/** Santa hat worn by the G of the wordmark. Sized in em, so it follows the text. */
function SantaHat() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true" className="xmas-hat">
      <path d="M7 30C9 14 20 4 32 5c6 .6 10 5 11 12-4-3-7-3.500-9-2.500 3 5 4 10 4 15.500Z" fill="#d6202c" />
      <path d="M34 14.500c3 5 4 10 4 15.500h-7c1-6 .5-11 3-15.500Z" fill="#a3141e" />
      <rect x="3" y="28" width="39" height="9.500" rx="4.750" fill="#f8fafc" />
      <circle cx="43" cy="19" r="4.800" fill="#f8fafc" />
    </svg>
  );
}

/** "Gitropolis", with a Santa hat on the G at Christmas. */
export function Wordmark() {
  return (
    <>
      <span className="relative inline-block">
        G<SantaHat />
      </span>
      itropolis
    </>
  );
}

const BULBS = ["#ff4d4d", "#ffd166", "#4ade80", "#60a5fa", "#ff9f45"];
const SPACING = 48;
const COUNT = 60;

/** A string of coloured lights hanging from the bottom edge of the header. */
export function LightString() {
  return (
    <div aria-hidden="true" className="xmas-block pointer-events-none absolute inset-x-0 top-full h-7 overflow-hidden">
      <svg width={SPACING * COUNT} height="28" className="block">
        <path
          d={`M0 0${Array.from({ length: COUNT }, () => `q${SPACING / 2} 18 ${SPACING} 0`).join("")}`}
          fill="none"
          stroke="#1f6b45"
          strokeWidth="1.5"
        />
        {Array.from({ length: COUNT }, (_, i) => {
          const color = BULBS[i % BULBS.length];
          return (
            <g key={i} className="xmas-bulb" style={{ animationDelay: `${(i % 5) * -0.7}s` }}>
              <circle cx={SPACING * (i + 0.5)} cy="15" r="9" fill={color} opacity="0.22" />
              <ellipse cx={SPACING * (i + 0.5)} cy="15" rx="3.4" ry="5" fill={color} />
              <rect x={SPACING * (i + 0.5) - 2} y="7.500" width="4" height="3.500" rx="1" fill="#1f6b45" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
