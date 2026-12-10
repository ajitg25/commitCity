import { PRODUCT_HUNT_URL } from "@/lib/launch/productHunt";

/** Launch-week strip shown above the homepage navbar. Remove after launch week. */
export function ProductHuntBanner() {
  return (
    <a
      href={PRODUCT_HUNT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="flex w-full items-center justify-center gap-2 bg-[#da552f] px-4 py-1.5 text-center text-xs font-semibold text-white transition hover:bg-[#c4471f] sm:text-sm"
    >
      <span aria-hidden="true">🚀</span>
      <span>We&apos;re live on Product Hunt today. Come say hi →</span>
    </a>
  );
}
