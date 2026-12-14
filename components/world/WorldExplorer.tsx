"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Compass,
  Crown,
  Footprints,
  Globe2,
  MapPin,
  Minus,
  Moon,
  Navigation,
  Orbit,
  Palette,
  Plane,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { GlobalChatButton } from "@/components/chat/GlobalChatButton";
import { useGithubSession } from "@/components/chat/useGithubSession";
import { useCityPresence } from "@/components/chat/useCityPresence";
import { CityResidentsPanel } from "@/components/chat/CityResidentsPanel";
import { DmDrawer } from "@/components/chat/DmDrawer";
import { TowerInspectorPanel } from "@/components/developer/TowerInspectorPanel";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";
import { AvatarPicker } from "@/components/residents/AvatarPicker";
import { ResidentPanel } from "@/components/residents/ResidentPanel";
import { CityLoader } from "@/components/world/CityLoader";
import { CitySearchBox } from "@/components/search/CitySearchBox";
import type { CityCanvasHandle } from "@/components/world/CityCanvas";
import { DISTRICT_SPECS } from "@/constants/districts";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { archetypeSpec } from "@/lib/residents/rules";
import {
  loadLocalAvatar,
  localAvatarFromProfile,
} from "@/lib/residents/local";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { triggerHaptic } from "@/lib/ux/haptics";
import type { DeveloperProfile, TowerData } from "@/types/developer";
import type {
  CameraMode,
  CameraTelemetry,
  HoveredPerkInfo,
  HoveredResidentInfo,
  HoveredTowerInfo,
  TimeOfDayMode,
} from "@/types/game";
import type {
  LocalAvatarConfig,
  ResidentAvatar,
  ResidentProfile,
} from "@/types/resident";

const LOADER_MIN_MS = 1700;

const DynamicCityCanvas = dynamic(
  () => import("@/components/world/CityCanvas").then((mod) => mod.CityCanvas),
  {
    ssr: false,
    loading: () => <CityLoader />,
  },
);

interface WorldExplorerProps {
  initialDevelopers: DeveloperProfile[];
  initialFocusUsername?: string;
  initialCameraMode?: CameraMode;
}

export function WorldExplorer({
  initialDevelopers,
  initialFocusUsername,
  initialCameraMode = "orbit",
}: WorldExplorerProps) {
  const canvasRef = useRef<CityCanvasHandle | null>(null);
  const handledInitialFocusRef = useRef<string | null>(null);
  const session = useGithubSession();

  const [engineReady, setEngineReady] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  useEffect(() => {
    if (engineReady) setSoundMuted(canvasRef.current?.isSoundMuted() ?? false);
  }, [engineReady]);

  // Keep the loading animation up for at least this long so the skyline finishes building
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaderDone(true), LOADER_MIN_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!engineReady || !loaderDone) return;
    const timer = window.setTimeout(() => setLoaderGone(true), 800);
    return () => window.clearTimeout(timer);
  }, [engineReady, loaderDone]);

  const toggleSound = useCallback(() => {
    const next = !soundMuted;
    setSoundMuted(next);
    canvasRef.current?.setSoundMuted(next);
  }, [soundMuted]);

  const [developers, setDevelopers] =
    useState<DeveloperProfile[]>(initialDevelopers);
  const [selectedTower, setSelectedTower] = useState<TowerData | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<HoveredTowerInfo | null>(null);
  // Where the visitor last pressed, so a tower's guestbook can open from that spot.
  const lastPointerRef = useRef<{ x: number; y: number; at: number } | null>(
    null,
  );
  // Guestbook note counts per tower owner (lowercase username), for hover cards.
  const [noteCounts, setNoteCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    fetch("/api/chat/counts")
      .then((r) => (r.ok ? r.json() : { counts: {} }))
      .then((d: { counts: Record<string, number> }) =>
        setNoteCounts(d.counts ?? {}),
      )
      .catch(() => {});
  }, []);
  const [bookRequest, setBookRequest] = useState<{
    x: number;
    y: number;
    n: number;
  } | null>(null);

  // Resident avatars: signed-in GitHub users hanging out next to their towers.
  const [hoveredResident, setHoveredResident] =
    useState<HoveredResidentInfo | null>(null);
  const [selectedResident, setSelectedResident] =
    useState<ResidentAvatar | null>(null);
  const [residents, setResidents] = useState<ResidentAvatar[]>([]);
  const [viewerProfile, setViewerProfile] = useState<ResidentProfile | null>(null);
  const [viewerSignedIn, setViewerSignedIn] = useState(false);
  // Device-local avatar: every visitor can become visible, login comes later.
  const [viewerAvatar, setViewerAvatarState] =
    useState<LocalAvatarConfig | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // City presence — declared below after effectiveViewerAvatar is computed.
  const [dmTarget, setDmTarget] = useState<{
    username: string;
    avatarUrl: string | null;
  } | null>(null);

  const handleDm = useCallback(
    (username: string, avatarUrl: string | null) => {
      if (!session.user) {
        session.signIn("/world");
        return;
      }
      setDmTarget({ username, avatarUrl });
    },
    [session],
  );
  const loadResidents = useCallback(async () => {
    try {
      const res = await fetch("/api/residents", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        residents: ResidentAvatar[];
        viewer: { signedIn: boolean; profile: ResidentProfile | null };
      };
      setResidents(data.residents ?? []);
      setViewerProfile(data.viewer?.profile ?? null);
      setViewerSignedIn(Boolean(data.viewer?.signedIn));
    } catch {
      // The city works fine without avatars when Supabase is unreachable.
    }
  }, []);

  useEffect(() => {
    void loadResidents();
  }, [loadResidents, session.loading, session.user?.id]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const channel = supabase
      .channel(`residents:${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "resident_profiles" },
        () => void loadResidents(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadResidents]);

  useEffect(() => {
    setViewerAvatarState(loadLocalAvatar());
  }, []);

  // The effective avatar: the local pick wins, then a linked-GitHub profile.
  const effectiveViewerAvatar =
    viewerAvatar ??
    (viewerSignedIn ? localAvatarFromProfile(viewerProfile) : null);

  // City presence — track the viewer and get the live roster.
  const { roster } = useCityPresence(effectiveViewerAvatar ?? null);
  const viewerHandle =
    viewerSignedIn
      ? (viewerProfile?.username?.toLowerCase() ?? null)
      : (effectiveViewerAvatar?.username?.toLowerCase() ?? null);

  useEffect(() => {
    if (!engineReady) return;
    canvasRef.current?.setViewerAvatar(effectiveViewerAvatar);
  }, [engineReady, effectiveViewerAvatar]);

  useEffect(() => {
    if (!engineReady) return;
    canvasRef.current?.setResidents(
      residents,
      viewerSignedIn ? (viewerProfile?.username ?? null) : null,
    );
  }, [engineReady, residents, viewerSignedIn, viewerProfile]);

  const handleAvatarChosen = useCallback((config: LocalAvatarConfig) => {
    triggerHaptic("success");
    setViewerAvatarState(config);
    // walkAsAvatar warps the camera to the spawn point then enters walk mode.
    canvasRef.current?.walkAsAvatar();
  }, []);

  const handleResidentSelect = useCallback((resident: ResidentAvatar | null) => {
    triggerHaptic(resident ? "select" : "light");
    setSelectedResident(resident);
    if (resident) setSelectedTower(null);
  }, []);
  const [hoveredPerk, setHoveredPerk] = useState<HoveredPerkInfo | null>(null);
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>("day");
  const [cameraMode, setCameraMode] = useState<CameraMode>(initialCameraMode);
  const [telemetry, setTelemetry] = useState<CameraTelemetry | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);

  const worldData = useMemo(
    () => generateCityWorld({ cityId: "global", developers }),
    [developers],
  );

  const topThreeTowers = useMemo(
    () =>
      worldData.towers
        .filter((t) => t.cityRank >= 1 && t.cityRank <= 3)
        .sort((a, b) => a.cityRank - b.cityRank),
    [worldData],
  );

  useEffect(() => {
    if (!engineReady || initialFocusUsername) return;
    if (initialCameraMode !== "orbit") {
      canvasRef.current?.setCameraMode(initialCameraMode);
    }
    // Deep-link /world?mode=walk: warp camera to avatar spawn if one exists.
    if (initialCameraMode === "walk") {
      canvasRef.current?.walkAsAvatar();
    }
  }, [engineReady, initialCameraMode, initialFocusUsername]);

  useEffect(() => {
    if (!engineReady || !initialFocusUsername) return;
    const focusKey = initialFocusUsername.toLowerCase();
    if (handledInitialFocusRef.current === focusKey) return;

    const match = worldData.towers.find(
      (t) => t.developer.username.toLowerCase() === focusKey,
    );
    if (match && canvasRef.current) {
      handledInitialFocusRef.current = focusKey;
      canvasRef.current.selectTower(match, true);
      // Phones: the visitor just left this tower's profile, so skip repeating it as a
      // full-screen card and show the city instead (tap the tower to open the card).
      const isPhone = window.matchMedia("(max-width: 639px)").matches;
      setSelectedTower(isPhone ? null : match);
    }
  }, [engineReady, initialFocusUsername, worldData]);

  const handleTimeModeChange = useCallback((mode: TimeOfDayMode) => {
    triggerHaptic("light");
    setTimeMode(mode);
    canvasRef.current?.setTimeMode(mode);
  }, []);

  const handleCameraModeChange = useCallback((mode: CameraMode) => {
    triggerHaptic("light");
    setCameraMode(mode);
    canvasRef.current?.setCameraMode(mode);
  }, []);

  const handleCanvasTowerSelect = useCallback((tower: TowerData | null) => {
    triggerHaptic(tower ? "select" : "light");
    setSelectedTower(tower);
    // Clicking a tower in the 3D city opens its guestbook, flying out from the
    // click point. Picking a tower from the chips, search or a link also calls
    // this, so require a press on the canvas itself just now.
    const press = lastPointerRef.current;
    lastPointerRef.current = null;
    if (tower && press && performance.now() - press.at < 1500) {
      setBookRequest((prev) => ({
        x: press.x,
        y: press.y,
        n: (prev?.n ?? 0) + 1,
      }));
    }
  }, []);

  const handleSelectTowerFromUI = useCallback((tower: TowerData) => {
    triggerHaptic("select");
    setSelectedTower(tower);
    canvasRef.current?.selectTower(tower, true);
  }, []);

  const handleLookupGitHub = useCallback(
    async (username: string) => {
      triggerHaptic("medium");
      setIsLookingUp(true);
      setStatusMessage(null);
      try {
        const res = await fetch(
          `/api/github/search?username=${encodeURIComponent(username)}`,
        );
        const data = await res.json();
        if (!res.ok || !data.developer) {
          triggerHaptic("warning");
          setStatusMessage(
            data.error || `Could not retrieve public profile for @${username}.`,
          );
          return;
        }
        const dev: DeveloperProfile = data.developer;
        const nextDevelopers = [
          ...developers.filter(
            (d) => d.username.toLowerCase() !== dev.username.toLowerCase(),
          ),
          dev,
        ];
        setDevelopers(nextDevelopers);
        triggerHaptic("success");

        const nextWorld = generateCityWorld({
          cityId: "global",
          developers: nextDevelopers,
        });
        const placed = nextWorld.towers.find(
          (t) =>
            t.developer.username.toLowerCase() === dev.username.toLowerCase(),
        );
        if (placed?.cityRank === 1) {
          setStatusMessage(
            `👑 New #1 Gold Crown! @${dev.username} claimed the tallest tower (${dev.publicCommits.toLocaleString()} commits)!`,
          );
        } else if (placed?.cityRank === 2) {
          setStatusMessage(
            `👑 #2 Silver Crown! @${dev.username} claimed Rank #2 (${dev.publicCommits.toLocaleString()} commits)!`,
          );
        } else if (placed?.cityRank === 3) {
          setStatusMessage(
            `👑 #3 Bronze Crown! @${dev.username} claimed Rank #3 (${dev.publicCommits.toLocaleString()} commits)!`,
          );
        } else if (placed?.isTopTen) {
          setStatusMessage(
            `🏆 Top 10! @${dev.username} entered at Rank #${placed.cityRank} (${dev.publicCommits.toLocaleString()} commits).`,
          );
        } else {
          setStatusMessage(
            `Saved @${dev.username} (${dev.publicCommits.toLocaleString()} commits) at ${dev.assignedPlotCode ?? "new plot"}.`,
          );
        }
        if (placed) {
          setTimeout(() => {
            setSelectedTower(placed);
            canvasRef.current?.selectTower(placed, true);
          }, 80);
        }
      } catch {
        triggerHaptic("warning");
        setStatusMessage("Network unavailable for live GitHub lookup.");
      } finally {
        setIsLookingUp(false);
      }
    },
    [developers],
  );

  const setFlightThruster = (input: {
    forward?: number;
    right?: number;
    vertical?: number;
  }) => {
    canvasRef.current?.setTouchFlightInput(input);
  };

  const hoverNotes = hoveredInfo
    ? (noteCounts[hoveredInfo.tower.developer.username.toLowerCase()] ?? 0)
    : 0;

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#070d1a]"
      onPointerDownCapture={(e) => {
        lastPointerRef.current =
          e.target instanceof HTMLCanvasElement
            ? { x: e.clientX, y: e.clientY, at: performance.now() }
            : null;
      }}
    >
      {/* 3D WebGL Game Viewport */}
      <DynamicCityCanvas
        ref={canvasRef}
        worldData={worldData}
        onTowerSelect={handleCanvasTowerSelect}
        onTowerHover={setHoveredInfo}
        onResidentSelect={handleResidentSelect}
        onResidentHover={setHoveredResident}
        onPerkHover={setHoveredPerk}
        onCameraModeChange={setCameraMode}
        onTelemetry={setTelemetry}
        onReady={() => setEngineReady(true)}
      />

      {/* Loading screen stays up until the 3D world has drawn its first frame, then fades out */}
      {!loaderGone && <CityLoader fading={engineReady && loaderDone} />}

      {/* Top HUD Bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 sm:p-4 md:flex-row md:items-center md:justify-between">
        <div className="pointer-events-auto relative z-10 flex w-full items-center gap-2 rounded-2xl border border-slate-400/20 bg-[#091224]/88 px-2.5 py-2 shadow-xl backdrop-blur-xl md:w-auto md:px-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 pr-1 transition hover:opacity-85"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950">
              <PendingLinkIcon>
                <Building2 className="h-4 w-4" />
              </PendingLinkIcon>
            </div>
            <div className="hidden sm:block">
              <span className="block text-sm font-bold leading-none text-white">
                Gitropolis
              </span>
              <span className="flex items-center gap-1 text-[10px] font-medium text-sky-300">
                <Globe2 className="h-2.5 w-2.5" />
                Global 2026
              </span>
            </div>
          </Link>

          <div className="hidden h-5 w-px bg-slate-400/20 sm:block" />

          <div className="min-w-0 flex-1">
            <CitySearchBox
              towers={worldData.towers}
              onSelectTower={handleSelectTowerFromUI}
              onLookupGitHub={handleLookupGitHub}
              isLookingUp={isLookingUp}
            />
          </div>
        </div>

        {/* Right Top Controls */}
        <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-1.5 md:w-auto md:justify-end md:gap-2">
          <div className="flex items-center gap-0.5 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1 shadow-xl backdrop-blur-xl sm:gap-1 sm:p-1.5">
            {(
              [
                {
                  id: "orbit",
                  label: "Orbit",
                  Icon: Orbit,
                  hint: "Orbit Mode",
                },
                {
                  id: "fly",
                  label: "Fly",
                  Icon: Plane,
                  hint: "Free-Flight Drone (F)",
                },
                {
                  id: "tour",
                  label: "Tour",
                  Icon: Navigation,
                  hint: "Autopilot Skyline Tour (T)",
                },
                {
                  id: "walk",
                  label: "Walk",
                  Icon: Footprints,
                  hint: "Street Walk as your avatar (G)",
                },
              ] as const
            ).map(({ id, label, Icon, hint }) => (
              <button
                key={id}
                type="button"
                title={hint}
                onClick={() => handleCameraModeChange(id)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                  cameraMode === id
                    ? "bg-amber-400 text-slate-950 shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1 shadow-xl backdrop-blur-xl sm:gap-1 sm:p-1.5">
            {(
              [
                { id: "day", label: "Day", Icon: Sun },
                { id: "sunset", label: "Dusk", Icon: Sunrise },
                { id: "night", label: "Night", Icon: Moon },
                { id: "cycle", label: "Cycle", Icon: Sparkles },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                aria-label={`${label} lighting mode`}
                onClick={() => handleTimeModeChange(id)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition sm:px-2.5 ${
                  timeMode === id
                    ? "bg-sky-500 text-slate-950 shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{label}</span>
              </button>
            ))}
          </div>

          <GlobalChatButton variant="world" />

          <Link
            href="/avatar"
            title="Customize your street avatar"
            className="flex h-9 items-center gap-1.5 rounded-2xl border border-emerald-400/30 bg-[#091224]/88 px-2.5 text-[11px] font-semibold text-emerald-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 sm:h-10 sm:px-3.5 sm:text-xs"
          >
            <Palette className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span>Avatar</span>
          </Link>

          {effectiveViewerAvatar && cameraMode !== "walk" && (
            <button
              type="button"
              title="Walk the city as your avatar"
              onClick={() => {
                triggerHaptic("select");
                canvasRef.current?.walkAsAvatar();
              }}
              className="flex h-9 items-center gap-1.5 rounded-2xl border border-emerald-400/50 bg-emerald-500/20 px-2.5 text-[11px] font-semibold text-emerald-200 shadow-xl backdrop-blur-xl transition hover:bg-emerald-500/35 sm:h-10 sm:px-3.5 sm:text-xs"
            >
              <Footprints className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Walk as me</span>
              <span className="sm:hidden">Walk</span>
            </button>
          )}

          <Link
            href="/leaderboard"
            className="flex h-9 items-center gap-1.5 rounded-2xl border border-slate-400/20 bg-[#091224]/88 px-2.5 text-[11px] font-semibold text-amber-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 sm:h-10 sm:px-3.5 sm:text-xs"
          >
            <PendingLinkIcon className="h-3.5 w-3.5 shrink-0 animate-spin sm:h-4 sm:w-4">
              <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </PendingLinkIcon>
            <span className="sm:hidden">Ranks</span>
            <span className="hidden sm:inline">Leaderboard</span>
          </Link>
        </div>
      </header>

      {/* Active Fly / Tour / Walk Telemetry Banner */}
      {cameraMode !== "orbit" && (
        <div className="pointer-events-auto absolute left-1/2 top-28 z-20 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-amber-400/35 bg-[#091224]/90 px-3.5 py-1.5 text-[11px] shadow-xl backdrop-blur-xl sm:top-20 sm:gap-3 sm:px-4 sm:text-xs">
          {cameraMode === "fly" ? (
            <>
              <Plane className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="font-semibold text-amber-200">Free-Flight</span>
              <span className="hidden text-slate-300 md:inline">
                Drag: Steer • WASD: Fly • Space/Shift: Up/Down • Scroll: Speed
              </span>
              {telemetry && (
                <span className="font-mono text-sky-300">
                  {telemetry.flySpeed} m/s • ALT {telemetry.altitude}m
                </span>
              )}
            </>
          ) : cameraMode === "walk" ? (
            <>
              <Footprints className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span className="font-semibold text-emerald-200">Street Walk</span>
              <span className="hidden text-slate-300 md:inline">
                WASD / Arrows: Roam • A/D or ←/→: Turn • Shift: Jog
              </span>
              {!effectiveViewerAvatar && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="rounded-full bg-emerald-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-300"
                >
                  Pick avatar
                </button>
              )}
            </>
          ) : (
            <>
              <Navigation className="h-3.5 w-3.5 shrink-0 animate-pulse text-amber-300" />
              <span className="font-semibold text-amber-200">Skyline Tour</span>
              <button
                type="button"
                onClick={() => handleCameraModeChange("fly")}
                className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
              >
                Fly (F)
              </button>
            </>
          )}
        </div>
      )}

      {/* Touch Flight Pad for Mobile/Touchscreens in Fly Mode */}
      {cameraMode === "fly" && (
        <div className="pointer-events-auto absolute bottom-32 right-3 z-20 flex items-center gap-1.5 rounded-2xl border border-amber-400/30 bg-[#091224]/90 p-2 shadow-xl backdrop-blur-xl md:hidden">
          <button
            type="button"
            aria-label="Fly forward"
            onPointerDown={() => setFlightThruster({ forward: 1 })}
            onPointerUp={() => setFlightThruster({ forward: 0 })}
            onPointerLeave={() => setFlightThruster({ forward: 0 })}
            onPointerCancel={() => setFlightThruster({ forward: 0 })}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-200 active:bg-amber-400 active:text-slate-950"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Fly backward"
            onPointerDown={() => setFlightThruster({ forward: -1 })}
            onPointerUp={() => setFlightThruster({ forward: 0 })}
            onPointerLeave={() => setFlightThruster({ forward: 0 })}
            onPointerCancel={() => setFlightThruster({ forward: 0 })}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 active:bg-sky-500 active:text-slate-950"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              aria-label="Ascend"
              onPointerDown={() => setFlightThruster({ vertical: 1 })}
              onPointerUp={() => setFlightThruster({ vertical: 0 })}
              onPointerLeave={() => setFlightThruster({ vertical: 0 })}
              onPointerCancel={() => setFlightThruster({ vertical: 0 })}
              className="rounded-lg bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-sky-300 active:bg-sky-500 active:text-slate-950"
            >
              UP
            </button>
            <button
              type="button"
              aria-label="Descend"
              onPointerDown={() => setFlightThruster({ vertical: -1 })}
              onPointerUp={() => setFlightThruster({ vertical: 0 })}
              onPointerLeave={() => setFlightThruster({ vertical: 0 })}
              onPointerCancel={() => setFlightThruster({ vertical: 0 })}
              className="rounded-lg bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-300 active:bg-sky-500 active:text-slate-950"
            >
              DN
            </button>
          </div>
        </div>
      )}

      {/* Touch walk pad for phones while roaming the street */}
      {cameraMode === "walk" && (
        <div className="pointer-events-auto absolute bottom-32 right-3 z-20 flex items-center gap-1.5 rounded-2xl border border-emerald-400/30 bg-[#091224]/90 p-2 shadow-xl backdrop-blur-xl md:hidden">
          <button
            type="button"
            aria-label="Turn left"
            onPointerDown={() => canvasRef.current?.setTouchWalkInput({ turn: -1 })}
            onPointerUp={() => canvasRef.current?.setTouchWalkInput({ turn: 0 })}
            onPointerLeave={() => canvasRef.current?.setTouchWalkInput({ turn: 0 })}
            onPointerCancel={() => canvasRef.current?.setTouchWalkInput({ turn: 0 })}
            className="rounded-xl bg-slate-800 px-3 py-2 text-[10px] font-bold text-sky-300 active:bg-sky-500 active:text-slate-950"
          >
            ⟲
          </button>
          <button
            type="button"
            aria-label="Walk forward"
            onPointerDown={() => canvasRef.current?.setTouchWalkInput({ forward: 1 })}
            onPointerUp={() => canvasRef.current?.setTouchWalkInput({ forward: 0 })}
            onPointerLeave={() => canvasRef.current?.setTouchWalkInput({ forward: 0 })}
            onPointerCancel={() => canvasRef.current?.setTouchWalkInput({ forward: 0 })}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200 active:bg-emerald-400 active:text-slate-950"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Walk backward"
            onPointerDown={() => canvasRef.current?.setTouchWalkInput({ forward: -1 })}
            onPointerUp={() => canvasRef.current?.setTouchWalkInput({ forward: 0 })}
            onPointerLeave={() => canvasRef.current?.setTouchWalkInput({ forward: 0 })}
            onPointerCancel={() => canvasRef.current?.setTouchWalkInput({ forward: 0 })}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 active:bg-sky-500 active:text-slate-950"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Turn right"
            onPointerDown={() => canvasRef.current?.setTouchWalkInput({ turn: 1 })}
            onPointerUp={() => canvasRef.current?.setTouchWalkInput({ turn: 0 })}
            onPointerLeave={() => canvasRef.current?.setTouchWalkInput({ turn: 0 })}
            onPointerCancel={() => canvasRef.current?.setTouchWalkInput({ turn: 0 })}
            className="rounded-xl bg-slate-800 px-3 py-2 text-[10px] font-bold text-sky-300 active:bg-sky-500 active:text-slate-950"
          >
            ⟳
          </button>
        </div>
      )}

      {/* Status Toast */}
      {statusMessage && (
        <div className="pointer-events-auto absolute left-1/2 top-36 z-20 max-w-[calc(100vw-2rem)] -translate-x-1/2 truncate rounded-full border border-sky-400/30 bg-[#091224]/92 px-4 py-1.5 text-xs text-sky-200 shadow-lg backdrop-blur-md sm:top-32">
          {statusMessage}
        </div>
      )}

      {/* Hover Tooltip */}
      {hoveredInfo && (
        <div
          className="pointer-events-none fixed z-30 rounded-xl border border-sky-400/35 bg-[#091224]/92 px-3 py-2 text-xs shadow-xl backdrop-blur-md"
          style={{
            left: Math.min(hoveredInfo.screenX + 16, window.innerWidth - 220),
            top: Math.max(hoveredInfo.screenY - 56, 68),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono font-bold text-white">
              @{hoveredInfo.tower.developer.username}
            </p>
            {hoveredInfo.tower.cityRank === 1 ? (
              <span className="rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                👑 #1
              </span>
            ) : hoveredInfo.tower.cityRank === 2 ? (
              <span className="rounded bg-slate-300/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                👑 #2
              </span>
            ) : hoveredInfo.tower.cityRank === 3 ? (
              <span className="rounded bg-orange-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-300">
                👑 #3
              </span>
            ) : hoveredInfo.tower.isTopTen ? (
              <span className="rounded bg-sky-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                Top 10 • #{hoveredInfo.tower.cityRank}
              </span>
            ) : null}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-300">
            <span className="font-semibold text-sky-300">
              {hoveredInfo.tower.developer.publicCommits.toLocaleString()}{" "}
              commits
            </span>
            <span>•</span>
            <span className="text-amber-300">
              {hoveredInfo.tower.virtualHeight.toFixed(1)}m
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400">
            {hoveredInfo.tower.tierName} • Ring {hoveredInfo.tower.ring}
          </p>
          <p className="mt-1.5 border-t border-amber-300/20 pt-1.5 text-[11px] font-semibold text-amber-300">
            📖{" "}
            {hoverNotes > 0
              ? `${hoverNotes} note${hoverNotes === 1 ? "" : "s"} · `
              : ""}
            Leave a note for @{hoveredInfo.tower.developer.username}
          </p>
        </div>
      )}

      {/* Flying perk hover card (founder blimp) */}
      {hoveredPerk && (
        <div
          className="pointer-events-none fixed z-30 rounded-xl border border-amber-400/40 bg-[#091224]/92 px-3 py-2 text-xs shadow-xl backdrop-blur-md"
          style={{
            left: Math.min(hoveredPerk.screenX + 16, window.innerWidth - 230),
            top: Math.max(hoveredPerk.screenY - 56, 68),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono font-bold text-white">
              {hoveredPerk.title}
            </p>
            <span className="rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              {hoveredPerk.badge}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300">
            {hoveredPerk.subtitle}
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-sky-300">
            {hoveredPerk.hint}
          </p>
        </div>
      )}

      {/* Resident avatar hover card */}
      {hoveredResident && (
        <div
          className="pointer-events-none fixed z-30 rounded-xl border border-emerald-400/40 bg-[#091224]/92 px-3 py-2 text-xs shadow-xl backdrop-blur-md"
          style={{
            left: Math.min(hoveredResident.screenX + 16, window.innerWidth - 240),
            top: Math.max(hoveredResident.screenY - 56, 68),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono font-bold text-white">
              @{hoveredResident.resident.username}
            </p>
            <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              {archetypeSpec(hoveredResident.resident.archetype).emoji}{" "}
              {archetypeSpec(hoveredResident.resident.archetype).label}
            </span>
          </div>
          {hoveredResident.resident.statusText && (
            <p className="mt-0.5 text-[11px] text-sky-200">
              {hoveredResident.resident.statusEmoji ?? "💬"}{" "}
              {hoveredResident.resident.statusText}
            </p>
          )}
          <p className="mt-0.5 text-[10px] font-semibold text-emerald-300">
            Click to say hi · exchange links
          </p>
        </div>
      )}

      {/* Developer Inspector Slide-over */}
      <TowerInspectorPanel
        tower={selectedTower}
        bookRequest={bookRequest}
        onClose={() => {
          setSelectedTower(null);
          canvasRef.current?.selectTower(null, false);
        }}
      />

      <ResidentPanel
        resident={selectedResident}
        viewerUsername={viewerHandle}
        onClose={() => setSelectedResident(null)}
        onDm={handleDm}
      />

      {/* Avatar picker: anyone can become visible, login links later */}
      <AvatarPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSaved={handleAvatarChosen}
        onSignIn={() => session.signIn("/world")}
      />

      {/* DM drawer: floating bottom-right when a conversation is open */}
      <AnimatePresence>
        {dmTarget && (
          <div className="pointer-events-auto absolute bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
            <DmDrawer
              partnerUsername={dmTarget.username}
              partnerAvatarUrl={dmTarget.avatarUrl}
              onClose={() => setDmTarget(null)}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Ghost banner: visitors stay translucent until they pick an avatar */}
      {!effectiveViewerAvatar && engineReady && (
        <div className="pointer-events-auto absolute bottom-28 left-1/2 z-20 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-slate-300/25 bg-[#091224]/92 px-3.5 py-2 text-[11px] text-slate-300 shadow-xl backdrop-blur-xl sm:bottom-32 sm:text-xs">
          <Users className="h-4 w-4 shrink-0 text-slate-300" />
          <span className="font-semibold text-slate-200">
            You&apos;re invisible in the city
          </span>
          <span className="hidden sm:inline">
            Pick an avatar — no sign-in needed — then roam the street.
          </span>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="rounded-full bg-emerald-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-300"
          >
            Become visible
          </button>
        </div>
      )}

      {/* Responsive Bottom HUD Wrapper (Zero Overlap on Mobile & Desktop) */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col gap-2 sm:inset-x-4 sm:bottom-4 sm:flex-row sm:items-end sm:justify-between">
        {/* Bottom Left: District Quick-Jump & Global Ring Stats + city presence */}
        <div className="flex min-w-0 flex-col gap-2">
          {/* Who's in the city now */}
          <CityResidentsPanel
            roster={roster}
            viewerUsername={viewerHandle}
            onDm={handleDm}
          />
          <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1.5 shadow-xl backdrop-blur-xl [scrollbar-width:none] sm:p-2 [&::-webkit-scrollbar]:hidden">
            <span className="flex shrink-0 items-center gap-1 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:px-2 sm:text-[11px]">
              <MapPin className="h-3 w-3 text-sky-400 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Districts</span>
            </span>
            {topThreeTowers.map((leader) => {
              const chipStyle =
                leader.cityRank === 1
                  ? "border-amber-400/45 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25"
                  : leader.cityRank === 2
                    ? "border-slate-300/40 bg-slate-300/15 text-slate-100 hover:bg-slate-300/25"
                    : "border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25";
              const iconStyle =
                leader.cityRank === 1
                  ? "text-amber-300"
                  : leader.cityRank === 2
                    ? "text-slate-200"
                    : "text-orange-300";

              return (
                <button
                  key={leader.id}
                  type="button"
                  onClick={() => handleSelectTowerFromUI(leader)}
                  title={`Fly to #${leader.cityRank} Crown holder @${leader.developer.username}`}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition sm:text-xs ${chipStyle}`}
                >
                  <Crown className={`h-3 w-3 ${iconStyle}`} />
                  <span>
                    #{leader.cityRank} @{leader.developer.username}
                  </span>
                </button>
              );
            })}
            {worldData.districts.map((district) => (
              <button
                key={district.id}
                type="button"
                onClick={() =>
                  canvasRef.current?.focusDistrict(
                    district.center.x,
                    district.center.z,
                  )
                }
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700 hover:text-white sm:text-xs"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: DISTRICT_SPECS[district.type].accentColor,
                  }}
                />
                <span>{district.name}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-slate-400/15 bg-[#091224]/82 px-3 py-2 text-[11px] text-slate-300 backdrop-blur-xl sm:gap-3 sm:px-3.5 sm:text-xs">
              <span className="hidden font-semibold text-white sm:inline">
                Global Metropolis
              </span>
              <span className="hidden text-slate-500 sm:inline">•</span>
              <span>
                <strong className="font-mono text-sky-300">
                  {worldData.stats.towerCount}
                </strong>{" "}
                Towers
              </span>
              <span className="text-slate-500">•</span>
              <span>
                <strong className="font-mono text-emerald-300">
                  {worldData.stats.totalPlots}
                </strong>{" "}
                Plots
              </span>
              <span className="text-slate-500">•</span>
              <span>
                <strong className="font-mono text-amber-300">
                  {worldData.stats.ringCount}
                </strong>{" "}
                Rings
              </span>
              <span className="hidden text-slate-500 md:inline">•</span>
              <span className="hidden text-[11px] text-slate-400 md:inline">
                © 2026 • Built by{" "}
                <a
                  href="https://x.com/unfiltered_ajit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-semibold text-sky-300 hover:text-amber-300"
                >
                  @unfiltered_ajit
                </a>{" "}
                • Music: “Easy Lemon” by{" "}
                <a
                  href="https://incompetech.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 hover:text-amber-300"
                >
                  Kevin MacLeod
                </a>{" "}
                (
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 hover:text-amber-300"
                >
                  CC BY 4.0
                </a>
                )
              </span>
            </div>

            {/* Mobile-only inline Zoom/Overview buttons so nothing collides */}
            <div className="pointer-events-auto flex shrink-0 items-center gap-1 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1 shadow-xl backdrop-blur-xl sm:hidden">
              <button
                type="button"
                onClick={() => canvasRef.current?.zoomIn()}
                aria-label="Zoom In"
                className="rounded-xl p-1.5 text-slate-200 hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => canvasRef.current?.zoomOut()}
                aria-label="Zoom Out"
                className="rounded-xl p-1.5 text-slate-200 hover:bg-slate-800"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundMuted ? "Turn sound on" : "Turn sound off"}
                aria-pressed={!soundMuted}
                title={soundMuted ? "Sound off" : "Sound on"}
                className="rounded-xl p-1.5 text-slate-200 hover:bg-slate-800"
              >
                {soundMuted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => canvasRef.current?.resetCamera()}
                aria-label="Reset Camera Overview"
                className="rounded-xl bg-slate-800/80 p-1.5 text-slate-100 hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Right (Desktop / Tablet): Camera Controls & Hint */}
        <div className="hidden flex-col items-end gap-2 sm:flex">
          <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1.5 shadow-xl backdrop-blur-xl">
            <button
              type="button"
              onClick={() => canvasRef.current?.zoomIn()}
              title={
                cameraMode === "fly" ? "Increase Flight Speed" : "Zoom In (+)"
              }
              aria-label="Zoom In"
              className="rounded-xl p-2 text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => canvasRef.current?.zoomOut()}
              title={
                cameraMode === "fly" ? "Decrease Flight Speed" : "Zoom Out (-)"
              }
              aria-label="Zoom Out"
              className="rounded-xl p-2 text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundMuted ? "Turn sound on" : "Turn sound off"}
              aria-pressed={!soundMuted}
              title={soundMuted ? "Sound off" : "Sound on"}
              className="rounded-xl p-2 text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              {soundMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => canvasRef.current?.resetCamera()}
              title="Reset Camera Overview (R)"
              aria-label="Reset Camera Overview"
              className="flex items-center gap-1.5 rounded-xl bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Overview</span>
            </button>
          </div>

          <div className="hidden items-center gap-2 rounded-xl border border-slate-400/15 bg-[#091224]/78 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-md md:flex">
            <Compass className="h-3.5 w-3.5 text-sky-400" />
            <span>
              F: Fly Drone • T: Skyline Tour • R: Overview • Click Tower: Fly &
              Inspect
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
