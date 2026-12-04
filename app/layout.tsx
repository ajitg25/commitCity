import type { Metadata } from "next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "CommitCity — Your year in code. Your place in the city.",
  description:
    "Explore a living procedural 3D world where developers from around the world are represented by towers powered by their 2026 public GitHub contributions.",
  openGraph: {
    title: "CommitCity — Your year in code. Your place in the city.",
    description:
      "Every GitHub developer claims a persistent plot in an expanding global 3D metropolis powered by 2026 public commits.",
    type: "website",
    siteName: "CommitCity",
  },
  twitter: {
    card: "summary_large_image",
    title: "CommitCity — Your year in code. Your place in the city.",
    description:
      "Explore the 2026 Global Developer Metropolis and claim your GitHub tower.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#070d1a] text-slate-50 antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
