import Link from "next/link";

interface FooterProps {
  transparent?: boolean;
}

export function Footer({ transparent = false }: FooterProps) {
  return (
    <footer
      className={`w-full border-t border-slate-400/15 px-4 py-4 text-xs text-slate-400 ${
        transparent ? "bg-slate-950/65 backdrop-blur-md" : "bg-[#060b16]"
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row sm:px-2">
        <span>© 2026 Gitropolis. All rights reserved.</span>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs"
        >
          <Link href="/" className="transition hover:text-white">
            Home
          </Link>
          <Link href="/github-wrapped-2026" className="transition hover:text-white">
            GitHub Wrapped 2026
          </Link>
          <Link href="/developer-wrapped-2026" className="transition hover:text-white">
            Developer Wrapped
          </Link>
          <Link href="/github-year-in-review" className="transition hover:text-white">
            Year in Review
          </Link>
          <Link href="/stats" className="transition hover:text-white">
            City Stats
          </Link>
          <Link href="/how-it-works" className="transition hover:text-white">
            How It Works
          </Link>
          <Link href="/data-and-privacy" className="transition hover:text-white">
            Data &amp; Privacy
          </Link>
          <Link href="/world" className="transition hover:text-white">
            3D World
          </Link>
          <Link href="/leaderboard" className="transition hover:text-white">
            Leaderboard
          </Link>
          <Link href="/#faq" className="transition hover:text-white">
            FAQ
          </Link>
        </nav>

        <span>
          Built by{" "}
          <Link
            href="https://x.com/unfiltered_ajit"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono font-semibold text-sky-300 transition hover:text-amber-300"
          >
            @unfiltered_ajit
          </Link>
        </span>
      </div>
    </footer>
  );
}
