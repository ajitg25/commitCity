import Link from "next/link";

interface FooterProps {
  transparent?: boolean;
}

export function Footer({ transparent = false }: FooterProps) {
  return (
    <footer
      className={`w-full border-t border-slate-400/15 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-[11px] sm:text-xs text-slate-400 ${
        transparent ? "bg-slate-950/65 backdrop-blur-md" : "bg-[#060b16]"
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:justify-between sm:px-2">
        <span>© 2026 Gitropolis</span>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
        >
          <Link href="/how-it-works" className="transition hover:text-white">
            How It Works
          </Link>
          <Link href="/contact" className="transition hover:text-white">
            Contact
          </Link>
          <Link href="/data-and-privacy" className="transition hover:text-white">
            Privacy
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
