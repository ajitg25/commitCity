"use client";

import { Loader2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { getRouteLoadingLabel, triggerHaptic } from "@/lib/ux/haptics";

interface NavigationFeedbackContextValue {
  isNavigating: boolean;
  targetLabel: string;
  startNavigation: (hrefOrLabel?: string) => void;
}

const NavigationFeedbackContext =
  createContext<NavigationFeedbackContextValue>({
    isNavigating: false,
    targetLabel: "Loading Gitropolis...",
    startNavigation: () => {},
  });

export function useNavigationFeedback(): NavigationFeedbackContextValue {
  return useContext(NavigationFeedbackContext);
}

interface TapBurst {
  id: number;
  x: number;
  y: number;
}

function RouteChangeObserver({
  onRouteChange,
}: {
  onRouteChange: (routeKey: string) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    onRouteChange(routeKey);
  }, [routeKey, onRouteChange]);

  return null;
}

const INTERACTIVE_SELECTOR =
  'button:not(:disabled), a[href], summary, [role="button"]';

/**
 * Provides app-wide mobile haptic/visual tap feedback on interactive elements
 * and an immediate top progress bar + status pill during route transitions.
 */
export function NavigationFeedbackProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isNavigating, setIsNavigating] = useState(false);
  const [targetLabel, setTargetLabel] = useState("Loading Gitropolis...");
  const [tapBursts, setTapBursts] = useState<TapBurst[]>([]);

  const burstIdRef = useRef(0);
  const lastRouteKeyRef = useRef<string | null>(null);
  const navSafetyTimerRef = useRef<number | null>(null);
  const tappedTimersRef = useRef(new WeakMap<HTMLElement, number>());

  const clearSafetyTimer = useCallback(() => {
    if (navSafetyTimerRef.current !== null) {
      window.clearTimeout(navSafetyTimerRef.current);
      navSafetyTimerRef.current = null;
    }
  }, []);

  const stopNavigation = useCallback(() => {
    clearSafetyTimer();
    setIsNavigating(false);
  }, [clearSafetyTimer]);

  const startNavigation = useCallback(
    (hrefOrLabel?: string) => {
      const label = hrefOrLabel
        ? hrefOrLabel.startsWith("/") || hrefOrLabel.startsWith("http")
          ? getRouteLoadingLabel(hrefOrLabel)
          : hrefOrLabel
        : "Loading Gitropolis...";

      setTargetLabel(label);
      setIsNavigating(true);

      clearSafetyTimer();
      navSafetyTimerRef.current = window.setTimeout(() => {
        setIsNavigating(false);
        navSafetyTimerRef.current = null;
      }, 15000);
    },
    [clearSafetyTimer]
  );

  const handleRouteChange = useCallback(
    (routeKey: string) => {
      if (lastRouteKeyRef.current === null) {
        lastRouteKeyRef.current = routeKey;
        return;
      }
      if (lastRouteKeyRef.current !== routeKey) {
        lastRouteKeyRef.current = routeKey;
        stopNavigation();
      }
    },
    [stopNavigation]
  );

  const pulseElement = useCallback((el: HTMLElement, x?: number, y?: number) => {
    const existingTimer = tappedTimersRef.current.get(el);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }

    el.setAttribute("data-tapped", "true");
    const timer = window.setTimeout(() => {
      el.removeAttribute("data-tapped");
      tappedTimersRef.current.delete(el);
    }, 170);
    tappedTimersRef.current.set(el, timer);

    if (el.getAttribute("data-haptic") !== "none") {
      triggerHaptic("light");
    }

    if (
      typeof x === "number" &&
      typeof y === "number" &&
      (x !== 0 || y !== 0) &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const id = ++burstIdRef.current;
      setTapBursts((prev) => [...prev.slice(-3), { id, x, y }]);
      window.setTimeout(() => {
        setTapBursts((prev) => prev.filter((b) => b.id !== id));
      }, 360);
    }
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      const target = event.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!interactive) return;

      pulseElement(interactive, event.clientX, event.clientY);
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>(INTERACTIVE_SELECTOR);

      // Keyboard activation (Enter / Space) has event.detail === 0
      if (interactive && event.detail === 0) {
        const rect = interactive.getBoundingClientRect();
        pulseElement(
          interactive,
          rect.left + rect.width / 2,
          rect.top + rect.height / 2
        );
      }

      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      let parsed: URL;
      try {
        parsed = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (parsed.origin !== window.location.origin) return;
      if (
        parsed.pathname === window.location.pathname &&
        parsed.search === window.location.search
      ) {
        return;
      }

      startNavigation(parsed.pathname);
    };

    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("click", handleClick);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("click", handleClick);
      clearSafetyTimer();
    };
  }, [clearSafetyTimer, pulseElement, startNavigation]);

  return (
    <NavigationFeedbackContext.Provider
      value={{ isNavigating, targetLabel, startNavigation }}
    >
      <Suspense fallback={null}>
        <RouteChangeObserver onRouteChange={handleRouteChange} />
      </Suspense>

      {children}

      {/* Visual tap ripple bursts for unmistakable mobile & desktop touch confirmation */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
      >
        {tapBursts.map((burst) => (
          <span
            key={burst.id}
            className="animate-cc-tap-ring absolute h-9 w-9 rounded-full border-2 border-sky-300/75 bg-sky-400/20 shadow-[0_0_12px_rgba(56,189,248,0.45)]"
            style={{ left: burst.x, top: burst.y }}
          />
        ))}
      </div>

      {/* Instant route transition progress bar & floating status pill */}
      {isNavigating && (
        <div aria-live="polite" className="pointer-events-none">
          <div className="fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-sky-500/20">
            <div className="animate-cc-nav-indeterminate h-full w-1/2 rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 shadow-[0_0_14px_rgba(56,189,248,0.9)]" />
          </div>

          <div className="fixed bottom-5 left-1/2 z-[95] flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-sky-400/35 bg-[#091224]/92 px-4 py-2 text-xs font-semibold text-slate-100 shadow-2xl shadow-black/60 backdrop-blur-xl">
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-sky-400" />
            <span className="whitespace-nowrap">{targetLabel}</span>
          </div>
        </div>
      )}
    </NavigationFeedbackContext.Provider>
  );
}
