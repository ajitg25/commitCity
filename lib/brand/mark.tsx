import { ImageResponse } from "next/og";

const NAVY = "#0b1428";
const SKY = "#38bdf8";
const AMBER = "#fbbf24";

/**
 * Gitropolis mark: a tower wearing the Top-3 crown. Drawn on a 32-unit grid with
 * bold shapes so it stays readable at 16 px in a browser tab.
 */
function Mark({ size, rounded }: { size: number; rounded: boolean }) {
  const windows = [0, 1, 2, 3].flatMap((row) =>
    [12.4, 17.4].map((x) => (
      <rect key={`${row}-${x}`} x={x} y={15 + row * 3.7} width="2.2" height="2.2" fill={NAVY} />
    ))
  );

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx={rounded ? 7 : 0} fill={NAVY} />
      <path d="M8.5 12.5 L10 4.5 L13.5 9 L16 3 L18.5 9 L22 4.5 L23.5 12.5Z" fill={AMBER} />
      <rect x="10" y="12.5" width="12" height="16.5" rx="1" fill={SKY} />
      {windows}
    </svg>
  );
}

/** PNG response of the mark. `rounded: false` gives a full-bleed square (iOS rounds it itself). */
export function createMarkResponse(size: number, rounded = true) {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%" }}>
        <Mark size={size} rounded={rounded} />
      </div>
    ),
    { width: size, height: size }
  );
}
