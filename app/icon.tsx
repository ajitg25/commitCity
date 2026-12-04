import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

export function createCommitCityIconResponse(iconSize = 32) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #38bdf8, #4f46e5)",
          borderRadius: iconSize >= 32 ? 8 : 4,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 2,
          }}
        >
          <div
            style={{
              width: 5,
              height: 11,
              background: "#091224",
              borderRadius: 1,
            }}
          />
          <div
            style={{
              width: 6,
              height: 18,
              background: "#fbbf24",
              borderRadius: 1,
            }}
          />
          <div
            style={{
              width: 5,
              height: 14,
              background: "#091224",
              borderRadius: 1,
            }}
          />
        </div>
      </div>
    ),
    { width: iconSize, height: iconSize }
  );
}

export default function Icon() {
  return createCommitCityIconResponse(32);
}
