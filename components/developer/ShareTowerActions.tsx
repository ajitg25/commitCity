"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Image as ImageIcon, Share2 } from "lucide-react";
import { DISTRICT_SPECS } from "@/constants/districts";
import { trackTowerShare } from "@/lib/analytics/events";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import { PRODUCTION_SITE_URL } from "@/lib/seo/site";
import { triggerHaptic } from "@/lib/ux/haptics";
import type { TowerData } from "@/types/developer";

interface ShareTowerActionsProps {
  tower: TowerData;
  compact?: boolean;
}

export function ShareTowerActions({
  tower,
  compact = false,
}: ShareTowerActionsProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [cardNotice, setCardNotice] = useState<string | null>(null);
  const preloadedBlobRef = useRef<Blob | null>(null);

  const username = tower.developer.username;
  const districtLabel = DISTRICT_SPECS[tower.districtType].label;
  const profilePath = getDeveloperYearPath(username);
  const ogImagePath = `/api/og/${encodeURIComponent(username)}`;
  const downloadHref = `${ogImagePath}?download=1`;

  // Pre-fetch the PNG card so mobile navigator.share({ files }) executes inside the tap gesture
  useEffect(() => {
    let active = true;
    fetch(ogImagePath)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (active && blob) {
          preloadedBlobRef.current = blob;
        }
      })
      .catch(() => {
        // Ignore prefetch error; click handler will fetch on demand if needed
      });
    return () => {
      active = false;
    };
  }, [ogImagePath]);

  const buildShareUrl = (preferProduction = false) => {
    if (preferProduction || typeof window === "undefined") {
      return `${PRODUCTION_SITE_URL}${profilePath}`;
    }
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const origin = isLocal ? window.location.origin : PRODUCTION_SITE_URL;
    return `${origin}${profilePath}`;
  };

  const copyCardPngToClipboard = async (): Promise<boolean> => {
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard?.write ||
      typeof ClipboardItem === "undefined"
    ) {
      return false;
    }
    try {
      const pngBlobPromise = preloadedBlobRef.current
        ? Promise.resolve(preloadedBlobRef.current)
        : fetch(ogImagePath).then((res) => {
            if (!res.ok) throw new Error("Failed to fetch share card");
            return res.blob();
          });
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": pngBlobPromise }),
      ]);
      return true;
    } catch {
      return false;
    }
  };

  const handleShareOnX = async () => {
    triggerHaptic("medium");
    const shareUrl = buildShareUrl(true);
    const tweetText = `My 2026 Gitropolis tower is ${tower.virtualHeight.toFixed(
      1
    )}m tall (Tier ${tower.tier} • ${tower.tierName}) with ${tower.developer.publicCommits.toLocaleString()} public commits in ${districtLabel}!\n\nExplore my tower:`;

    const isMobileDevice =
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    const isLocalHost =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");

    // On mobile browsers (iOS Safari / Android Chrome), share the actual PNG image file directly
    if (
      isMobileDevice &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function"
    ) {
      try {
        const blob =
          preloadedBlobRef.current ??
          (await fetch(ogImagePath).then((r) => (r.ok ? r.blob() : null)));

        if (blob) {
          const file = new File([blob], `gitropolis-${username}-2026.png`, {
            type: "image/png",
          });
          if (navigator.canShare({ files: [file] })) {
            trackTowerShare("web_share", username, tower.tier);
            await navigator.share({
              files: [file],
              title: `${tower.developer.displayName} in Gitropolis 2026`,
              text: `${tweetText} ${shareUrl}`,
            });
            return;
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      tweetText
    )}&url=${encodeURIComponent(shareUrl)}`;

    trackTowerShare("x_intent", username, tower.tier);
    window.open(intentUrl, "_blank", "noopener,noreferrer");
    const copiedImage = await copyCardPngToClipboard();

    if (copiedImage) {
      setCardNotice(
        isLocalHost
          ? "Card PNG copied — press Ctrl+V / ⌘V in X (localhost URLs cannot auto-preview)."
          : "Card PNG copied — press Ctrl+V / ⌘V in X to attach directly!"
      );
      setTimeout(() => setCardNotice(null), 6000);
    } else if (isLocalHost) {
      setCardNotice(
        "Tip: Download Card to attach on X while running on localhost."
      );
      setTimeout(() => setCardNotice(null), 5000);
    }
  };

  const handleCopyCardImage = async () => {
    const ok = await copyCardPngToClipboard();
    if (ok) trackTowerShare("copy_image", username, tower.tier);
    triggerHaptic(ok ? "success" : "warning");
    setCardNotice(
      ok
        ? "Card image copied to clipboard — paste into X!"
        : "Use Download Card to save the PNG."
    );
    setTimeout(() => setCardNotice(null), 3500);
  };

  const handleCopyLink = async () => {
    const url = buildShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      trackTowerShare("copy_link", username, tower.tier);
      triggerHaptic("success");
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.prompt("Copy your Gitropolis tower URL:", url);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className={`flex flex-wrap items-center gap-2 ${compact ? "pt-1" : ""}`}>
        <button
          type="button"
          onClick={handleShareOnX}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-white font-bold text-slate-950 transition hover:bg-slate-200 ${
            compact ? "flex-1 px-3 py-2 text-xs" : "px-4 py-2.5 text-sm"
          }`}
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share on X</span>
        </button>

        {!compact && (
          <button
            type="button"
            onClick={handleCopyCardImage}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3.5 py-2.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/25"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Copy Image</span>
          </button>
        )}

        <a
          href={downloadHref}
          download={`gitropolis-${username}-2026.png`}
          onClick={() => trackTowerShare("download_card", username, tower.tier)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 font-semibold text-sky-200 transition hover:bg-sky-500/25 ${
            compact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-sm"
          }`}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{compact ? "Card" : "Download Card"}</span>
        </a>

        <button
          type="button"
          onClick={handleCopyLink}
          aria-label="Copy profile link"
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-400/25 bg-slate-800/85 font-medium text-slate-100 transition hover:bg-slate-700 ${
            compact ? "px-2.5 py-2 text-xs" : "px-3.5 py-2.5 text-sm"
          }`}
        >
          {copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>{compact ? "" : "Copied"}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{compact ? "" : "Copy Link"}</span>
            </>
          )}
        </button>
      </div>

      {cardNotice && (
        <p className="text-[11px] font-medium text-sky-300">{cardNotice}</p>
      )}
    </div>
  );
}
