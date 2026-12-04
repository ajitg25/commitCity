"use client";

import { useState } from "react";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { DISTRICT_SPECS } from "@/constants/districts";
import type { TowerData } from "@/types/developer";

interface ShareTowerActionsProps {
  tower: TowerData;
  compact?: boolean;
}

export function ShareTowerActions({
  tower,
  compact = false,
}: ShareTowerActionsProps) {
  const [copied, setCopied] = useState(false);

  const username = tower.developer.username;
  const districtLabel = DISTRICT_SPECS[tower.districtType].label;
  const profilePath = `/developer/${encodeURIComponent(username)}`;
  const downloadHref = `/api/og/${encodeURIComponent(username)}?download=1`;

  const buildShareUrl = () => {
    if (typeof window === "undefined") return profilePath;
    return `${window.location.origin}${profilePath}`;
  };

  const handleShareOnX = () => {
    const shareUrl = buildShareUrl();
    const tweetText = `My 2026 @CommitCity tower is ${tower.virtualHeight.toFixed(
      1
    )}m tall (Tier ${tower.tier} • ${tower.tierName}) with ${tower.developer.publicCommits.toLocaleString()} public commits in ${districtLabel}!\n\nExplore my tower:`;

    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      tweetText
    )}&url=${encodeURIComponent(shareUrl)}`;
    window.open(intentUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = async () => {
    const url = buildShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is restricted
      window.prompt("Copy your CommitCity tower URL:", url);
    }
  };

  return (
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

      <a
        href={downloadHref}
        download={`commitcity-${username}-2026.png`}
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
        {copied ? (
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
  );
}
