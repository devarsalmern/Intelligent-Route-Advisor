import { apiRequest } from "@/lib/queryClient";
import type { LocationSuggestion, RouteResult, Coordinate } from "@shared/schema";

export async function geocodeAddress(query: string): Promise<LocationSuggestion[]> {
  const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Geocoding failed" }));
    throw new Error(err.error || "Geocoding failed");
  }
  const data = await res.json();
  return (data.features || []).map((f: any) => ({
    label: f.properties.label,
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
    country: f.properties.country,
    region: f.properties.region,
  }));
}

export async function calculateRoute(
  start: Coordinate,
  end: Coordinate,
  highwaysOnly: boolean
): Promise<RouteResult> {
  const res = await fetch("/api/route", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ start, end, highwaysOnly }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Routing failed" }));
    throw new Error(err.error || "Could not calculate route");
  }

  const data = await res.json();
  const route = data.routes?.[0];
  if (!route) throw new Error("No route found");

  const steps = route.segments?.[0]?.steps || [];

  return {
    summary: {
      distance: route.summary.distance,
      duration: route.summary.duration,
    },
    steps: steps.map((s: any) => ({
      instruction: s.instruction,
      distance: s.distance,
      duration: s.duration,
      type: s.type,
      name: s.name,
    })),
    geometry: route.geometry,
    bbox: data.bbox,
  };
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
}

export function getStepIcon(type: number): string {
  const icons: Record<number, string> = {
    0: "→",
    1: "↖",
    2: "↗",
    3: "↙",
    4: "↘",
    5: "⬆",
    6: "⬆",
    7: "↰",
    8: "↱",
    9: "↰",
    10: "↱",
    11: "⟳",
    12: "⟲",
    13: "⬆",
  };
  return icons[type] ?? "→";
}
