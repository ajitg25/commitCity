"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Palette, Save } from "lucide-react";
import Link from "next/link";
import { useGithubSession } from "@/components/chat/useGithubSession";
import {
  HAIR_COLORS,
  RESIDENT_ARCHETYPES,
  SHIRT_COLORS,
  SKIN_COLORS,
  STATUS_HOUR_CHOICES,
} from "@/lib/residents/rules";
import type {
  ResidentArchetype,
  ResidentProfile,
} from "@/types/resident";

interface AvatarStudioProps {
  initialProfile: ResidentProfile | null;
}

function AvatarPreview({
  shirtColor,
  skinColor,
  hairColor,
}: {
  shirtColor: string;
  skinColor: string;
  hairColor: string;
}) {
  return (
    <div className="flex h-44 w-32 items-end justify-center rounded-2xl border border-slate-400/20 bg-[#0b1430] p-3">
      {/* Low-fi CSS mirror of the low-poly in-city avatar. */}
      <div className="relative flex flex-col items-center">
        <div
          className="h-6 w-6 rounded-full border border-white/20"
          style={{ backgroundColor: skinColor }}
        />
        <div
          className="-mt-1 h-2.5 w-7 rounded-t-lg"
          style={{ backgroundColor: hairColor }}
        />
        <div
          className="mt-1 h-14 w-12 rounded-xl border border-white/15"
          style={{ backgroundColor: shirtColor }}
        />
        <div className="mt-1 flex gap-1.5">
          <span className="block h-10 w-3 rounded-b bg-slate-800" />
          <span className="block h-10 w-3 rounded-b bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

/**
 * Signed-in users design the avatar that hangs out next to their tower: pick an
 * archetype, tint shirt / hair / skin, set an expiring status bubble, and add
 * the social links they want other residents to be able to open.
 */
export function AvatarStudio({ initialProfile }: AvatarStudioProps) {
  const session = useGithubSession();
  const [profile, setProfile] = useState<ResidentProfile | null>(initialProfile);
  const [archetype, setArchetype] = useState<ResidentArchetype>(
    initialProfile?.archetype ?? "builder",
  );
  const [shirtColor, setShirtColor] = useState(
    initialProfile?.shirtColor ?? SHIRT_COLORS[2],
  );
  const [hairColor, setHairColor] = useState(
    initialProfile?.hairColor ?? HAIR_COLORS[1],
  );
  const [skinColor, setSkinColor] = useState(
    initialProfile?.skinColor ?? SKIN_COLORS[1],
  );
  const [statusText, setStatusText] = useState(initialProfile?.statusText ?? "");
  const [statusEmoji, setStatusEmoji] = useState(
    initialProfile?.statusEmoji ?? "👋",
  );
  const [statusHours, setStatusHours] = useState<number>(24);
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile?.linkedinUrl ?? "");
  const [xHandle, setXHandle] = useState(
    initialProfile?.xUrl ? initialProfile.xUrl.replace("https://x.com/", "") : "",
  );
  const [portfolioUrl, setPortfolioUrl] = useState(
    initialProfile?.portfolioUrl ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Once GitHub sign-in finishes, pull this user's avatar state.
  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/residents/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { profile: ResidentProfile };
      setProfile(data.profile);
      setArchetype(data.profile.archetype);
      setShirtColor(data.profile.shirtColor);
      setHairColor(data.profile.hairColor);
      setSkinColor(data.profile.skinColor);
      setStatusText(data.profile.statusText ?? "");
      setStatusEmoji(data.profile.statusEmoji ?? "👋");
      setLinkedinUrl(data.profile.linkedinUrl ?? "");
      setXHandle(data.profile.xUrl?.replace("https://x.com/", "") ?? "");
      setPortfolioUrl(data.profile.portfolioUrl ?? "");
    } catch {
      // Signed-out visitors keep the deterministic starter avatar preview.
    }
  }, []);

  useEffect(() => {
    if (!session.loading && session.user) void loadProfile();
  }, [session.loading, session.user, loadProfile]);

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/residents/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          archetype,
          shirtColor,
          hairColor,
          skinColor,
          statusText,
          statusEmoji: statusText ? statusEmoji : "",
          statusHours,
          linkedinUrl,
          xHandle,
          portfolioUrl,
        }),
      });
      const data = (await res.json()) as { profile?: ResidentProfile; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save your avatar.");
        return;
      }
      if (data.profile) setProfile(data.profile);
      setSavedAt(Date.now());
    } catch {
      setError("Network unavailable while saving your avatar.");
    } finally {
      setSaving(false);
    }
  }, [
    archetype,
    shirtColor,
    hairColor,
    skinColor,
    statusText,
    statusEmoji,
    statusHours,
    linkedinUrl,
    xHandle,
    portfolioUrl,
  ]);

  const signedIn = !session.loading && Boolean(session.user);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 text-slate-100">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-white">
            <Palette className="h-5 w-5 text-emerald-300" />
            Your Gitropolis avatar
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Signed-in GitHub residents get an avatar next to their tower. Signed-out
            visitors stay invisible ghosts.
          </p>
        </div>
        <Link
          href="/world"
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-400/25 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to the city
        </Link>
      </div>

      {!signedIn && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          <p className="font-semibold">Avatars are for signed-up users only.</p>
          <p className="mt-1 text-amber-200/80">
            Sign in with GitHub to claim your avatar, status bubble and social
            links. Your Wrapped still works without login.
          </p>
          <button
            type="button"
            onClick={() => session.signIn("/avatar")}
            className="mt-3 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          >
            Sign in with GitHub
          </button>
        </div>
      )}

      <div className="flex flex-col gap-6 rounded-2xl border border-slate-400/20 bg-[#070f20]/95 p-5 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-start">
        <AvatarPreview
          shirtColor={shirtColor}
          skinColor={skinColor}
          hairColor={hairColor}
        />
        <div className="min-w-0 flex-1 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Archetype
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {RESIDENT_ARCHETYPES.map((spec) => (
                <button
                  key={spec.id}
                  type="button"
                  title={spec.blurb}
                  onClick={() => setArchetype(spec.id)}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    archetype === spec.id
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                  }`}
                >
                  {spec.emoji} {spec.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["Shirt", SHIRT_COLORS, shirtColor, setShirtColor],
                ["Hair", HAIR_COLORS, hairColor, setHairColor],
                ["Skin", SKIN_COLORS, skinColor, setSkinColor],
              ] as const
            ).map(([label, palette, value, setter]) => (
              <div key={label}>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {palette.map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`${label} ${color}`}
                      onClick={() => setter(color)}
                      className={`h-6 w-6 rounded-lg border transition ${
                        value === color
                          ? "border-white ring-2 ring-emerald-400"
                          : "border-white/15 hover:border-white/40"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Status bubble
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                value={statusEmoji}
                onChange={(e) => setStatusEmoji(e.target.value.slice(0, 2))}
                aria-label="Status emoji"
                className="w-14 rounded-xl border border-slate-400/25 bg-slate-900 px-2.5 py-2 text-center text-sm text-white"
              />
              <input
                value={statusText}
                onChange={(e) => setStatusText(e.target.value.slice(0, 40))}
                placeholder="e.g. Looking for co-maintainers"
                className="min-w-0 flex-1 rounded-xl border border-slate-400/25 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
              <select
                value={statusHours}
                onChange={(e) => setStatusHours(Number(e.target.value))}
                aria-label="Status duration"
                className="rounded-xl border border-slate-400/25 bg-slate-900 px-2.5 py-2 text-xs text-white"
              >
                {STATUS_HOUR_CHOICES.map((hours) => (
                  <option key={hours} value={hours}>
                    {hours >= 24 ? `${hours / 24}d` : `${hours}h`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs">
              <span className="font-semibold text-slate-300">LinkedIn</span>
              <input
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/you"
                className="mt-1 w-full rounded-xl border border-slate-400/25 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </label>
            <label className="block text-xs">
              <span className="font-semibold text-slate-300">X handle</span>
              <input
                value={xHandle}
                onChange={(e) => setXHandle(e.target.value)}
                placeholder="yourhandle"
                className="mt-1 w-full rounded-xl border border-slate-400/25 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </label>
            <label className="block text-xs">
              <span className="font-semibold text-slate-300">Portfolio</span>
              <input
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://you.dev"
                className="mt-1 w-full rounded-xl border border-slate-400/25 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </label>
          </div>
          <p className="text-[11px] text-slate-500">
            Social links follow the same rule as links in chat: they open for
            GitHub accounts older than 6 months, and are published with
            nofollow attributes.
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={!signedIn || saving}
              onClick={() => void save()}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving…" : "Save avatar"}
            </button>
            {savedAt && !error && (
              <motion.span
                key={savedAt}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-1 text-xs font-semibold text-emerald-300"
              >
                <Check className="h-3.5 w-3.5" />
                Saved — you&apos;re visible in the city now
              </motion.span>
            )}
            {error && <span className="text-xs text-red-300">{error}</span>}
          </div>
        </div>
      </div>

      {profile && (
        <p className="text-center text-[11px] text-slate-500">
          Current avatar: @{profile.username} · archetype {profile.archetype} ·
          shirt {profile.shirtColor}
        </p>
      )}
    </div>
  );
}
