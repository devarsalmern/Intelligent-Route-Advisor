import { useState, useCallback, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/lib/theme";
import { calculateRoute } from "@/lib/routing";
import type { Coordinate, LocationSuggestion, RouteResult } from "@shared/schema";
import RoutePanel from "@/components/RoutePanel";
import MapView from "@/components/MapView";
import NavigationOverlay from "@/components/NavigationOverlay";
import { Loader2, ChevronLeft, ChevronRight, Navigation } from "lucide-react";

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const isDark = theme === "dark";

  const [userLocation, setUserLocation] = useState<Coordinate | null>(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [startLabel, setStartLabel] = useState("");
  const [endLabel, setEndLabel] = useState("");
  const [startCoord, setStartCoord] = useState<Coordinate | null>(null);
  const [endCoord, setEndCoord] = useState<Coordinate | null>(null);

  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  // Load Leaflet from CDN
  useEffect(() => {
    if ((window as any).L) { setLeafletLoaded(true); return; }
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(css);
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => setLeafletLoaded(true);
    document.head.appendChild(script);
  }, []);

  // Auto-detect GPS on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
        { timeout: 6000 }
      );
    }
  }, []);

  const handleGetLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast({ title: "Not supported", description: "Geolocation is not available.", variant: "destructive" });
      return;
    }
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coord = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coord);
        setStartCoord(coord);
        setStartLabel("My Location");
        setGettingLocation(false);
        toast({ title: "Location found", description: "Set as your starting point." });
      },
      () => {
        setGettingLocation(false);
        toast({ title: "Location error", description: "Could not access your location.", variant: "destructive" });
      },
      { timeout: 10000 }
    );
  }, [toast]);

  const handleCalculateRoute = useCallback(async (start: Coordinate, end: Coordinate, highwaysOnly: boolean) => {
    setIsLoading(true);
    setError(null);
    setRouteResult(null);
    setIsNavigating(false);
    try {
      const result = await calculateRoute(start, end, highwaysOnly);
      setRouteResult(result);
    } catch (err: any) {
      const msg = err.message || "Route calculation failed";
      setError(msg);
      toast({ title: "Routing failed", description: msg, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const handleClearRoute = useCallback(() => {
    setRouteResult(null);
    setError(null);
    setStartLabel("");
    setEndLabel("");
    setStartCoord(null);
    setEndCoord(null);
    setIsNavigating(false);
  }, []);

  const handleStartNavigation = useCallback(() => {
    if (!routeResult) return;
    setIsNavigating(true);
    // On mobile: collapse sidebar so the map takes full screen
    setSidebarOpen(false);
    toast({ title: "Navigation started", description: "Follow the blue route line." });
  }, [routeResult, toast]);

  const handleStopNavigation = useCallback(() => {
    setIsNavigating(false);
    setSidebarOpen(true);
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background" data-testid="page-home">
      {/* Sidebar Panel */}
      <div
        className={`flex-shrink-0 border-r border-sidebar-border h-full z-20 shadow-lg transition-all duration-300 ease-in-out ${sidebarOpen && !isNavigating ? "w-80" : "w-0"} overflow-hidden`}
        data-testid="sidebar-panel"
      >
        <div className="w-80 h-full">
          <RoutePanel
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onCalculateRoute={handleCalculateRoute}
            onGetLocation={handleGetLocation}
            onClearRoute={handleClearRoute}
            onStartNavigation={handleStartNavigation}
            routeResult={routeResult}
            isLoading={isLoading}
            error={error}
            gettingLocation={gettingLocation}
            startLabel={startLabel}
            endLabel={endLabel}
            onStartLabelChange={setStartLabel}
            onEndLabelChange={setEndLabel}
            startCoord={startCoord}
            endCoord={endCoord}
            onStartSelect={(loc) => { setStartCoord({ lat: loc.lat, lng: loc.lng }); setStartLabel(loc.label); setRouteResult(null); setError(null); }}
            onEndSelect={(loc) => { setEndCoord({ lat: loc.lat, lng: loc.lng }); setEndLabel(loc.label); setRouteResult(null); setError(null); }}
            onStartClear={() => { setStartCoord(null); setRouteResult(null); setError(null); }}
            onEndClear={() => { setEndCoord(null); setRouteResult(null); setError(null); }}
            isNavigating={isNavigating}
          />
        </div>
      </div>

      {/* Map Area */}
      <div className="flex-1 relative overflow-hidden" data-testid="map-area">
        {/* Sidebar toggle (hidden during navigation) */}
        {!isNavigating && (
          <button
            data-testid="button-toggle-sidebar"
            onClick={() => setSidebarOpen((v) => !v)}
            className="absolute top-4 left-3 z-30 bg-card border border-card-border rounded-md shadow-md p-2 hover-elevate"
            title={sidebarOpen ? "Hide panel" : "Show panel"}
          >
            {sidebarOpen
              ? <ChevronLeft className="h-4 w-4 text-foreground" />
              : <ChevronRight className="h-4 w-4 text-foreground" />}
          </button>
        )}

        {/* Compact brand when sidebar hidden */}
        {!sidebarOpen && !isNavigating && (
          <div className="absolute top-4 left-12 z-30">
            <div className="bg-card border border-card-border rounded-md shadow-md px-3 py-2 flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-primary flex items-center justify-center">
                <Navigation className="h-3 w-3 text-primary-foreground" />
              </div>
              <span className="text-sm font-bold text-foreground">SmartRoute</span>
            </div>
          </div>
        )}

        {!leafletLoaded ? (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Loading map...</p>
            </div>
          </div>
        ) : (
          <MapView
            userLocation={userLocation}
            startCoord={startCoord}
            endCoord={endCoord}
            routeResult={routeResult}
            isDark={isDark}
            isNavigating={isNavigating}
          />
        )}

        {/* Route calculating overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center z-20">
            <div className="bg-card border border-card-border rounded-md px-5 py-4 flex items-center gap-3 shadow-lg">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">Calculating route...</p>
                <p className="text-xs text-muted-foreground">Finding the fastest path</p>
              </div>
            </div>
          </div>
        )}

        {/* Waze-style Navigation Overlay */}
        {isNavigating && routeResult && (
          <NavigationOverlay
            route={routeResult}
            userLocation={userLocation}
            onStop={handleStopNavigation}
          />
        )}

        {/* Dark mode Leaflet style overrides */}
        <style>{`
          ${isDark ? `
            .leaflet-control-attribution { background: rgba(0,0,0,0.7) !important; color: #999 !important; }
            .leaflet-control-attribution a { color: #88b !important; }
            .leaflet-bar a { background-color: #1a1a1a !important; color: #eee !important; border-color: #333 !important; }
            .leaflet-bar a:hover { background-color: #2a2a2a !important; }
          ` : `
            .leaflet-bar a { background-color: white !important; color: #333 !important; }
          `}
        `}</style>
      </div>
    </div>
  );
}
