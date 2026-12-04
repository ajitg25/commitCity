import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CommitCity — Your year in code. Your place in the city.",
  description:
    "Explore a living procedural 3D world where developers from around the world are represented by towers powered by their 2026 public GitHub contributions.",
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
