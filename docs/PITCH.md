# SlotPilot — Buildathon Pitch & Architecture

**Predict. Navigate. Park Smarter.**

## 1. The Problem (Bengaluru Story)
Every weekday in Bengaluru, drivers heading to busy hubs like UB City, Indiranagar, or MG Road spend 15–25 minutes circling for parking—wasting fuel and adding to traffic congestion. Meanwhile, just a few streets away, residential driveways and apartment visitor slots sit empty from 9:00 AM to 6:00 PM while homeowners are at work. Navigation apps guide drivers to the destination, but not to an available, compatible, pre-confirmed parking space.

## 2. Proposed Solution
SlotPilot connects **predictive parking discovery**, **peer-to-peer residential & commercial parking**, and **Mappls-powered navigation** into one seamless journey:
- **Search & Predict**: Find eligible parking near the destination with arrival-time occupancy estimates, compatibility checks, and total cost.
- **Request & Confirm**: Uber/Rapido-style request flow with Owner Mode acceptance, countdowns, and private entrance reveal only after confirmation.
- **Navigate (2D, 3D Overview & Road-Level 3D World)**: Drive to the confirmed slot using Mappls 2D/3D maps or the independent Three.js road-level 3D simulation, then switch to **Walking View** to reach the final destination and **Return to Vehicle** afterward.
- **Park & Ride & Urban Insights**: Compare direct driving against Mappls transit itineraries and explore simulated urban supply/demand impact.

## 3. Technology Stack
- **Frontend**: React 19, TypeScript, Vite, CSS, Lucide Icons
- **Geospatial & Routing**: `@mapplsworld/sdk` (2.1.0), `@mapplsworld/maps-gl` (1.7.1), `@mapplsworld/immersive` (0.2.0)
- **3D Road-Level Simulation**: Three.js (`RoadSimulator.tsx` + `roadWorld.ts` with road exclusion zones)
- **Persistence**: LocalStorage (`slotpilot.v2`) for demo profiles, vehicles, listings, bookings, and reviews

## 4. Architecture

```mermaid
flowchart LR
  UI["React UI (Explore, Booking, Owner, Planner, Ride, Insights)"] --> Store["Local Store (slotpilot.v2)"]
  UI --> Journey["Shared Journey State (journey.ts)"]
  UI --> Mappls["Mappls SDK & Maps GL (2D / 3D Overview / Routes / Matrix / Transit)"]
  Journey --> Nav["Navigation HUD (Navigation.tsx)"]
  Nav --> Mappls
  Nav --> Three["Three.js 3D World (RoadSimulator.tsx + roadWorld.ts)"]
```

## 5. Implemented vs. Simulated vs. Future Production
- **Actual Mappls Capabilities**: Map rendering (`Maps GL`), place autosuggest, driving & walking route geometry, route matrix, and transit itineraries.
- **Simulated / Local Demo Capabilities**: Parking inventory, arrival-time occupancy estimates, owner acceptance/rejection, demo traffic, procedural 3D buildings/streetlights, and demo vehicle playback.
- **Future Production**: Server-side booking authority, real-time IoT/sensor occupancy feeds, payment gateway, and authenticated owner/driver accounts.

## 6. Two-Minute Presentation Script
1. **Hook (20s)**: "In Bengaluru, 30% of urban congestion comes from drivers circling for parking—while residential driveways sit empty 9 to 5. SlotPilot solves the complete parking journey."
2. **Discovery & Booking (30s)**: Search UB City, pick `+30 min`, `2 hr`, select a parking spot, and send a request. Switch to **Owner Mode**, accept, and show how private contact and entrance instructions unlock.
3. **3D Road-Level Navigation (40s)**: Start Demo in **Chase Camera**—show the 3D car on the actual Mappls route, toggle **Night** mode for headlights and streetlights, switch to **2D Map** without losing progress, then **Mark arrived** → **Start parking** → **Walking View** to UB City.
4. **Close (30s)**: Highlight **Park & Ride**, **Urban Insights**, and **Predict. Navigate. Park Smarter.**

## 7. Expected Judge Q&A
- **Q: Is the 3D road-level world using real Mappls routes?**  
  Yes—the road geometry, distances, turns, and maneuver instructions come directly from `@mapplsworld/sdk` directions. Surrounding buildings and traffic are procedural simulations clearly labelled as such.
- **Q: Why not use Mappls Immersive 3D scenes?**  
  Mappls `/v1/immersive/coverage` currently returns `status: unavailable (no_data)` for the checked Bengaluru bounds, so we built a lightweight Three.js road-level fallback while preserving Mappls 2D and 3D Overview.
- **Q: How do you prevent buildings from overlapping roads?**  
  `isPointClearOfRoad` in `src/utils/roadWorld.ts` enforces a `17 m` minimum distance from every route segment before placing any building.
