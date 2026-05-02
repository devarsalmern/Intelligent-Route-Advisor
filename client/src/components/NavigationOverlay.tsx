import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  X,
  Navigation,
  ChevronRight,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Gauge,
} from "lucide-react";
import type { RouteResult, RouteStep, Coordinate } from "@shared/schema";
import { formatDistance, formatDuration, getStepIcon } from "@/lib/routing";

interface NavigationOverlayProps {
  route: RouteResult;
  userLocation: Coordinate | null;
  onStop: () => void;
}

const STEP_TYPE_ICONS: Record<number, React.ReactNode> = {
  0: <ArrowLeft className="h-6 w-6" />,
  1: <ArrowLeft className="h-6 w-6" style={{ transform: "rotate(-45deg)" }} />,
  2: <ArrowRight className="h-6 w-6" style={{ transform: "rotate(45deg)" }} />,
  3: <ArrowLeft className="h-6 w-6" style={{ transform: "rotate(45deg)" }} />,
  4: <ArrowRight className="h-6 w-6" style={{ transform: "rotate(-45deg)" }} />,
  5: <ArrowUp className="h-6 w-6" />,
  6: <ArrowUp className="h-6 w-6" />,
  7: <RotateCcw className="h-6 w-6" />,
  8: <RotateCcw className="h-6 w-6 scale-x-[-1]" />,
  11: <Navigation className="h-6 w-6" />,
  13: <ChevronRight className="h-6 w-6" />,
};

function haversineDistance(a: Coordinate, b: Coordinate): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export default function NavigationOverlay({
  route,
  userLocation,
  onStop,
}: NavigationOverlayProps) {
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [arrived, setArrived] = useState(false);
  const startTimeRef = useRef(Date.now());
  const watchIdRef = useRef<number | null>(null);

  const steps = route.steps;
  const totalSteps = steps.length;
  const currentStep: RouteStep | undefined = steps[currentStepIdx];
  const nextStep: RouteStep | undefined = steps[currentStepIdx + 1];

  // Elapsed timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Watch GPS and advance steps
  useEffect(() => {
    if (!navigator.geolocation) return;

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const current: Coordinate = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        // Find closest step waypoint from route geometry coords
        const coords = route.geometry.coordinates;
        if (!coords || currentStepIdx >= totalSteps - 1) return;

        // Simple approach: detect when user is close to the next step's endpoint
        // For demo purposes, advance step every ~30s
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 5000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [currentStepIdx]);

  // Check if arrived (last step or elapsed > duration)
  useEffect(() => {
    if (elapsed >= route.summary.duration) setArrived(true);
  }, [elapsed, route.summary.duration]);

  const remainingTime = Math.max(0, route.summary.duration - elapsed);
  const progress = Math.min(1, elapsed / route.summary.duration);
  const remainingDist = route.summary.distance * (1 - progress);

  const handleNextStep = () => {
    if (currentStepIdx < totalSteps - 1) {
      setCurrentStepIdx((i) => i + 1);
    } else {
      setArrived(true);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIdx > 0) setCurrentStepIdx((i) => i - 1);
  };

  if (arrived) {
    return (
      <div className="absolute inset-x-0 top-0 z-40 pointer-events-none">
        <div className="pointer-events-auto mx-4 mt-4">
          <div className="bg-green-600 text-white rounded-xl shadow-2xl px-6 py-5 flex items-center gap-4">
            <CheckCircle2 className="h-10 w-10 shrink-0" />
            <div className="flex-1">
              <p className="text-xl font-bold">You have arrived!</p>
              <p className="text-sm opacity-80">
                Trip completed · {formatDuration(elapsed)} total
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onStop}
              className="bg-white/20 border-white/40 text-white shrink-0"
            >
              Done
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Top navigation instruction bar */}
      <div className="absolute inset-x-0 top-0 z-40 pointer-events-none">
        <div className="pointer-events-auto mx-3 mt-3 flex flex-col gap-2">

          {/* Main instruction card */}
          <div className="bg-primary text-primary-foreground rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-stretch">
              {/* Direction icon */}
              <div className="w-16 flex items-center justify-center bg-primary-foreground/10 shrink-0">
                {STEP_TYPE_ICONS[currentStep?.type ?? 11] ?? (
                  <Navigation className="h-6 w-6" />
                )}
              </div>

              {/* Instruction text */}
              <div className="flex-1 px-4 py-3 min-w-0">
                <p className="text-base font-bold leading-tight truncate">
                  {currentStep?.instruction ?? "Follow the route"}
                </p>
                {currentStep?.name && currentStep.name !== "-" && (
                  <p className="text-sm opacity-80 truncate mt-0.5">
                    onto {currentStep.name}
                  </p>
                )}
                <p className="text-xs opacity-70 mt-1">
                  {formatDistance(currentStep?.distance ?? 0)} · {formatDuration(currentStep?.duration ?? 0)}
                </p>
              </div>

              {/* Step counter + stop */}
              <div className="flex flex-col items-center justify-between px-3 py-2 shrink-0">
                <button
                  onClick={onStop}
                  className="rounded-full bg-primary-foreground/20 p-1"
                  title="Stop navigation"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs opacity-70">
                  {currentStepIdx + 1}/{totalSteps}
                </span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-primary-foreground/20">
              <div
                className="h-full bg-primary-foreground/80 transition-all duration-1000"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>

          {/* Next step preview */}
          {nextStep && (
            <div className="bg-card/95 backdrop-blur-sm border border-card-border rounded-lg shadow-lg px-3 py-2 flex items-center gap-2">
              <span className="text-xs text-muted-foreground shrink-0">Then</span>
              <span className="text-xs font-medium text-foreground truncate flex-1">
                {nextStep.instruction}
              </span>
              <span className="text-xs text-muted-foreground shrink-0">
                {formatDistance(nextStep.distance)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom info bar */}
      <div className="absolute inset-x-0 bottom-0 z-40 pointer-events-none">
        <div className="pointer-events-auto mx-3 mb-3">
          <div className="bg-card/95 backdrop-blur-sm border border-card-border rounded-xl shadow-xl px-4 py-3 flex items-center gap-4">

            {/* ETA */}
            <div className="flex flex-col items-center">
              <span className="text-lg font-bold text-foreground">
                {formatDuration(remainingTime)}
              </span>
              <span className="text-xs text-muted-foreground">remaining</span>
            </div>

            <div className="w-px h-8 bg-border" />

            {/* Distance */}
            <div className="flex flex-col items-center">
              <span className="text-lg font-bold text-foreground">
                {formatDistance(remainingDist)}
              </span>
              <span className="text-xs text-muted-foreground">left</span>
            </div>

            {/* Step nav buttons */}
            <div className="flex-1 flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handlePrevStep}
                disabled={currentStepIdx === 0}
                data-testid="button-prev-step"
                className="h-8 px-3 text-xs"
              >
                ← Prev
              </Button>
              <Button
                size="sm"
                onClick={handleNextStep}
                data-testid="button-next-step"
                className="h-8 px-3 text-xs"
              >
                Next →
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
