import Link from "next/link";

interface FooterProps {
  transparent?: boolean;
}

export function Footer({ transparent = false }: FooterProps) {
  return (
    <footer
      className={`w-full border-t border-slate-400/15 px-4 py-4 text-xs text-slate-400 ${
        transparent ? "bg-slate-950/55 backdrop-blur-md" : "bg-[#060b16]"
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row sm:px-2">
        <span>© 2026 CommitCity. All rights reserved.</span>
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
