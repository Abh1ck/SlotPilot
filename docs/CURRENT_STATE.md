# Current state

## What works locally

| View | Behavior |
| --- | --- |
| #welcome | Launch and product overview |
| #explore | Origin, destination, stay and garage filters, original SVG illustrations, prices, saved spaces, details, ratings, Mappls routes and schematic fallback and requests |
| #booking | Countdown, confirmation, simulated contact, GPS tracking and demo playback, session and post-session review |
| #shared | Owner Mode for residential listing creation, edits, decisions and booking history |
| #settings | Local driver profile, photo, vehicles, preferences, saved spaces, history and provider setup |
| #planner and #ride | Simulated totals with optional provider time checks |
| #world | Shared route preview, live and demo journeys, optional immersive view |
| #insights | Simulated occupancy and demand controls |

A single active request or booking is allowed in the demo. Available → Request pending → Accepted → Navigating → Arrived → Parking active → Completed. Owners can reject pending requests. A deadline expires unanswered requests. Drivers can cancel until parking starts. Confirmation controls disappear on cancellation or completion. One review per completed booking. Demo seed comments are illustrative. Call and message buttons only display local feedback.

The six starting lots and four destination examples are fictional. Hours are daily in IST. Owner-created windows use whole hours within a day. Availability is simulated. At 08:00–10:59 and 17:00–19:59 IST, the demo uses 80% of baseline free spaces rounded down. This illustrative assumption affects eligibility and Most spaces ranking. Best match scores walking minutes plus half the driving minutes plus one tenth the hourly rate. Selected routes use provider geometry. Unverified legs use labelled estimates based on illustrative speeds. The matrix updates driving time for ranking when available. SVG paths and positions are schematic. The map summary shows provider results per route leg when available. Planner and Park & Ride display optional Mappls answers separately. Original parking illustrations are in src/components/LotArt.tsx.

## Mappls capability boundary

The installed JS client handles place autosuggest, directions, walking, matrix and transit. Maps GL draws markers and decoded route lines and fits bounds. The immersive module targets an outdoor scene where WebGL 2 and coverage permit. Both visual SDKs load dynamically. Residential previews use rounded coordinates before confirmation. The confirmed route uses the fictional entrance point.  Missing credentials keep the SVG demo available. Intercepted error responses exercised fallback. The [navigation guide](https://developers.mappls.world/docs/guides/navigation) and installed Maps GL definitions informed the navigation implementation.

## Journey behavior

- The route cache shares directions by coordinates and travel profile. New subscriptions reuse successful answers for five minutes and failed attempts for ten seconds. Unused in-flight requests are cancelled. Confirmed stays use the saved vehicle, destination, duration and price. Live GPS reroutes apply only to the active journey.
- Maps GL starts flat. Switching to 3D uses 53° pitch and enables the buildings layer where supported. This view is independent of immersive coverage. Explore, My booking and 3D World retain the same active renderer. Other pages stop tracking. Reloading requires an explicit restart.
- Live mode uses watchPosition with high accuracy. Fixes are processed at most once per second. A first reliable fix over 75 m from the origin or an SDK off-route event can request another route. The accuracy cutoff for recalculation is 80 m, with a 20-second cooldown. A route update can send GPS coordinates to Mappls. GPS is held in memory. Route guidance uses SDK maneuver text where supplied. Voice is off.
- Demo playback uses SDK simulation on Mappls geometry with speed settings from 1× through 32×. Both modes need successful directions and Maps GL. Arrival, parking and completion require driver action. Ending a drive returns the reservation to Accepted. Walking and return trips leave parking active.
- A saved pending, accepted, navigating, arrived or parked record explains why the old details button could show View active booking. The UI now identifies the blocking stay and offers state-specific actions. History survives cancellation.
- Browser checks used isolated Chromium storage and emulated GPS on localhost. Verified denial, accuracy changes, rerouting from a displaced start, watcher cleanup, perspective changes with playback paused, driving, walking, return, booking transitions, mobile controls and profile photo persistence. Physical GPS quality, real-world maneuver timing and continuous turn-by-turn navigation remain unverified.

In the final Chromium consistency check, two HTTP 200 directions responses supplied 2,806 m driving and 202 m walking across the selected listing, map, details, booking, planner and World. Moving an emulated GPS start to Indiranagar in a separate run produced a new 6,529 m driving route. React cleanup disconnects observers immediately and gives a pending style up to four seconds to settle before destruction. Repeating the rapid page change showed no uncaught style abort. The renderer still cancelled superseded tiles and logged occasional GPU stall and glyph density warnings.

### Navigation update files

- App and account — `src/App.tsx`, `src/layouts/Shell.tsx`, `src/pages/Account.tsx`, `src/components/ProfileMenu.tsx`
- Views — `src/pages/Booking.tsx`, `src/pages/Explore.tsx`, `src/pages/Mobility.tsx`, `src/pages/World.tsx`
- Map and journey — `src/components/Perspective.tsx`, `src/components/TripMetrics.tsx`, `src/features/Navigation.tsx`, `src/features/RouteMap.tsx`, `src/features/RoutePanel.tsx`, `src/hooks/useMap.ts`, `src/hooks/useRoutes.ts`, `src/services/journey.ts`, `src/services/mappls.ts`
- Parking and scheduling — `src/features/BookingActions.tsx`, `src/features/Filters.tsx`, `src/features/Schedule.tsx`, `src/hooks/useOptions.ts`, `src/services/booking.ts`, `src/utils/schedule.ts`, `src/utils/search.ts`
- Styling and checks — `src/styles/navigation.css`, `tests/navigation.test.mjs`
- Documentation — `README.md`, `docs/CURRENT_STATE.md`, `docs/PROJECT_PLAN.md`, `docs/NEXT_STEPS.md`

## Buildathon verification

Chromium on localhost, 22 December 2026. Followed the [builder guide](https://developers.mappls.world/docs/builders), [documentation index](https://developers.mappls.world/llms.txt), [first map](https://developers.mappls.world/docs/guides/first-map) and [public OpenAPI](https://developers.mappls.world/openapi.public.json). The final browser tests checked Mappls paths against the downloaded schema. Values here are individual observations, not guarantees.

| Capability | Finding |
| --- | --- |
| Maps GL 1.7.1 | Verified a standalone 900 × 530 WebGL 2 map, streets, labels, building footprints, styles, fonts and tiles. Verified the integrated map on desktop and mobile, including returning from other pages. |
| SDK 2.1.0 autosuggest | HTTP 200 and five suggestions each for UB City, Indiranagar and Shivajinagar. The latter matched Shivaji Nagar. |
| Directions | HTTP 200. The standalone test drew 94 driving points and 40 walking points for 2,847 m and 661 m respectively. Explore showed 2,806 m driving and 202 m walking for the UB City example. Time values vary. |
| Interaction | Zoom, markers, filters and destination changes worked. The canvas identity remained stable during selection changes. The SVG fallback remains available without credentials. |
| Matrix | HTTP 200. A single origin and six illustrative parking destinations returned six durations. Unreachable cells are labelled. |
| Transit | HTTP 200 with three estimated itineraries. The first took 1,820 seconds. No real-time feed was reported. The previous 403 was not reproduced. A simulated denial exercised the separate demo comparison. |
| Platform coverage | HTTP 200, 30 datasets. Transit schedules were scheduled, real-time and fare datasets were empty. |
| Immersive 0.2.0 | Verified terrain, imagery, road labels and the first picture event. Switching from Auto to Low kept the same canvas. Full detail was still loading in software WebGL. |
| Detailed 3D scenes | Blocked by local data availability. GET /v1/immersive/coverage returned HTTP 200 with status unavailable, reason no_data and zero scenes for both [77.57,12.95,77.63,13] and [77.4,12.8,77.8,13.2]. Bounds use west, south, east, north. Global scene availability does not guarantee local content. |

### Rendering and attribution

The original blank viewport had a zero-height SDK host. Keep explicit sizing and selector specificity in mobility.css. The visible-size observer and separate map, marker and route effects preserve the renderer through changes. React StrictMode remains enabled. Superseded tile requests can be cancelled. Software Chromium reported GPU stall warnings during captures. No repeated uncaught AbortError occurred in the final map workflow.

Follow the [official attribution rules](https://developers.mappls.world/docs/acceptable-use). Maps GL 1.7.1 accepts a text credit, unlike newer reference examples with a position object. Explicit © MAPPLS uses its native size and avoids the legacy automatic config request absent from the public schema. Keep the bottom edge clear. Immersive 0.2.0 has no built-in credit option, so the linked credit stays inside the fullscreen wrapper. Search, matrix and transit answers include a linked credit.

## Storage and privacy

The slotpilot.v2 localStorage record contains the demo profile, vehicles, listings, saved IDs, requests and feedback. Legacy preference defaults are read on first use. The current device origin is omitted from the booking snapshot. Owner Mode shows driver name, vehicle, registration and stay details. Both roles share one browser. All local records can be inspected or changed by a browser user. Frontend hiding cannot enforce confidentiality. Production needs authenticated roles, server-side authorization, transaction and expiry enforcement, data minimization and retention limits. Use fictional inputs only. Clearing site storage removes local changes.

## Checks

Run npm test for search, compatibility, transition, expiry, access, garage, review, scheduling, availability, matrix and journey transition tests. Additional Chromium checks used temporary tooling under node_modules. Full accessibility certification and real-device testing remain open.

## Phase 3–4 Update (Three.js Road-Level 3D World)
- Added `src/utils/roadWorld.ts` (`toLocalPath`, `samplePath`, `isPointClearOfRoad`) with 3 unit tests in `tests/roadWorld.test.mjs` (17/17 total tests passing).
- Added `src/components/RoadSimulator.tsx` providing `Chase Camera`, `Driver Camera`, `Free Camera`, and `Walking View` with Day/Night/Auto (`Asia/Kolkata`) lighting, optional Indian left-hand simulated traffic, and `Auto`/`Low`/`Medium`/`High` quality modes.
- Added `docs/PITCH.md`, `docs/DEMO_GUIDE.md`, and `docs/NAVIGATION_ARCHITECTURE.md`.

## Accepted navigation and Immersive demo

Start navigation opens the accepted drive in 3D. 2D GPS and 3D GPS share a single browser location watcher. Immersive Demo stops the watcher and plays the original route only after the first picture. Returning to GPS requests fresh coordinates. Start demo goes straight to Immersive. Without a confirmed stay, the other views only preview the route.

The third option uses Mappls Immersive with simulated traffic and figures. It checks distance and projected spacing before placing secondary actors. Metro and rail stops use the nearby transit API and the SDK rail layer. There is no live train movement claim. Detailed buildings, windows and street lighting depend on provider coverage. The separate illustrative street simulation remains in 3D World. Software WebGL can load very slowly, even at Low quality.

### Immersive quality and performance

3D World and the navigation demo share the last selected quality on this browser. Auto lets Mappls adjust rendering to the device. Try High or Ultra on a hardware-accelerated GPU, or Low when motion stutters. Higher settings cannot add detail missing from the source tiles.

The first ground image arrives before the detailed scene. The position pin follows Mappls terrain refinements. The route uses a narrow line to keep the road visible. Background figures update less often than the camera. Offscreen views pause, and demo navigation stops live layer updates on the underlying GPS map.

In mobile-sized Chromium with software WebGL, the Bengaluru preview showed Grant Road, the route, simulated figures and buildings as scene tiles arrived. Frame rates during streaming remained in single digits. This test does not establish hardware GPU performance.

### PillOit voice and street simulation

Open PillOit and select Start voice. Speech recognition uses the browser's English (India) or Hindi service, which may process audio remotely. English speech synthesis reads the answer before recognition resumes. Say “stop listening” to end the session. Use HTTPS or localhost with microphone permission. Text input works without speech support.

The assistant uses Mappls autosuggest for destinations and the active navigation session for turns, distance and ETA. Common commands are parsed locally. If the browser has an available LanguageModel, unrecognized questions can be classified on-device into four read-only commands. No external generative AI service is configured. Parking requests remain simulations with explicit confirmation. Voice UI testing used simulated browser speech events and live Mappls search.

Mappls Immersive uses native SDK vehicle and figure types. The separate Street simulation includes custom green and yellow three-wheelers, motorcycles, city buses, articulated pedestrians and contact shadows. Traffic is simulated.

### Bengaluru directions and voice actions

PillOit opens Directions for a direct Mappls route without a parking booking. Say “Guide me to UB City”, “Show walking directions from MG Road to Cubbon Park”, “From here to Whitefield”, or “Open my vehicles section”. The drawer collapses after a successful action. Route previews show the chosen start, distance, travel time and manoeuvres. The current location command requests browser location permission. Without an explicit start, the selected origin is used, with Shivajinagar as the initial sample when location is off. A direct preview does not start continuous GPS guidance.

The Bengaluru place lookup uses Mappls autosuggest. There are 24 additional fictional parking lots across 12 neighbourhoods. For coordinate searches the app only offers inventory within two kilometres straight-line distance. Rates, spaces and requests are simulated. The browser selects a natural-sounding Indian English female voice when one is available, falling back to other installed voices. The mobile tests used simulated speech and GPS with live Mappls place, driving and walking responses.

### Copilot and layout checks

The waving Bengaluru auto in the header opens PillOit. Motion respects the system reduced-motion setting and the mascot stays still during navigation. Conversation controls include Escape to close and a separate clear action. After searching, choose Quick actions to compare the cheapest option or shortest walk among the displayed lots. Parking cards share the map’s walking route cache, use approximate public locations for private lots and label local estimates when directions are unavailable. Confirming a request still requires an explicit action.

The mobile Map button is beside the parking results count. Street simulation loads on demand. GPS and demo session handling live in `useGuidance`, while the simulation, scenery and actors have separate modules.
