# Next steps

## Repeat Buildathon verification after changes

1. Keep the existing browser key restricted to approved origins. Confirm permissions using the [official SDK docs](https://developers.mappls.world/docs/sdk/js), then restart Vite after environment changes.
2. Test Bengaluru tile loading, attribution, zoom, pan, autosuggest, marker selection, coordinate rounding, route geometry and walking coverage. Verify location permission denial and recovery on real devices. Validate GPS accuracy, rerouting, background behavior, maneuver timing and battery use on a controlled route with real destinations.
3. Check matrix times and transit coverage separately from simulated prices. Check local immersive coverage again before promising detailed building models. Verify the Low rendering setting, WebGL 2 fallback and attribution in fullscreen. Keep private interiors and turn-by-turn guidance out of demo claims.
4. Repeat the README workflow, including rejected, expired and cancelled bookings. Test narrow viewports, keyboard-only interaction, screen readers and reduced motion. Profile memory and the large on-demand SDK bundles.

AI agents remain on hold.

## Phase 3

Build on src/services/recommendations.ts. Define provenance, inventory freshness, occupancy confidence, arrival assumptions and fallback behavior before calibrating rankings. Separate real provider travel data from synthetic training or demonstration data. Preserve explicit user choice for a replacement request.

Before a real deployment, replace local role switching and booking authority with server-enforced access controls, concurrency-safe reservations and secure data handling.
