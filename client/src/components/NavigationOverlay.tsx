import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  X,
  Navigation,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  ChevronRight,
  Flag,
} from "lucide-react";
import type { RouteResult, RouteStep, Coordinate } from "@shared/schema";
import { formatDistance, formatDuration } from "@/lib/routing";

interface NavigationOverlayProps {
  route: RouteResult;
  userLocation: Coordinate | null;
  onStop: () => void;
}

// Map ORS step type numbers → direction icon + label
function getStepIcon(type: number) {
  switch (type) {
    case 1: return { icon: <ArrowLeft className="h-8 w-8" />, label: "Turn left" };
    case 2: return { icon: <ArrowRight className="h-8 w-8" />, label: "Turn right" };
    case 3: return { icon: <ArrowLeft className="h-8 w-8 opacity-70" style={{ transform: "rotate(30deg)" }} />, label: "Slight left" };
    case 4: return { icon: <ArrowRight className="h-8 w-8 opacity-70" style={{ transform: "rotate(-30deg)" }} />, label: "Slight right" };
    case 5: return { icon: <ArrowLeft className="h-8 w-8" style={{ transform: "rotate(-60deg)" }} />, label: "Sharp left" };
    case 6: return { icon: <ArrowRight className="h-8 w-8" style={{ transform: "rotate(60deg)" }} />, label: "Sharp right" };
    case 7: return { icon: <RotateCcw className="h-8 w-8" />, label: "U-turn" };
    case 11: return { icon: <Navigation className="h-8 w-8" />, label: "Depart" };
    case 13: return { icon: <Flag className="h-8 w-8" />, label: "Arrive" };
    default: return { icon: <ArrowUp className="h-8 w-8" />, label: "Continue" };
  }
}

export default function NavigationOverlay({ route, userLocation, onStop }: NavigationOverlayProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [arrived, setArrived] = useState(false);
  const startRef = useRef(Date.now());

  const steps = route.steps.filter(s => s.instruction && s.instruction.trim() !== "");
  const totalSteps = steps.length;
  const currentStep: RouteStep | undefined = steps[stepIdx];
  const nextStep: RouteStep | undefined = steps[stepIdx + 1];

  // Elapsed timer
  useEffect(() => {
    const t = setInterval(() => {
      const secs = Math.floor((Date.now() - startRef.current) / 1000);
      setElapsed(secs);
      if (secs >= route.summary.duration) setArrived(true);
    }, 1000);
    return () => clearInterval(t);
  }, [route.summary.duration]);

  const progress = Math.min(1, elapsed / Math.max(1, route.summary.duration));
  const remainingTime = Math.max(0, route.summary.duration - elapsed);
  const remainingDist = route.summary.distance * (1 - progress);

  const goNext = () => {
    if (stepIdx < totalSteps - 1) setStepIdx(i => i + 1);
    else setArrived(true);
  };
  const goPrev = () => { if (stepIdx > 0) setStepIdx(i => i - 1); };

  // Arrived screen
  if (arrived) {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-green-600/90 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-4 text-white px-8 text-center">
          <CheckCircle2 className="h-20 w-20" />
          <h2 className="text-3xl font-bold">You have arrived!</h2>
          <p className="text-lg opacity-80">Trip completed in {formatDuration(elapsed)}</p>
          <Button
            size="lg"
            onClick={onStop}
            className="mt-4 bg-white text-green-700 hover:bg-white/90 font-bold px-10"
            data-testid="button-arrived-done"
          >
            Done
          </Button>
        </div>
      </div>
    );
  }

  const { icon: dirIcon } = getStepIcon(currentStep?.type ?? 0);

  return (
    <>
      {/* ─── TOP INSTRUCTION CARD ─── */}
      <div className="fixed top-0 inset-x-0 z-[9999] px-3 pt-3 flex flex-col gap-2 pointer-events-none">

        {/* Main card */}
        <div className="pointer-events-auto rounded-2xl overflow-hidden shadow-2xl bg-primary text-primary-foreground">

          {/* Direction row */}
          <div className="flex items-center gap-0">
            {/* Icon block */}
            <div className="w-20 h-20 flex items-center justify-center bg-black/20 shrink-0">
              {dirIcon}
            </div>
            {/* Text block */}
            <div className="flex-1 px-4 py-3 min-w-0">
              <p className="text-xl font-extrabold leading-tight">
                {currentStep?.instruction || "Follow the route"}
              </p>
              {currentStep?.name && currentStep.name !== "-" && currentStep.name !== "" && (
                <p className="text-sm opacity-75 mt-1">
                  onto {currentStep.name}
                </p>
              )}
            </div>
            {/* Distance + close */}
            <div className="flex flex-col items-center justify-between px-3 py-3 shrink-0 gap-3">
              <button
                onClick={onStop}
                className="rounded-full bg-white/20 p-1.5"
                data-testid="button-stop-navigation"
                title="Stop navigation"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <span className="text-sm font-bold opacity-80">
                {formatDistance(currentStep?.distance ?? 0)}
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-1.5 bg-black/20">
            <div
              className="h-full bg-white/70 transition-all duration-1000"
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          {/* Step counter bar */}
          <div className="flex items-center justify-between px-4 py-1.5 bg-black/15 text-xs opacity-80">
            <span>Step {stepIdx + 1} of {totalSteps}</span>
            <span>{formatDuration(currentStep?.duration ?? 0)} for this step</span>
          </div>
        </div>

        {/* Next step preview */}
        {nextStep && (
          <div className="pointer-events-auto bg-card/95 border border-border rounded-xl shadow-lg px-4 py-2.5 flex items-center gap-3 backdrop-blur-sm">
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-xs text-muted-foreground mr-2">Then</span>
              <span className="text-xs font-semibold text-foreground">{nextStep.instruction}</span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{formatDistance(nextStep.distance)}</span>
          </div>
        )}
      </div>

      {/* ─── BOTTOM ETA BAR ─── */}
      <div className="fixed bottom-0 inset-x-0 z-[9999] px-3 pb-3 pointer-events-none">
        <div className="pointer-events-auto bg-card/95 border border-border rounded-2xl shadow-2xl px-5 py-3.5 backdrop-blur-sm flex items-center gap-4">

          {/* ETA */}
          <div className="flex flex-col items-center flex-1">
            <span className="text-2xl font-extrabold text-foreground leading-none">
              {formatDuration(remainingTime)}
            </span>
            <span className="text-xs text-muted-foreground mt-0.5">remaining</span>
          </div>

          <div className="w-px h-10 bg-border" />

          {/* Distance left */}
          <div className="flex flex-col items-center flex-1">
            <span className="text-2xl font-extrabold text-foreground leading-none">
              {formatDistance(remainingDist)}
            </span>
            <span className="text-xs text-muted-foreground mt-0.5">left</span>
          </div>

          <div className="w-px h-10 bg-border" />

          {/* Prev / Next step controls */}
          <div className="flex items-center gap-2 flex-1 justify-end">
            <Button
              size="sm" variant="outline"
              onClick={goPrev}
              disabled={stepIdx === 0}
              data-testid="button-prev-step"
              className="h-9 px-3"
            >
              ← Prev
            </Button>
            <Button
              size="sm"
              onClick={goNext}
              data-testid="button-next-step"
              className="h-9 px-3"
            >
              Next →
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
