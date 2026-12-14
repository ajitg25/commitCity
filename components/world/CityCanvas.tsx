"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { Game } from "@/game/core/Game";
import type { TowerData } from "@/types/developer";
import type { LocalAvatarConfig, ResidentAvatar } from "@/types/resident";
import type {
  CameraMode,
  CameraTelemetry,
  CityWorldData,
  HoveredPerkInfo,
  HoveredResidentInfo,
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
  setResidents: (list: ResidentAvatar[], viewerUsername: string | null) => void;
  setViewerAvatar: (config: LocalAvatarConfig | null) => void;
  walkAsAvatar: () => void;
  setTouchWalkInput: (input: { forward?: number; turn?: number }) => void;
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
  onResidentSelect?: (resident: ResidentAvatar | null) => void;
  onResidentHover?: (info: HoveredResidentInfo | null) => void;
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
      onResidentSelect,
      onResidentHover,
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
      onResidentSelect,
      onResidentHover,
      onPerkHover,
      onCameraModeChange,
      onTelemetry,
      onReady,
    });

    useEffect(() => {
      callbacksRef.current = {
        onTowerSelect,
        onTowerHover,
        onResidentSelect,
        onResidentHover,
      onPerkHover,
        onCameraModeChange,
        onTelemetry,
        onReady,
      };
    }, [onTowerSelect, onTowerHover, onResidentSelect, onResidentHover, onPerkHover, onCameraModeChange, onTelemetry, onReady]);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const game = new Game(container, worldData, {
        onTowerSelect: (tower) => callbacksRef.current.onTowerSelect?.(tower),
        onTowerHover: (info) => callbacksRef.current.onTowerHover?.(info),
        onResidentSelect: (resident) =>
          callbacksRef.current.onResidentSelect?.(resident),
        onResidentHover: (info) => callbacksRef.current.onResidentHover?.(info),
        onPerkHover: (info) => callbacksRef.current.onPerkHover?.(info),
        onCameraModeChange: (mode) =>
          callbacksRef.current.onCameraModeChange?.(mode),
        onTelemetry: (telemetry) =>
          callbacksRef.current.onTelemetry?.(telemetry),
      });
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
      setResidents: (list, viewerUsername) => {
        gameRef.current?.setResidents(list, viewerUsername);
      },
      setViewerAvatar: (config) => {
        gameRef.current?.setViewerAvatar(config);
      },
      walkAsAvatar: () => {
        gameRef.current?.walkAsAvatar();
      },
      setTouchWalkInput: (input) => {
        gameRef.current?.setTouchWalkInput(input);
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
