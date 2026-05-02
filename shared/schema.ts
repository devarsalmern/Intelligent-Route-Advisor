import { z } from "zod";

export const coordinateSchema = z.object({
  lat: z.number(),
  lng: z.number(),
});

export const routeRequestSchema = z.object({
  start: coordinateSchema,
  end: coordinateSchema,
  highwaysOnly: z.boolean().default(false),
});

export const routeStepSchema = z.object({
  instruction: z.string(),
  distance: z.number(),
  duration: z.number(),
  type: z.number().optional(),
  name: z.string().optional(),
});

export const routeSummarySchema = z.object({
  distance: z.number(),
  duration: z.number(),
});

export const geocodeFeatureSchema = z.object({
  geometry: z.object({
    coordinates: z.tuple([z.number(), z.number()]),
  }),
  properties: z.object({
    label: z.string(),
    country: z.string().optional(),
    region: z.string().optional(),
    county: z.string().optional(),
    localadmin: z.string().optional(),
    locality: z.string().optional(),
  }),
});

export const geocodeResultSchema = z.object({
  features: z.array(geocodeFeatureSchema),
});

export type Coordinate = z.infer<typeof coordinateSchema>;
export type RouteRequest = z.infer<typeof routeRequestSchema>;
export type RouteStep = z.infer<typeof routeStepSchema>;
export type RouteSummary = z.infer<typeof routeSummarySchema>;
export type GeocodeFeature = z.infer<typeof geocodeFeatureSchema>;
export type GeocodeResult = z.infer<typeof geocodeResultSchema>;

export interface RouteResult {
  summary: RouteSummary;
  steps: RouteStep[];
  geometry: {
    coordinates: [number, number][];
    type: string;
  };
  bbox?: number[];
}

export interface LocationSuggestion {
  label: string;
  lat: number;
  lng: number;
  country?: string;
  region?: string;
}

// Road scoring types
export interface RoadSegment {
  road_type: string;
  max_speed?: number;
  lanes?: number;
  surface?: string;
  score?: number;
}

export interface ScoredSegment extends RoadSegment {
  score: number;
}
