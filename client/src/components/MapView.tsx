import { useEffect, useRef, useCallback } from "react";
import type { Coordinate, RouteResult } from "@shared/schema";

declare global {
  interface Window {
    L: any;
  }
}

interface MapViewProps {
  userLocation: Coordinate | null;
  startCoord: Coordinate | null;
  endCoord: Coordinate | null;
  routeResult: RouteResult | null;
  isDark: boolean;
  isNavigating?: boolean;
  onMapClick?: (coord: Coordinate) => void;
}

export default function MapView({
  userLocation,
  startCoord,
  endCoord,
  routeResult,
  isDark,
  isNavigating,
  onMapClick,
}: MapViewProps) {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const tileLayerRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);
  const startMarkerRef = useRef<any>(null);
  const endMarkerRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const initializedRef = useRef(false);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || initializedRef.current) return;
    const L = window.L;
    if (!L) return;

    initializedRef.current = true;
    const defaultCenter: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [54.6872, 25.2797]; // Vilnius, Lithuania default

    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 13,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    const tileUrl = isDark
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

    const tileLayer = L.tileLayer(tileUrl, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 20,
    }).addTo(map);

    tileLayerRef.current = tileLayer;
    mapRef.current = map;

    map.on("click", (e: any) => {
      if (onMapClick) {
        onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    return () => {
      map.remove();
      initializedRef.current = false;
    };
  }, []);

  // Update tile layer when theme changes
  useEffect(() => {
    const L = window.L;
    if (!mapRef.current || !L) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const tileUrl = isDark
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

    const tileLayer = L.tileLayer(tileUrl, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 20,
    }).addTo(mapRef.current);

    tileLayerRef.current = tileLayer;
  }, [isDark]);

  // Update user location marker
  useEffect(() => {
    const L = window.L;
    if (!mapRef.current || !L || !userLocation) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

    const pulseIcon = L.divIcon({
      className: "",
      html: `<div style="
        width: 18px; height: 18px;
        background: #3b82f6;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 0 0 4px rgba(59,130,246,0.3);
        animation: pulse-ring 1.5s ease-out infinite;
      "></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
      icon: pulseIcon,
      zIndexOffset: 1000,
    })
      .addTo(mapRef.current)
      .bindPopup("Your location");
  }, [userLocation]);

  // Update start marker
  useEffect(() => {
    const L = window.L;
    if (!mapRef.current || !L) return;

    if (startMarkerRef.current) {
      startMarkerRef.current.remove();
      startMarkerRef.current = null;
    }

    if (!startCoord) return;

    const icon = L.divIcon({
      className: "",
      html: `<div style="
        width:28px; height:28px;
        background:#22c55e;
        border:3px solid white;
        border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        box-shadow:0 2px 8px rgba(0,0,0,0.3);
      "><div style="
        width:8px; height:8px;
        background:white;
        border-radius:50%;
        position:absolute;
        top:50%;left:50%;
        transform:translate(-50%,-50%) rotate(45deg);
      "></div></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    startMarkerRef.current = L.marker([startCoord.lat, startCoord.lng], { icon })
      .addTo(mapRef.current)
      .bindPopup("Start");
  }, [startCoord]);

  // Update end marker
  useEffect(() => {
    const L = window.L;
    if (!mapRef.current || !L) return;

    if (endMarkerRef.current) {
      endMarkerRef.current.remove();
      endMarkerRef.current = null;
    }

    if (!endCoord) return;

    const icon = L.divIcon({
      className: "",
      html: `<div style="
        width:28px; height:28px;
        background:#ef4444;
        border:3px solid white;
        border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        box-shadow:0 2px 8px rgba(0,0,0,0.3);
      "><div style="
        width:8px; height:8px;
        background:white;
        border-radius:50%;
        position:absolute;
        top:50%;left:50%;
        transform:translate(-50%,-50%) rotate(45deg);
      "></div></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    endMarkerRef.current = L.marker([endCoord.lat, endCoord.lng], { icon })
      .addTo(mapRef.current)
      .bindPopup("Destination");
  }, [endCoord]);

  // Draw route
  useEffect(() => {
    const L = window.L;
    if (!mapRef.current || !L) return;

    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    if (!routeResult?.geometry) return;

    const coords = routeResult.geometry.coordinates.map(
      ([lng, lat]: [number, number]) => [lat, lng] as [number, number]
    );

    // Draw shadow line
    L.polyline(coords, {
      color: "rgba(0,0,0,0.15)",
      weight: 10,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(mapRef.current);

    // Draw main route line
    const routeLine = L.polyline(coords, {
      color: "#3b82f6",
      weight: 6,
      lineCap: "round",
      lineJoin: "round",
      opacity: 0.95,
    }).addTo(mapRef.current);

    routeLayerRef.current = routeLine;

    // Fit map to route
    if (coords.length > 0) {
      mapRef.current.fitBounds(routeLine.getBounds(), {
        padding: [60, 60],
      });
    }
  }, [routeResult]);

  // Pan to user location
  useEffect(() => {
    if (!mapRef.current || !userLocation) return;
    if (!startCoord && !endCoord && !routeResult) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 14, {
        animate: true,
      });
    }
  }, [userLocation]);

  // Fix Leaflet gray tiles: watch the parent container with ResizeObserver
  // and fire invalidateSize immediately + at intervals to catch all reflow stages
  useEffect(() => {
    if (!mapContainerRef.current) return;
    const invalidate = () => {
      if (!mapRef.current) return;
      mapRef.current.invalidateSize({ animate: false });
    };
    const observer = new ResizeObserver(() => {
      invalidate();
      setTimeout(invalidate, 50);
      setTimeout(invalidate, 150);
      setTimeout(invalidate, 400);
    });
    observer.observe(mapContainerRef.current);
    // Also watch the parent element (the flex container)
    if (mapContainerRef.current.parentElement) {
      observer.observe(mapContainerRef.current.parentElement);
    }
    return () => observer.disconnect();
  }, []);

  // Invalidate aggressively when navigation state changes
  useEffect(() => {
    if (!mapRef.current) return;
    const invalidate = () => mapRef.current?.invalidateSize({ animate: false });
    invalidate();
    setTimeout(invalidate, 50);
    setTimeout(invalidate, 150);
    setTimeout(invalidate, 350);
    setTimeout(invalidate, 700);

    if (isNavigating && routeResult?.geometry?.coordinates?.length) {
      setTimeout(() => {
        if (!mapRef.current) return;
        mapRef.current.invalidateSize({ animate: false });
        const [lng, lat] = routeResult.geometry.coordinates[0];
        mapRef.current.setView([lat, lng], 16, { animate: true });
      }, 400);
    }
  }, [isNavigating]);

  return (
    <>
      <style>{`
        @keyframes pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(59,130,246,0.5); }
          70% { box-shadow: 0 0 0 12px rgba(59,130,246,0); }
          100% { box-shadow: 0 0 0 0 rgba(59,130,246,0); }
        }
        .leaflet-container {
          font-family: inherit;
        }
        .leaflet-control-attribution {
          font-size: 10px;
          opacity: 0.7;
        }
      `}</style>
      <div
        ref={mapContainerRef}
        data-testid="map-container"
        className="w-full h-full"
      />
    </>
  );
}
