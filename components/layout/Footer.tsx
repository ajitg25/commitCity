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
        <span>© 2026 CommitCity. All rights reserved.</span>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-4 text-xs"
        >
          <Link href="/" className="transition hover:text-white">
            Home
          </Link>
          <Link href="/github-wrapped-2026" className="transition hover:text-white">
            2026 GitHub Wrapped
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
