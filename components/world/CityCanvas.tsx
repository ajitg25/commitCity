"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { Game } from "@/game/core/Game";
import { isChristmasPage } from "@/lib/season/christmas";
import type { TowerData } from "@/types/developer";
import type {
  CameraMode,
  CameraTelemetry,
  CityWorldData,
  HoveredPerkInfo,
  HoveredTowerInfo,
  TimeOfDayMode,
} from "@/types/game";

export interface CityCanvasHandle {
  selectTower: (tower: TowerData | null, moveCamera?: boolean) => void;
  focusDistrict: (centerX: number, centerZ: number) => void;
  setCameraMode: (mode: CameraMode) => void;
  setTouchFlightInput: (input: {
    forward?: number;
    right?: number;
    vertical?: number;
  }) => void;
  resetCamera: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setTimeMode: (mode: TimeOfDayMode) => void;
  isSoundMuted: () => boolean;
  setSoundMuted: (muted: boolean) => void;
}

interface CityCanvasProps {
  worldData: CityWorldData;
  onTowerSelect?: (tower: TowerData | null) => void;
  onTowerHover?: (info: HoveredTowerInfo | null) => void;
  onPerkHover?: (info: HoveredPerkInfo | null) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onTelemetry?: (telemetry: CameraTelemetry) => void;
  onReady?: () => void;
}

export const CityCanvas = forwardRef<CityCanvasHandle, CityCanvasProps>(
  function CityCanvas(
    {
      worldData,
      onTowerSelect,
      onTowerHover,
      onPerkHover,
      onCameraModeChange,
      onTelemetry,
      onReady,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const gameRef = useRef<Game | null>(null);
    const loadedWorldRef = useRef<CityWorldData | null>(null);
    const callbacksRef = useRef({
      onTowerSelect,
      onTowerHover,
      onPerkHover,
      onCameraModeChange,
      onTelemetry,
      onReady,
    });

    useEffect(() => {
      callbacksRef.current = {
        onTowerSelect,
        onTowerHover,
      onPerkHover,
        onCameraModeChange,
        onTelemetry,
        onReady,
      };
    }, [onTowerSelect, onTowerHover, onPerkHover, onCameraModeChange, onTelemetry, onReady]);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      // Date and ?theme= link pick the look; the same mark drives the Christmas page styles
      const theme = isChristmasPage() ? "christmas" : "default";
      const game = new Game(container, worldData, {
        onTowerSelect: (tower) => callbacksRef.current.onTowerSelect?.(tower),
        onTowerHover: (info) => callbacksRef.current.onTowerHover?.(info),
        onPerkHover: (info) => callbacksRef.current.onPerkHover?.(info),
        onCameraModeChange: (mode) =>
          callbacksRef.current.onCameraModeChange?.(mode),
        onTelemetry: (telemetry) =>
          callbacksRef.current.onTelemetry?.(telemetry),
      },
      { theme }
      );
      // Christmas opens at night, when the lights and the tree show best
      if (theme === "christmas") game.setTimeMode("night");
      gameRef.current = game;
      loadedWorldRef.current = worldData;
      callbacksRef.current.onReady?.();

      return () => {
        game.dispose();
        gameRef.current = null;
        loadedWorldRef.current = null;
      };
      // Mount the WebGL engine once; city switches call loadWorld below
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      if (gameRef.current && loadedWorldRef.current !== worldData) {
        loadedWorldRef.current = worldData;
        gameRef.current.loadWorld(worldData);
      }
    }, [worldData]);

    useImperativeHandle(ref, () => ({
      selectTower: (tower, moveCamera = true) => {
        gameRef.current?.selectTower(tower, moveCamera);
      },
      focusDistrict: (centerX, centerZ) => {
        gameRef.current?.focusDistrict(centerX, centerZ);
      },
      setCameraMode: (mode) => {
        gameRef.current?.setCameraMode(mode);
      },
      setTouchFlightInput: (input) => {
        gameRef.current?.setTouchFlightInput(input);
      },
      resetCamera: () => {
        gameRef.current?.resetCamera();
      },
      zoomIn: () => {
        gameRef.current?.zoomIn();
      },
      zoomOut: () => {
        gameRef.current?.zoomOut();
      },
      setTimeMode: (mode) => {
        gameRef.current?.setTimeMode(mode);
      },
      isSoundMuted: () => gameRef.current?.isSoundMuted() ?? false,
      setSoundMuted: (muted) => {
        gameRef.current?.setSoundMuted(muted);
      },
    }));

    return (
      <div
        ref={containerRef}
        className="h-full w-full touch-none select-none outline-none"
        aria-label="Gitropolis 3D Interactive World"
      />
    );
  }
);
