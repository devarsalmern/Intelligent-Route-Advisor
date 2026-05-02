# SmartRoute Navigator

A full-stack AI-enhanced navigation web app similar to Waze.

## Architecture

- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Node.js + Express (TypeScript)
- **Map**: Leaflet.js (loaded via CDN in the browser)
- **Routing API**: OpenRouteService (ORS) - `driving-car` profile
- **Styling**: Dark/light mode, responsive sidebar layout

## Features

- Interactive Leaflet map centered on user's GPS location (defaults to Vilnius, Lithuania)
- Start/destination location search with autocomplete (ORS geocoding)
- Route calculation using OpenRouteService fastest route
- **Highways Only Mode** toggle — avoids small/local roads, prefers motorways
- Route summary: distance, estimated time
- AI-enhanced route quality score (based on average speed and road type)
- Turn-by-turn directions with step icons
- Dark mode toggle
- "Use My Location" button (GPS)
- Collapsible sidebar panel
- Mobile responsive design
- Custom map markers (green for start, red for destination, blue pulse for user)
- Bold blue route line on map

## Environment Variables

| Secret | Description |
|--------|-------------|
| `ORS_API_KEY` | OpenRouteService API key (get free at openrouteservice.org) |
| `SESSION_SECRET` | Express session secret |

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/geocode?q=...` | GET | Geocode address using ORS |
| `/api/route` | POST | Calculate driving route |
| `/api/score-route` | POST | AI road segment scoring |

## Project Structure

```
client/src/
  pages/home.tsx          — Main navigation page
  components/
    MapView.tsx           — Leaflet map wrapper
    RoutePanel.tsx        — Left sidebar with inputs & results
    LocationInput.tsx     — Autocomplete location search input
    RouteInstructions.tsx — Turn-by-turn step list
  lib/
    routing.ts            — ORS API helpers + formatters
    theme.tsx             — Dark/light theme context
server/
  routes.ts               — Express API routes (ORS proxy)
  storage.ts              — Storage interface
shared/
  schema.ts               — Zod schemas + TypeScript types
```

## Running

```
npm run dev   # starts Express + Vite on port 5000
```
