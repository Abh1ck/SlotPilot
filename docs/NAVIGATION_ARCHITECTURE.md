# SlotPilot Navigation Architecture

## Overview
SlotPilot combines `@mapplsworld/sdk` (routing, autosuggest, matrix, transit), `@mapplsworld/maps-gl` (`MapplsMap` and `MapplsNavigation`), and a lightweight 3D-perspective actor overlay (`src/components/NavActor.tsx`).

## Shared Navigation State (`src/services/journey.ts`)
- Holds the active trip (`q`, `p`, `mode`, `demo`, `booking`), 2D/3D perspective (`pitch`), and quality setting (`auto` / `low`).
- Preserves origin, destination, selected parking, booking state, and route geometry when switching between **2D** and **3D** or across `#explore`, `#booking`, and `#world`.

## 3D Moving Vehicle & Pedestrian (`src/components/NavActor.tsx`)
- Syncs with `MapplsMap.project(location)` and `MapplsMap.getCamera()` (`pitch`, `bearing`, `zoom`) on `requestAnimationFrame`.
- **Driving (`mode === 'drive'`)**: Renders a 3D-perspective car (`svg.carModel`) rotated to `(bearing - camera.bearing)` and tilted by `camera.pitch * 0.55`.
- **Walking (`mode === 'walk' | 'return'`)**: Renders a pedestrian avatar (`svg.pedModel`) with a subtle stride animation when moving.
- **Simulated Traffic**: In `demo` + `drive` mode (when quality is not `low`), optionally renders 2 clearly-labelled `Sim` vehicles ahead on the route.

## Live GPS vs. Demo Mode (`src/features/Navigation.tsx`)
- **Live GPS**: Uses `navigator.geolocation.watchPosition` (high accuracy, throttled to 1s), displays accuracy (`±m`), detects off-route (>60m) with a 20s reroute cooldown, and cleans up the watcher on unmount.
- **Demo Mode**: Uses `MapplsNavigation` with `simulate: true`, supporting `1×`–`32×` speed, Pause, Resume, Reset, and End Demo without GPS permission.
