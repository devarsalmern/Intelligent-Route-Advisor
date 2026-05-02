import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Navigation,
  Crosshair,
  RotateCcw,
  Moon,
  Sun,
  Route,
  Clock,
  Ruler,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Zap,
  TrendingUp,
} from "lucide-react";
import type { Coordinate, LocationSuggestion, RouteResult } from "@shared/schema";
import { formatDistance, formatDuration } from "@/lib/routing";
import LocationInput from "./LocationInput";
import RouteInstructions from "./RouteInstructions";

interface RoutePanelProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onCalculateRoute: (start: Coordinate, end: Coordinate, highwaysOnly: boolean) => void;
  onGetLocation: () => void;
  onClearRoute: () => void;
  routeResult: RouteResult | null;
  isLoading: boolean;
  error: string | null;
  gettingLocation: boolean;
  startLabel: string;
  endLabel: string;
  onStartLabelChange: (v: string) => void;
  onEndLabelChange: (v: string) => void;
  startCoord: Coordinate | null;
  endCoord: Coordinate | null;
  onStartSelect: (loc: LocationSuggestion) => void;
  onEndSelect: (loc: LocationSuggestion) => void;
  onStartClear: () => void;
  onEndClear: () => void;
}

function RouteScore({ distance, duration }: { distance: number; duration: number }) {
  // Calculate a speed-based efficiency score
  const avgSpeedKmh = (distance / (duration / 3600));
  const score = Math.min(100, Math.round((avgSpeedKmh / 110) * 100));
  const label = score >= 75 ? "Excellent" : score >= 50 ? "Good" : "Moderate";
  const color = score >= 75 ? "text-green-500" : score >= 50 ? "text-amber-500" : "text-orange-500";
  const barColor = score >= 75 ? "bg-green-500" : score >= 50 ? "bg-amber-500" : "bg-orange-500";

  return (
    <div className="flex flex-col gap-1.5 p-3 rounded-md bg-background border border-card-border">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <TrendingUp className="h-3 w-3" />
          <span className="text-xs">Route Quality</span>
        </div>
        <span className={`text-xs font-bold ${color}`}>{label}</span>
      </div>
      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <div className="flex justify-between">
        <span className="text-xs text-muted-foreground">
          ~{Math.round(avgSpeedKmh)} km/h avg
        </span>
        <span className={`text-xs font-semibold ${color}`}>{score}/100</span>
      </div>
    </div>
  );
}

export default function RoutePanel({
  isDark,
  onToggleTheme,
  onCalculateRoute,
  onGetLocation,
  onClearRoute,
  routeResult,
  isLoading,
  error,
  gettingLocation,
  startLabel,
  endLabel,
  onStartLabelChange,
  onEndLabelChange,
  startCoord,
  endCoord,
  onStartSelect,
  onEndSelect,
  onStartClear,
  onEndClear,
}: RoutePanelProps) {
  const [highwaysOnly, setHighwaysOnly] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);

  const canCalculate = !!(startCoord && endCoord && !isLoading);

  return (
    <div
      data-testid="route-panel"
      className="flex flex-col h-full overflow-hidden bg-sidebar"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center shadow-sm">
              <Navigation className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-sidebar-foreground leading-tight tracking-tight">
                SmartRoute Navigator
              </h1>
              <p className="text-xs text-muted-foreground">AI-enhanced routing</p>
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={onToggleTheme}
            data-testid="button-toggle-theme"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-4 flex flex-col gap-3">

          {/* Location inputs with visual connector */}
          <div className="flex flex-col gap-0">
            <LocationInput
              data-testid="input-start"
              placeholder="Starting point"
              value={startLabel}
              onChange={onStartLabelChange}
              onSelect={onStartSelect}
              onClear={onStartClear}
              icon={<div className="w-2.5 h-2.5 rounded-full bg-green-500 ring-2 ring-green-500/30" />}
            />
            {/* Connector dots */}
            <div className="ml-[15px] flex flex-col gap-0.5 py-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-px h-1.5 bg-border rounded-full mx-auto" />
              ))}
            </div>
            <LocationInput
              data-testid="input-destination"
              placeholder="Where to?"
              value={endLabel}
              onChange={onEndLabelChange}
              onSelect={onEndSelect}
              onClear={onEndClear}
              icon={<div className="w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-red-500/30" />}
            />
          </div>

          {/* Use My Location */}
          <Button
            variant="outline"
            size="sm"
            onClick={onGetLocation}
            disabled={gettingLocation}
            data-testid="button-use-location"
            className="w-full justify-start gap-2"
          >
            <Crosshair className="h-3.5 w-3.5 text-primary" />
            {gettingLocation ? "Detecting location..." : "Use My Location"}
          </Button>

          {/* Highways Only Toggle */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-md bg-accent/40 border border-border">
            <div className="flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <div>
                <Label
                  htmlFor="highways-toggle"
                  className="text-xs font-semibold text-foreground cursor-pointer leading-tight"
                >
                  Highways Only Mode
                </Label>
                <p className="text-xs text-muted-foreground">Prefer motorways &amp; primary roads</p>
              </div>
            </div>
            <Switch
              id="highways-toggle"
              data-testid="toggle-highways-only"
              checked={highwaysOnly}
              onCheckedChange={setHighwaysOnly}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              className="flex-1"
              onClick={() => startCoord && endCoord && onCalculateRoute(startCoord, endCoord, highwaysOnly)}
              disabled={!canCalculate}
              data-testid="button-calculate-route"
            >
              <Route className="h-3.5 w-3.5 mr-2" />
              {isLoading ? "Calculating..." : "Get Route"}
            </Button>
            {(routeResult || error) && (
              <Button
                variant="outline"
                size="icon"
                onClick={onClearRoute}
                data-testid="button-clear-route"
                title="Clear route"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {/* Error State */}
          {error && (
            <Alert variant="destructive" data-testid="route-error">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-xs leading-relaxed">{error}</AlertDescription>
            </Alert>
          )}

          {/* Route Result */}
          {routeResult && (
            <>
              <Separator />

              {/* Badges */}
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="default" className="text-xs gap-1">
                  <Zap className="h-2.5 w-2.5" /> Fastest Route
                </Badge>
                {highwaysOnly && (
                  <Badge variant="secondary" className="text-xs gap-1">
                    Highways Only
                  </Badge>
                )}
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1 p-3 rounded-md bg-background border border-card-border">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Ruler className="h-3 w-3" />
                    <span className="text-xs">Distance</span>
                  </div>
                  <p data-testid="text-distance" className="text-lg font-bold text-foreground leading-tight">
                    {formatDistance(routeResult.summary.distance)}
                  </p>
                </div>
                <div className="flex flex-col gap-1 p-3 rounded-md bg-background border border-card-border">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span className="text-xs">Est. Time</span>
                  </div>
                  <p data-testid="text-duration" className="text-lg font-bold text-foreground leading-tight">
                    {formatDuration(routeResult.summary.duration)}
                  </p>
                </div>
              </div>

              {/* AI Route Quality Score */}
              <RouteScore
                distance={routeResult.summary.distance}
                duration={routeResult.summary.duration}
              />

              {/* Turn-by-turn */}
              {routeResult.steps && routeResult.steps.length > 0 && (
                <>
                  <Separator />
                  <button
                    data-testid="button-toggle-instructions"
                    onClick={() => setShowInstructions((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-foreground uppercase tracking-wide px-1 py-1.5 hover-elevate rounded-md"
                    type="button"
                  >
                    <div className="flex items-center gap-2">
                      <Navigation className="h-3.5 w-3.5 text-primary" />
                      Turn-by-Turn Directions
                    </div>
                    {showInstructions
                      ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                      : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                    }
                  </button>
                  {showInstructions && (
                    <RouteInstructions steps={routeResult.steps} />
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-sidebar-border">
        <p className="text-xs text-muted-foreground text-center">
          Powered by OpenRouteService &amp; OpenStreetMap
        </p>
      </div>
    </div>
  );
}
