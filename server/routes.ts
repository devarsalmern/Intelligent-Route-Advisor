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
      const avoidFeatures = highwaysOnly
        ? ["ferries", "tollways"]
        : ["ferries"];

      const body = {
        coordinates: [
          [start.lng, start.lat],
          [end.lng, end.lat],
        ],
        preference: "fastest",
        units: "km",
        language: "en",
        instructions: true,
        instructions_format: "text",
        options: {
          avoid_features: avoidFeatures,
          profile_params: {
            weightings: {
              green: 0,
              quiet: 0,
            },
          },
          vehicle_type: "hgv",
        },
      };

      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car/json`,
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
        return res.status(response.status).json({ error: parsed.error?.message || parsed.message || text });
      }

      const data = await response.json();
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // Route scoring endpoint - AI-enhanced scoring
  app.post("/api/score-route", async (req, res) => {
    const { segments } = req.body;
    if (!segments) return res.status(400).json({ error: "Segments required" });

    // AI-enhanced road scoring algorithm
    const scoreSegments = (segs: any[]) => {
      return segs.map((seg: any) => {
        let score = 50; // base score

        // Road type scoring
        const roadTypeScores: Record<string, number> = {
          motorway: 100,
          trunk: 90,
          primary: 80,
          secondary: 70,
          tertiary: 55,
          residential: 20,
          service: 15,
          track: 10,
          path: 5,
        };

        const roadType = seg.road_type || "secondary";
        score = roadTypeScores[roadType] || 50;

        // Speed scoring (normalize 0-120kmh)
        if (seg.max_speed) {
          score += Math.min(30, (seg.max_speed / 120) * 30);
        }

        // Penalize narrow / unsafe segments
        if (seg.lanes && seg.lanes < 2) score -= 15;
        if (seg.surface === "unpaved") score -= 20;

        return { ...seg, score: Math.max(0, Math.min(100, score)) };
      });
    };

    return res.json({ scored: scoreSegments(segments) });
  });

  return httpServer;
}
