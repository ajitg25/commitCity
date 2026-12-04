"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Compass,
  MapPin,
  Minus,
  Moon,
  Navigation,
  Orbit,
  Plane,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Trophy,
} from "lucide-react";
import { TowerInspectorPanel } from "@/components/developer/TowerInspectorPanel";
import { CitySearchBox } from "@/components/search/CitySearchBox";
import type { CityCanvasHandle } from "@/components/world/CityCanvas";
import { RadarMinimap } from "@/components/world/RadarMinimap";
import { CITIES } from "@/constants/cities";
import { DISTRICT_SPECS } from "@/constants/districts";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getMockDevelopersForCity } from "@/lib/data/mockDevelopers";
import type { DeveloperProfile, TowerData } from "@/types/developer";
import type {
  CameraMode,
  CameraTelemetry,
  HoveredTowerInfo,
  TimeOfDayMode,
} from "@/types/game";

const DynamicCityCanvas = dynamic(
  () =>
    import("@/components/world/CityCanvas").then((mod) => mod.CityCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#070d1a] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
          <p className="text-sm font-medium tracking-wide">
            Building procedural 3D city...
          </p>
        </div>
      </div>
    ),
  }
);

interface WorldExplorerProps {
  initialCityId?: string;
  initialFocusUsername?: string;
  initialCameraMode?: CameraMode;
}

export function WorldExplorer({
  initialCityId = "bengaluru",
  initialFocusUsername,
  initialCameraMode = "orbit",
}: WorldExplorerProps) {
  const canvasRef = useRef<CityCanvasHandle | null>(null);
  const handledInitialFocusRef = useRef<string | null>(null);

  const [cityId, setCityId] = useState(initialCityId);
  const [engineReady, setEngineReady] = useState(false);
  const [customDevelopers, setCustomDevelopers] = useState<
    Record<string, DeveloperProfile[]>
  >({});
  const [selectedTower, setSelectedTower] = useState<TowerData | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<HoveredTowerInfo | null>(null);
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>("day");
  const [cameraMode, setCameraMode] = useState<CameraMode>(initialCameraMode);
  const [telemetry, setTelemetry] = useState<CameraTelemetry | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);

  const worldData = useMemo(() => {
    const baseDevs = getMockDevelopersForCity(cityId, 124);
    const extras = customDevelopers[cityId] ?? [];
    const mergedMap = new Map<string, DeveloperProfile>();
    for (const dev of baseDevs) {
      mergedMap.set(dev.username.toLowerCase(), dev);
    }
    for (const dev of extras) {
      mergedMap.set(dev.username.toLowerCase(), dev);
    }
    return generateCityWorld({
      cityId,
      developers: Array.from(mergedMap.values()),
    });
  }, [cityId, customDevelopers]);

  // Apply initial camera mode (e.g. fly or tour) if requested via URL
  useEffect(() => {
    if (!engineReady || initialFocusUsername) return;
    if (initialCameraMode !== "orbit") {
      canvasRef.current?.setCameraMode(initialCameraMode);
    }
  }, [engineReady, initialCameraMode, initialFocusUsername]);

  // Reliably fly to requested tower once the WebGL engine finishes mounting
  useEffect(() => {
    if (!engineReady || !initialFocusUsername) return;
    const focusKey = `${cityId}:${initialFocusUsername.toLowerCase()}`;
    if (handledInitialFocusRef.current === focusKey) return;

    const match = worldData.towers.find(
      (t) =>
        t.developer.username.toLowerCase() ===
        initialFocusUsername.toLowerCase()
    );
    if (match && canvasRef.current) {
      handledInitialFocusRef.current = focusKey;
      canvasRef.current.selectTower(match, true);
      setSelectedTower(match);
    }
  }, [engineReady, initialFocusUsername, cityId, worldData]);

  const handleCityChange = useCallback((nextCityId: string) => {
    setCityId(nextCityId);
    setSelectedTower(null);
    setHoveredInfo(null);
    setStatusMessage(null);
  }, []);

  const handleTimeModeChange = useCallback((mode: TimeOfDayMode) => {
    setTimeMode(mode);
    canvasRef.current?.setTimeMode(mode);
  }, []);

  const handleCameraModeChange = useCallback((mode: CameraMode) => {
    setCameraMode(mode);
    canvasRef.current?.setCameraMode(mode);
  }, []);

  const handleSelectTowerFromUI = useCallback((tower: TowerData) => {
    setSelectedTower(tower);
    canvasRef.current?.selectTower(tower, true);
  }, []);

  const handleLookupGitHub = useCallback(
    async (username: string) => {
      setIsLookingUp(true);
      setStatusMessage(null);
      try {
        const res = await fetch(
          `/api/github/search?username=${encodeURIComponent(
            username
          )}&city=${encodeURIComponent(cityId)}`
        );
        const data = await res.json();
        if (!res.ok || !data.developer) {
          setStatusMessage(
            data.error || `Could not retrieve public profile for @${username}.`
          );
          return;
        }
        const dev: DeveloperProfile = data.developer;
        setCustomDevelopers((prev) => ({
          ...prev,
          [cityId]: [...(prev[cityId] ?? []), dev],
        }));
        setStatusMessage(
          `Placed @${dev.username} (${dev.publicCommits.toLocaleString()} commits, ${dev.dataQuality}) in ${worldData.config.name}.`
        );
        setTimeout(() => {
          const updatedWorld = generateCityWorld({
            cityId,
            developers: [
              ...getMockDevelopersForCity(cityId, 124),
              ...(customDevelopers[cityId] ?? []),
              dev,
            ],
          });
          const placed = updatedWorld.towers.find(
            (t) =>
              t.developer.username.toLowerCase() === dev.username.toLowerCase()
          );
          if (placed) {
            setSelectedTower(placed);
            canvasRef.current?.selectTower(placed, true);
          }
        }, 120);
      } catch {
        setStatusMessage("Network unavailable for live GitHub lookup.");
      } finally {
        setIsLookingUp(false);
      }
    },
    [cityId, customDevelopers, worldData.config.name]
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070d1a]">
      {/* 3D WebGL Game Viewport */}
      <DynamicCityCanvas
        ref={canvasRef}
        worldData={worldData}
        onTowerSelect={setSelectedTower}
        onTowerHover={setHoveredInfo}
        onCameraModeChange={setCameraMode}
        onTelemetry={setTelemetry}
        onReady={() => setEngineReady(true)}
      />

      {/* Top HUD Bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-400/20 bg-[#091224]/88 px-3 py-2 shadow-xl backdrop-blur-xl md:flex-nowrap">
          <Link
            href="/"
            className="flex items-center gap-2 pr-2 transition hover:opacity-85"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="hidden sm:block">
              <span className="block text-sm font-bold leading-none text-white">
                CommitCity
              </span>
              <span className="text-[10px] font-medium text-sky-300">
                2026 World
              </span>
            </div>
          </Link>

          <div className="h-5 w-px bg-slate-400/20" />

          <label className="sr-only" htmlFor="city-select">
            Select City
          </label>
          <select
            id="city-select"
            value={cityId}
            onChange={(e) => handleCityChange(e.target.value)}
            className="h-8 rounded-lg border border-slate-400/20 bg-slate-900/90 px-2.5 text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
          >
            {CITIES.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}, {city.countryCode}
              </option>
            ))}
          </select>

          <CitySearchBox
            towers={worldData.towers}
            onSelectTower={handleSelectTowerFromUI}
            onLookupGitHub={handleLookupGitHub}
            isLookingUp={isLookingUp}
          />
        </div>

        {/* Right Top Controls: Camera Modes, Time of Day & Leaderboard */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Camera Mode Switcher */}
          <div className="flex items-center gap-1 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1.5 shadow-xl backdrop-blur-xl">
            {(
              [
                { id: "orbit", label: "Orbit", Icon: Orbit, hint: "Orbit Mode" },
                { id: "fly", label: "Fly", Icon: Plane, hint: "Free-Flight Drone (F)" },
                { id: "tour", label: "Tour", Icon: Navigation, hint: "Autopilot Skyline Tour (T)" },
              ] as const
            ).map(({ id, label, Icon, hint }) => (
              <button
                key={id}
                type="button"
                title={hint}
                onClick={() => handleCameraModeChange(id)}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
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

          <div className="flex items-center gap-1 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1.5 shadow-xl backdrop-blur-xl">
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
                onClick={() => handleTimeModeChange(id)}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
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

          <Link
            href="/leaderboard"
            className="flex h-10 items-center gap-1.5 rounded-2xl border border-slate-400/20 bg-[#091224]/88 px-3.5 text-xs font-semibold text-amber-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800"
          >
            <Trophy className="h-4 w-4" />
            <span className="hidden sm:inline">Leaderboard</span>
          </Link>
        </div>
      </header>

      {/* Active Fly / Tour Telemetry Banner */}
      {cameraMode !== "orbit" && (
        <div className="pointer-events-auto absolute left-1/2 top-20 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-400/35 bg-[#091224]/90 px-4 py-1.5 text-xs shadow-xl backdrop-blur-xl">
          {cameraMode === "fly" ? (
            <>
              <Plane className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-semibold text-amber-200">Free-Flight Mode</span>
              <span className="hidden text-slate-300 sm:inline">
                Drag: Steer • WASD: Fly • Space/Shift: Up/Down • Scroll: Speed
              </span>
              {telemetry && (
                <span className="font-mono text-sky-300">
                  {telemetry.flySpeed} m/s • ALT {telemetry.altitude}m
                </span>
              )}
            </>
          ) : (
            <>
              <Navigation className="h-3.5 w-3.5 animate-pulse text-amber-300" />
              <span className="font-semibold text-amber-200">
                Autopilot Skyline Tour
              </span>
              <button
                type="button"
                onClick={() => handleCameraModeChange("fly")}
                className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
              >
                Take Controls (F)
              </button>
            </>
          )}
        </div>
      )}

      {/* Status Toast */}
      {statusMessage && (
        <div className="pointer-events-auto absolute left-1/2 top-32 z-20 -translate-x-1/2 rounded-full border border-sky-400/30 bg-[#091224]/92 px-4 py-1.5 text-xs text-sky-200 shadow-lg backdrop-blur-md">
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
          <p className="font-mono font-bold text-white">
            @{hoveredInfo.tower.developer.username}
          </p>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-300">
            <span className="font-semibold text-sky-300">
              {hoveredInfo.tower.developer.publicCommits.toLocaleString()} commits
            </span>
            <span>•</span>
            <span className="text-amber-300">
              {hoveredInfo.tower.virtualHeight.toFixed(1)}m
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400">
            {hoveredInfo.tower.tierName} • Click to fly & inspect
          </p>
        </div>
      )}

      {/* Developer Inspector Slide-over */}
      <TowerInspectorPanel
        tower={selectedTower}
        onClose={() => {
          setSelectedTower(null);
          canvasRef.current?.selectTower(null, false);
        }}
      />

      {/* Bottom Left: District Quick-Jump & City Stats */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-20 flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-2 shadow-xl backdrop-blur-xl">
          <span className="flex items-center gap-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
            Districts
          </span>
          {worldData.districts.map((district) => (
            <button
              key={district.id}
              type="button"
              onClick={() =>
                canvasRef.current?.focusDistrict(
                  district.center.x,
                  district.center.z
                )
              }
              className="flex items-center gap-1.5 rounded-xl bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 hover:text-white"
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

        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-slate-400/15 bg-[#091224]/82 px-3.5 py-2 text-xs text-slate-300 backdrop-blur-xl">
          <span className="font-semibold text-white">
            {worldData.config.name}
          </span>
          <span className="text-slate-500">•</span>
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
          <span className="hidden text-slate-500 sm:inline">•</span>
          <span className="hidden sm:inline">
            <strong className="font-mono text-amber-300">
              {worldData.stats.parkCount}
            </strong>{" "}
            Parks
          </span>
        </div>
      </div>

      {/* Bottom Right: Radar Minimap, Camera Controls & Hint */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2">
        <RadarMinimap
          worldData={worldData}
          telemetry={telemetry}
          selectedTower={selectedTower}
          onSelectTower={handleSelectTowerFromUI}
        />

        <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-1.5 shadow-xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => canvasRef.current?.zoomIn()}
            title={cameraMode === "fly" ? "Increase Flight Speed" : "Zoom In (+)"}
            aria-label="Zoom In"
            className="rounded-xl p-2 text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => canvasRef.current?.zoomOut()}
            title={cameraMode === "fly" ? "Decrease Flight Speed" : "Zoom Out (-)"}
            aria-label="Zoom Out"
            className="rounded-xl p-2 text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            <Minus className="h-4 w-4" />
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
  );
}
