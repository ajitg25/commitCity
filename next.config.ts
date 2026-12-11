import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node:sqlite"],
  // Short share link straight into the 3D world with City Chat open.
  // /city-chat stays a normal page so search engines can index it.
  async redirects() {
    return [{ source: "/chat", destination: "/world?chat=1", permanent: false }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },
};

export default nextConfig;
