import type { Express } from "express";
import { createServer, type Server } from "http";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Geocode endpoint - proxy to ORS
  app.get("/api/geocode", async (req, res) => {
    const { q } = req.query;
    if (!q) return res.status(400).json({ error: "Query required" });

    const apiKey = process.env.ORS_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "API key not configured" });

    try {
      const url = `https://api.openrouteservice.org/geocode/search?api_key=${apiKey}&text=${encodeURIComponent(q as string)}&size=5`;
      const response = await fetch(url);
      if (!response.ok) {
        const text = await response.text();
        return res.status(response.status).json({ error: `Geocoding failed: ${text}` });
      }
      const data = await response.json();
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // Route endpoint - proxy to ORS
  app.post("/api/route", async (req, res) => {
    const { start, end, highwaysOnly } = req.body;
    if (!start || !end) return res.status(400).json({ error: "Start and end coordinates required" });

    const apiKey = process.env.ORS_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "API key not configured" });

    try {
      // Build avoid_features based on mode
      const avoidFeatures = highwaysOnly
        ? ["ferries", "tollways"]
        : ["ferries"];

      const body: any = {
        coordinates: [
          [start.lng, start.lat],
          [end.lng, end.lat],
        ],
        preference: "fastest",
        units: "km",
        language: "en",
        instructions: true,
        instructions_format: "text",
        geometry_simplify: false,
        radiuses: [2000, 2000],
        options: {
          avoid_features: avoidFeatures,
        },
      };

      // In highways-only mode we additionally avoid residential roads
      if (highwaysOnly) {
        body.options.profile_params = {
          weightings: {
            green: 0,
          },
        };
      }

      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car/geojson`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: apiKey,
          },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        const text = await response.text();
        let parsed: any;
        try { parsed = JSON.parse(text); } catch { parsed = { error: text }; }
        const msg =
          parsed?.error?.message ||
          parsed?.message ||
          parsed?.error ||
          "Route calculation failed";
        return res.status(response.status).json({ error: msg });
      }

      const data = await response.json();
      // Normalize GeoJSON response to a consistent shape
      const feature = data.features?.[0];
      if (!feature) return res.status(500).json({ error: "No route found" });
      const props = feature.properties;
      const steps = props.segments?.[0]?.steps || [];
      return res.json({
        summary: props.summary,
        geometry: feature.geometry,
        steps,
        bbox: data.bbox,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // AI Road scoring endpoint
  app.post("/api/score-route", async (req, res) => {
    const { segments } = req.body;
    if (!segments) return res.status(400).json({ error: "Segments required" });

    const roadTypeScores: Record<string, number> = {
      motorway: 100,
      trunk: 90,
      primary: 80,
      secondary: 70,
      tertiary: 55,
      unclassified: 40,
      residential: 20,
      living_street: 15,
      service: 15,
      track: 10,
      path: 5,
    };

    const scored = (segments as any[]).map((seg: any) => {
      let score = roadTypeScores[seg.road_type] ?? 50;
      if (seg.max_speed) score += Math.min(20, (seg.max_speed / 130) * 20);
      if (seg.lanes && seg.lanes >= 3) score += 10;
      if (seg.lanes && seg.lanes < 2) score -= 15;
      if (seg.surface === "unpaved" || seg.surface === "gravel") score -= 20;
      return { ...seg, score: Math.max(0, Math.min(100, Math.round(score))) };
    });

    return res.json({ scored });
  });

  return httpServer;
}
