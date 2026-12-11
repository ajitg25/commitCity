import Link from "next/link";
import { PRODUCT_HUNT_URL } from "@/lib/launch/productHunt";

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
          <Link href="/city-chat" className="transition hover:text-white">
            City Chat
          </Link>
          <Link href="/how-it-works" className="transition hover:text-white">
            How It Works
          </Link>
          <Link href="/contact" className="transition hover:text-white">
            Contact
          </Link>
          <Link href="/data-and-privacy" className="transition hover:text-white">
            Privacy
          </Link>
          <a
            href={PRODUCT_HUNT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#da552f]/50 px-2 py-0.5 text-[#ff8a65] transition hover:border-[#da552f] hover:text-white"
          >
            <span
              aria-hidden="true"
              className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#da552f] text-[9px] font-bold text-white"
            >
              P
            </span>
            On Product Hunt
          </a>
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
