# SlotPilot — Predictive Parking & Urban Mobility Intelligence

**Predict. Navigate. Park Smarter.**

SlotPilot is a Bengaluru parking and mobility demo built with React, TypeScript and Mappls World. Compare parking costs and estimated availability at arrival, preview driving and walking routes, and try a simulated booking from both the driver and owner perspectives.

**Demo data** includes parking locations, prices, access instructions, reviews, hosts and reservations. Do not drive to a fictional listing.

## Launch

Use Node 24 and npm 11. Run these commands from the project directory.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite. The root opens Explore Parking. Click the brand for the welcome page.

## Try PillOit

Select the green and yellow auto in the header. Type a question or choose **Start voice** and allow microphone access on localhost or HTTPS.

- “Show me the route from Whitefield to Cubbon Park” opens Directions without a booking.
- “Find parking near Koramangala” lists demo options. Ask “Cheapest option” or “Shortest walk” to compare the displayed lots.
- “Open my vehicles” takes you to vehicle management.

Voice input uses browser speech recognition, which may send audio to the browser's provider. Spoken replies use an Indian English voice when available. Say “stop listening” to end the conversation. Common commands work locally, with optional on-device language model support for classifying unfamiliar questions.

## Buildathon walkthrough

1. In Explore Parking, select UB City Parking. Try 2D, 3D and Route preview. The 3D button tilts the same street map. Pick Walking for the second leg.
2. Open View details. Choose +30 min, a duration and a compatible vehicle. Request parking. If another request is active, open My booking to manage it first.
3. Switch to Owner Mode, accept and return via Driver view. Choose Start demo. Try Pause, 3D World, Resume, 32× and Reset. The marker follows actual route geometry with simulated motion.
4. Choose Mark arrived, then Start parking. Start walking demo, End demo and Return demo. End the return trip, then explicitly Complete session to unlock a review.
5. Open the avatar for profile, vehicles, saved spaces and booking history. Try a cancellation or rejection to see new requests become available again.

For a controlled GPS test, use Start navigation after acceptance on localhost or HTTPS and grant browser permission. Start walking navigation and Return to vehicle become available during parking. Ending guidance leaves the reservation or session intact. Use browser location emulation for fictional destinations. Keep field navigation claims out of the demo.

## Optional Mappls setup

The app runs without a key. Copy [the example](.env.example) into an untracked .env.local if one does not exist. Configure VITE_MAPPLS_PUBLISHABLE_KEY with a browser publishable key restricted to the app's origin. Restart Vite or rebuild for production. Never put a server secret in Vite. See the [official platform docs](https://developers.mappls.world/docs) and [JS SDK](https://developers.mappls.world/docs/sdk/js).

Verified in Chromium with the configured browser key on localhost. Mappls supplies map tiles, place suggestions, selected route estimates, optional matrix and transit answers, and outdoor 3D imagery. The app uses https://api.mappls.world. The parking list, owner decisions, prices, availability and bookings are simulated. See [Buildathon checks](docs/CURRENT_STATE.md#buildathon-verification) for coverage limits.

In **3D World → Open immersive view**, choose Cars or Pedestrian, then Follow or Overview. The Mappls SDK renders available terrain, imagery and building layers. Day and Night switch the SDK lighting. Auto follows Bengaluru time with daylight from 06:00 until 18:00 IST. Traffic, pedestrian movement and projected headlights are simulated.

Choose **Street simulation** to see illustrative buildings, illuminated windows, street lamps and vehicle lights along the route even in areas with limited coverage. After owner acceptance, Start navigation opens 3D GPS. Switch between 2D GPS and 3D GPS to keep tracking, or select Immersive Demo to stop GPS and play the Mappls route. Start demo opens the same third view directly. Before acceptance, the two map views are previews. The separate street simulation remains in 3D World.

The immersive camera follows the driver or walker, with day and night lighting. Other actors are simulated with distance and screen-space checks. Mappls supplies rail lines and nearby metro or railway stops when available. Train positions and live traffic participants are not simulated as real observations. The default demo speed is 2×.

3D World starts in Auto. Select Low to reduce rendering load. This preference persists locally. Building detail varies by location and can take time to appear while scene tiles load.

The configured app can send place queries and route coordinates to Mappls. The account preference enables Use location for preview. Starting live navigation separately requests browser geolocation permission. Live fixes can trigger rerouting. Demo playback uses no location watcher. Use fictional data. No communications, payments or real reservations.

## Verification

```powershell
npm.cmd run build
npm.cmd run lint
npm.cmd test
npm.cmd run preview
```

[Plan](docs/PROJECT_PLAN.md) · [Current state](docs/CURRENT_STATE.md) · [Next steps](docs/NEXT_STEPS.md)
