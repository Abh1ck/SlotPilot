<p align="center"><img src="public/favicon.svg" width="58" alt="SlotPilot parking pin"></p>

<h1 align="center">SlotPilot</h1>
<p align="center">
  <strong>Predict. Navigate. Park Smarter.</strong><br>
  Compare the drive, the parking fee and the walk before you leave home.
</p>
<p align="center">
  Built at <strong>Mappls World Builder Night, Bengaluru</strong><br>
  Powered by <a href="https://developers.mappls.world/">Mappls World</a> from MapmyIndia
</p>

<p align="center"><img src="docs/architecture/stack.svg" alt="React 19 · TypeScript 6 · Mappls World · Three.js"></p>

<p align="center">
  <a href="https://drive.google.com/file/d/1a1Ff_tQywS1-NcQPF8RYs4ANBPCylr8K/view?usp=sharing"><strong>Watch Detailed Prototype Demonstration</strong></a><br>
  <a href="https://lnkd.in/p/dgyFwXEd">LinkedIn Project Announcement</a> ·
  <a href="https://abhishekku.vercel.app/">Portfolio &amp; Future Updates</a> ·
  <a href="https://github.com/Abh1ck/SlotPilot">GitHub Repository</a>
</p>

[![Watch the prototype video. Explore Parking shows the drive from Shivajinagar to UB City Parking and the final walk.](docs/screenshots/explore.png)](https://drive.google.com/file/d/1a1Ff_tQywS1-NcQPF8RYs4ANBPCylr8K/view?usp=sharing)

<p align="center"><sub>Explore Parking · Bengaluru · Map and routing by <a href="https://mappls.world">© MAPPLS</a> · Illustrative parking inventory</sub></p>

**Explore** · [Story](#the-journey-that-inspired-slotpilot) · [Features](#core-features) · [Pilot AI](#pilot) · [Journey](#complete-user-journey) · [Comparison](#what-makes-slotpilot-different) · [Screenshots](#application-screenshots)

**Build** · [Architecture](#system-architecture) · [Mappls](#mapmyindia-and-mappls-world) · [Stack](#technology-stack) · [Setup](#run-slotpilot-locally) · [Source tree](#project-structure) · [Status](#current-status-and-limitations) · [Roadmap](#roadmap)

## The Journey That Inspired SlotPilot

*An illustrative weekday in Bengaluru*

Rahul is driving from Shivajinagar to meet friends at UB City. His phone says he’s nearly there. His friends ask how long he’ll be. He has no idea.

**Where will he park?**

He passes the entrance twice, burning fuel and adding another car to the queue. Two streets away, a resident left for work that morning. Her parking space has been empty for hours.

Imagine Rahul asking for a space before he leaves. He compares the price and the walk, requests the resident’s space and gets her approval. His first route ends at her gate. The next takes him on foot to his friends. He can ask a voice assistant for both.

**Reaching your destination shouldn't be the beginning of another problem.**

## How SlotPilot was born

At Mappls World Builder Night in Bengaluru, Abhishek Kumar of **Index Zero** explored a small change to route planning. What if the destination pin marked the end of the walk, and the driver could choose where the drive should end?

MapmyIndia’s Mappls World APIs and SDKs made it possible to search for places, compare routes across several parking entrances, draw both legs on an interactive map and preview the surroundings in 3D. Transit planning added another question. Would parking near a metro stop save time? SlotPilot grew out of those experiments and development continues beyond the event.

## The parking problem

- **Before departure**, a price per hour says little about the cost of the whole journey. A space that looks free now may fill before arrival.
- **Near the destination**, circling crowded streets costs time and fuel while residents have few ways to share unused spaces.
- **Between modes**, the parking entrance, walking route and transit connection may sit in separate apps. Switching between them adds manual phone interaction during travel.

## A parking-first approach

SlotPilot is a prototype for a parking-first urban mobility intelligence platform. A single destination and set of preferences carry through discovery, booking and guidance.

| Intelligence layer | Responsibility |
| --- | --- |
| Mappls World | Locate the destination, estimate travel times and supply route geometry and map imagery. |
| SlotPilot | Filter compatible spaces, estimate availability and coordinate the local booking and trip. |
| Pilot AI | Interpret requests, compare the current options and open the relevant screen. |

**Mappls provides the geographical intelligence. SlotPilot provides the parking intelligence. Pilot provides the conversational intelligence.**

> **Prototype boundary** · Parking spaces, prices, occupancy, hosts, reviews and reservations are fictional. Use emulated locations for testing. Never drive to a sample address or enter real contact details.

## Core features

### Predictive parking intelligence

Set an arrival time, duration, vehicle and total budget. Explore shows the parking charge, estimated spaces, ratings and the two travel legs. Try **Lowest cost** and **Shortest walk** on the same search to see which trade-off changes the winner. My booking can suggest alternatives, and the driver chooses whether to switch.

<details>
<summary><strong>How the shortlist and score work</strong></summary>

1. For a precise destination, shortlist sites within an approximate 2 km radius. Built-in examples use the central inventory.
2. Keep spaces that support the vehicle, cover the whole stay, meet the minimum space count and cost no more than the budget. Parking cost equals hourly rate × hours.
3. Start with capacity minus occupied spaces, floored at zero. For arrivals from 08:00 to before 11:00 or 17:00 to before 20:00 IST, keep 80% of free spaces and round down. Ten spare spaces become eight.
4. **Best match** sorts ascending by `walk minutes + drive minutes / 2 + hourly rate / 10`. Matrix durations replace local driving estimates when available. The other sorts use rate, walk time or descending free spaces. Ratings inform the driver and carry no weight in this score.

This is a deterministic heuristic. [Search and scoring](src/utils/search.ts) and [matrix updates](src/hooks/useOptions.ts) drive the list. The selected route can show more precise distances than the estimates used to rank it.

</details>

### Shared residential parking

In **Shared Parking**, an owner can add or edit a listing, choose a same-day window in whole hours, set a rupee rate and specify supported vehicles. Owner Mode groups incoming, active and completed bookings. Acceptance reveals demo contact details, the slot and entrance instructions. Residential coordinates are rounded for public route previews.

The hourly fee illustrates what an owner could earn. Both roles use the same browser storage. No money changes hands.

### Smart booking system

[The booking service](src/services/booking.ts) allows one active request or session at a time. A pending request expires at its deadline. Ending driving guidance early restores **Accepted**. Walking and return trips leave **Parking active** in place until the driver completes the session and can review the space.

```mermaid
stateDiagram-v2
    state "Request pending" as Pending
    state "Parking active" as Parked
    [*] --> Available
    Available --> Pending
    Pending --> Accepted
    Pending --> Rejected
    Pending --> Expired
    Pending --> Cancelled
    Accepted --> Navigating
    Navigating --> Accepted : End guidance
    Navigating --> Arrived
    Arrived --> Parked
    Parked --> Completed
    Accepted --> Cancelled
    Navigating --> Cancelled
    Arrived --> Cancelled
```

### Mappls-powered navigation

Search for a destination with autocomplete or open Directions without a booking. Explore pairs the drive to the entrance with the walk to the destination. Journey Planner compares multiple driving times and adds an illustrative fuel cost of ₹3 per driving minute.

After approval, **Start navigation** opens pitched 3D guidance with browser location. Switch to 2D, follow the next turn and check distance, ETA and speed when available. During parking, start walking guidance and later **Return to vehicle**. **Immersive demo** plays back a route with simulated motion.

### Immersive 3D World

In **3D World → Open immersive view**, select Cars or Pedestrian and switch between Follow and Overview. Mappls supplies outdoor terrain, imagery and available building detail. Local coverage determines which landmarks you can see. Start on Auto quality and try Low on slower hardware. If detail is sparse, switch to Street simulation.

### Interactive 3D road simulation

[RoadSimulator](src/components/RoadSimulator.tsx) builds a separate Three.js street along the route. Follow a car from behind or a pedestrian at street level. The camera smooths changes in position as the route bends. Bengaluru-style autos, buses, bikes and walkers move through illustrative surroundings. At night, headlights, lamps and lit windows change the scene.

The renderer also implements driver and free camera modes. The current World page selects chase or walking views. The navigation HUD belongs to the guidance screen. All traffic actors are simulated.

### Park & Ride and Urban Insights

**Park & Ride** compares driving directly with parking and taking transit from Indiranagar to UB City. Change the stay to see the fee change. The two comparison cards use sample figures. **Check Mappls times** separately requests a transit itinerary and leaves the cards available if access fails.

**Urban Insights** totals sample capacity and occupied spaces. Move the demand slider from −50% to +60% to see estimated vehicle demand, utilisation and the illustrative hourly occupancy trend change.

<a id="pilot"></a>
## Meet Pilot — Your AI Mobility Copilot

Open the green-and-yellow auto labelled **PillOit** in the header. Pilot is the assistant’s name in this guide. Type a request or choose **Start voice**.

| Try saying | What to look for |
| --- | --- |
| “Guide me to UB City” | Directions opens with a route preview. |
| “Find parking near Koramangala” | Nearby demo listings appear as cards when a match exists. |
| “Cheapest option” or “Shortest walk” | Pilot compares the last set of results. |
| “Open my vehicles” | The account opens at vehicle management. |
| “Stop listening” | The voice loop ends. |

<p align="center">
  <img src="docs/screenshots/pilot-voice.png" width="38%" alt="PillOit welcome drawer with Start voice and language controls">
  <img src="docs/screenshots/pilot-walk.png" width="38%" alt="Pilot compares walking distances for two Koramangala parking spaces">
</p>
<p align="center"><sub>Voice and language controls · Follow-up comparison using walking distances from <a href="https://mappls.world">© MAPPLS</a></sub></p>

**Illustrative conversation** · Sample wording and figures, independent of current route results.

> **Driver:** Hey Pilot, I'm going to UB City. Find parking for two hours under ₹100.<br>
> **Pilot:** I found a suitable parking option within your budget. The estimated parking cost is ₹60, with a five-minute walk to your destination.
>
> **Driver:** How far is it from my current location?<br>
> **Pilot:** Your recommended parking space is approximately three kilometres away.
>
> **Driver:** Can you guide me there?<br>
> **Pilot:** Once your booking is confirmed, I can help you navigate to the parking entrance.

### How Pilot listens and acts

```mermaid
flowchart TD
    Voice[Driver voice] --> STT[Browser speech recognition]
    STT --> Chat[useCopilot conversation state]
    Text[Typed message] --> Chat
    Chat --> Intent[Command and parking rules]
    Intent -->|Search or compare| Lots[Parking filters and previous cards]
    Intent -->|Directions| Maps[Mappls search and routes]
    Lots -->|Walking distances| Maps
    Intent -->|Explicit confirmation| Book[Local request]
    Intent -->|Unfamiliar question| Model[Optional on-device classification or help]
    Maps --> Reply[Build reply and update screen]
    Lots --> Reply
    Book --> Reply
    Model --> Reply
    Reply --> Display[Chat history and cards]
    Reply -->|Voice session| TTS[Browser speech synthesis]
    TTS --> Spoken[Spoken response]
    Spoken -->|Resume listening| STT
```

- **Conversation** · [useCopilot](src/hooks/useCopilot.ts) holds messages, previous cards and the pending confirmation in memory. [PillOit](src/services/pilloit.ts) combines commands with the current query, booking and route. Clear the chat to reset conversation context.
- **AI boundary** · Rules handle actions and budget filters. For unfamiliar questions, [driverAssistant](src/services/driverAssistant.ts) can use an already available browser `LanguageModel` to classify route, status, options or help. Without it, Pilot offers help. There is no hosted LLM dependency.
- **Speech** · [useVoice](src/hooks/useVoice.ts) supports English (India) and Hindi recognition, with selected Hinglish commands. Text-to-speech prefers an installed Indian English voice. Voice quality and availability vary. Recognition may send audio to the browser provider. Use typing if the microphone or speech API is unavailable.

Voice can reduce screen interaction. **Complete booking confirmations and other complex actions while safely parked.**

## Complete user journey

This example follows an approved request. The same person can play both roles locally.

```mermaid
sequenceDiagram
    actor D as Driver
    participant S as SlotPilot
    participant P as Pilot
    participant M as Mappls
    actor O as Owner Mode
    D->>S: Search for UB City
    S->>M: Look up destination and drive times
    M-->>S: Coordinates and available durations
    S-->>D: Compare spaces, fees, availability and distances
    D->>P: Ask by voice or text for the shortest walk
    P-->>D: Compare shortlisted spaces
    D->>S: Request a space
    S->>O: Show pending request
    O->>S: Accept
    D->>S: Start navigation
    S->>M: Resolve route to confirmed entrance on cache miss
    M-->>S: Route geometry and maneuvers
    S-->>D: Guide drive to entrance
    D->>S: Mark arrived and start parking
    S-->>D: Guide walk to UB City
    D->>S: Return to vehicle
    S-->>D: Show route back to parking
    D->>S: Complete session
```

## What makes SlotPilot different?

The comparison uses a simple parking finder as a baseline. Individual products vary. SlotPilot’s focus is keeping one trip together across all of these decisions.

| Decision | Parking-only baseline | SlotPilot prototype |
| --- | --- | --- |
| Where can I park? | Search listings by location and rate | Check compatibility, estimated spaces at arrival and alternatives. |
| Can I use a private space? | Inspect listing details | Request a residential space and try the owner’s approval flow. |
| Which trip works best? | Compare parking fees | Weigh driving, parking, walking and illustrative fuel costs. |
| What will the approach look like? | View a map pin | Inspect available immersive imagery or replay a simulated 3D street. |
| Can I ask a follow-up? | Change filters manually | Use Pilot’s contextual conversation, speech recognition and spoken replies. |
| How do I finish the trip? | Get the parking address | Follow driving, walking and return routes or compare a Park & Ride example. |

## Application screenshots

Select any gallery image for the full capture. Screens show demo accounts and inventory. Map imagery and route answers are credited to [© MAPPLS](https://mappls.world).

| [![Welcome page](docs/screenshots/welcome.png)](docs/screenshots/welcome.png) | [![Journey Planner recommendations](docs/screenshots/planner.png)](docs/screenshots/planner.png) |
| --- | --- |
| **Welcome** · Choose a starting point in Bengaluru. | **Journey Planner** · Compare travel and parking costs. |
| [![Shared space editor](docs/screenshots/listing.png)](docs/screenshots/listing.png) | [![Owner dashboard](docs/screenshots/owner.png)](docs/screenshots/owner.png) |
| **Shared Parking** · Set hours, rate and vehicle types. | **Owner Mode** · Accept or reject a request. |
| [![Pending request](docs/screenshots/request.png)](docs/screenshots/request.png) | [![Accepted demo booking](docs/screenshots/accepted.png)](docs/screenshots/accepted.png) |
| **Request pending** · Watch the response deadline. | **Accepted** · Check entrance details and start guidance. |

<details>
<summary><strong>Driving, walking and 3D views</strong></summary>

[![Pitched Maps GL view with turn guidance and an emulated GPS position](docs/screenshots/drive.png)](docs/screenshots/drive.png)

**Navigation** · A turn instruction, vehicle marker and remaining route on a pitched map. Both GPS captures use browser location emulation.

| [![Walking to UB City](docs/screenshots/walking.png)](docs/screenshots/walking.png) | [![Mappls terrain while street detail loads](docs/screenshots/immersive.png)](docs/screenshots/immersive.png) | [![Pedestrian in Three.js](docs/screenshots/street-walk.png)](docs/screenshots/street-walk.png) |
| --- | --- | --- |
| **Walk** · The final leg to UB City. | **Immersive** · Limited terrain detail in an earlier build. | **Simulation** · Walking beside traffic. |

| [![Daytime chase camera](docs/screenshots/day.png)](docs/screenshots/day.png) | [![Night simulation with headlights](docs/screenshots/night.png)](docs/screenshots/night.png) |
| --- | --- |
| **Day** · Simulated traffic at street level. | **Night** · Headlights and lit windows in Three.js. |

</details>

<details>
<summary><strong>Park &amp; Ride, Urban Insights and driver profile</strong></summary>

| [![Park and Ride cost cards](docs/screenshots/ride.png)](docs/screenshots/ride.png) | [![Demand and occupancy chart](docs/screenshots/insights.png)](docs/screenshots/insights.png) |
| --- | --- |
| **Park & Ride** · Compare time and fees. | **Urban Insights** · Adjust simulated demand. |

[![Driver account with demo profile and preferences](docs/screenshots/settings.png)](docs/screenshots/settings.png)

**Driver account** · Set a default budget and priority. The account also manages vehicles, saved spaces and booking history.

</details>

---

## System architecture

The React shell connects the driver and owner screens to a browser store. The route cache shares individual legs across the UI. Both renderers can use the route path, each with its own scenery.

```mermaid
flowchart TD
    UI[React pages and controls] --> Pilot[Pilot voice and text]
    UI --> Options[Parking filters and ranking]
    Pilot --> Options
    Pilot --> Trips[Booking and navigation services]
    UI --> Trips
    Trips --> Store[(Browser localStorage)]
    Options -->|Drive times| API[Mappls World APIs]
    Trips -->|Search and routes| API
    API --> Map[Maps GL and guidance]
    API -->|Terrain and imagery| Immersive[Mappls Immersive]
    API -->|Route geometry| Street[Three.js street simulation]
```

### Full component map

[![Original GitDiagram showing discovery, journey planning, interactive world, PillOit and booking modules](docs/architecture/slotpilot-architecture.png)](docs/architecture/slotpilot-architecture.png)

[Full-resolution PNG](docs/architecture/slotpilot-architecture.png) · [Interactive GitDiagram](https://gitdiagram.com/Abh1ck/SlotPilot) · [Original Mermaid](docs/architecture/gitdiagram-original.mmd) · [Reviewed Mermaid](docs/architecture/slotpilot-architecture.mmd)

The PNG preserves the original GitDiagram export. The reviewed version below traces ranking through `useOptions`, map rendering through `useMap`, and the separate World renderers. It also connects Pilot to the services that act on requests.

<details>
<summary><strong>Expand the reviewed module diagram</strong></summary>

```mermaid
%% Generated by https://gitdiagram.com/abh1ck/slotpilot
flowchart TD

subgraph group_discovery["Discovery"]
  node_driver(("Driver"))
  node_app_entry["App entry<br/>[App.tsx]"]
  node_app_shell["App shell<br/>[Shell.tsx]"]
  node_parking_discovery["Parking discovery<br/>[Explore.tsx]"]
  node_parking_filters["Parking filters<br/>[Filters.tsx]"]
  node_parking_inventory[("Parking inventory<br/>[parking.ts]")]
  node_options["useOptions.ts"]
  node_parking_search["Parking search<br/>[search.ts]"]
end

subgraph group_journey_planning["Journey planning"]
  node_map["useMap.ts"]
  node_route_map["Route map<br/>[RouteMap.tsx]"]
  node_route_planning["Route planning<br/>[useRoutes.ts]"]
  node_directions_service["Directions service<br/>[directions.ts]"]
  node_mappls_integration["Mappls integration<br/>[mappls.ts]"]
  node_route_cache[("Route cache<br/>[routeCache.ts]")]
  node_navigation["Navigation<br/>[Navigation.tsx]"]
  node_route_guidance["Route guidance<br/>[useGuidance.ts]"]
end

subgraph group_booking_and_mobility["Booking and mobility"]
  node_route_panel["Route panel<br/>[RoutePanel.tsx]"]
  node_booking_actions["Booking actions<br/>[BookingActions.tsx]"]
  node_booking_page["Booking page<br/>[Booking.tsx]"]
  node_booking_service["Booking service<br/>[booking.ts]"]
  node_journey_service["Journey service<br/>[journey.ts]"]
  node_shared_app_store[("Shared app store<br/>[store.ts]")]
  node_mobility_page["Mobility page<br/>[Mobility.tsx]"]
  node_owner_page["Owner page<br/>[Owner.tsx]"]
end

subgraph group_interactive_world["Interactive world"]
  node_d_world["3D world<br/>[World.tsx]"]
  node_road_simulation["Road simulation<br/>[RoadSimulator.tsx]"]
  node_road_world["Road world<br/>[roadWorld.ts]"]
  node_immersive_street["Immersive street<br/>[ImmersiveStreet.tsx]"]
  node_street_actors["Street actors<br/>[streetActors.ts]"]
end

subgraph group_pilloit_assistant["PillOit assistant"]
  node_pilloit_assistant_2["PillOit assistant<br/>[PillOit.tsx]"]
  node_copilot_hook["Copilot hook<br/>[useCopilot.ts]"]
  node_voice_input["Voice input<br/>[useVoice.ts]"]
  node_pilloit_service["PillOit service<br/>[pilloit.ts]"]
end

node_driver -->|"opens SlotPilot"| node_app_entry
node_app_entry -->|"frames app"| node_app_shell
node_app_entry -->|"opens discovery"| node_parking_discovery
node_app_entry -->|"opens mobility"| node_mobility_page
node_app_shell -->|"opens assistant"| node_pilloit_assistant_2
node_parking_discovery -->|"filters parking"| node_parking_filters
node_parking_discovery -->|"searches parking"| node_parking_search
node_parking_discovery -->|"reads and saves state"| node_shared_app_store
node_parking_filters -->|"destinations and priorities"| node_parking_inventory
node_route_map -->|"plans route"| node_route_planning
node_route_map --> node_map
node_map --> node_mappls_integration
node_route_planning -->|"reuses route"| node_route_cache
node_navigation -->|"guides navigation"| node_route_guidance
node_navigation -->|"shows street"| node_immersive_street
node_navigation -->|"updates trip"| node_journey_service
node_route_panel -->|"starts trip"| node_journey_service
node_booking_actions -->|"submits request"| node_booking_service
node_booking_actions -->|"starts trip"| node_journey_service
node_booking_page -->|"reads bookings"| node_shared_app_store
node_shared_app_store -->|"transitions"| node_booking_service
node_booking_page -->|"finds alternatives"| node_parking_search
node_d_world -->|"origin and destination"| node_parking_filters
node_road_simulation -->|"uses geometry"| node_road_world
node_immersive_street -->|"animates street"| node_street_actors
node_immersive_street -->|"uses geometry"| node_road_world
node_pilloit_assistant_2 -->|"handles assistant input"| node_copilot_hook
node_copilot_hook -->|"runs PillOit"| node_pilloit_service
node_copilot_hook -->|"captures voice"| node_voice_input
node_copilot_hook -->|"reads context"| node_shared_app_store
node_directions_service -->|"uses"| node_mappls_integration
node_owner_page -->|"uses"| node_shared_app_store

node_app_entry --> node_options
node_options --> node_parking_search
node_parking_search --> node_parking_inventory
node_options -->|"matrix"| node_mappls_integration
node_parking_discovery --> node_route_map
node_parking_discovery --> node_booking_actions
node_d_world --> node_route_panel
node_route_panel --> node_route_map
node_d_world --> node_road_simulation
node_d_world --> node_immersive_street
node_app_entry --> node_navigation
node_navigation --> node_route_planning
node_route_cache --> node_mappls_integration
node_mobility_page -->|"matrix and transit"| node_mappls_integration
node_pilloit_service --> node_directions_service
node_pilloit_service --> node_parking_search
node_pilloit_service --> node_booking_service
node_voice_input -->|"speech synthesis"| speech["Web Speech API"]
speech -->|"recognition"| node_voice_input

classDef toneNeutral fill:#f8fafc,stroke:#334155,stroke-width:1.5px,color:#0f172a
classDef toneBlue fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
classDef toneAmber fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
classDef toneMint fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d
classDef toneRose fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337
classDef toneIndigo fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81
classDef toneTeal fill:#ccfbf1,stroke:#0f766e,stroke-width:1.5px,color:#134e4a
class node_driver,node_app_entry,node_app_shell,node_parking_discovery,node_parking_filters,node_parking_inventory,node_parking_search toneBlue
class node_route_map,node_route_planning,node_directions_service,node_mappls_integration,node_route_cache,node_navigation,node_route_guidance toneAmber
class node_route_panel,node_booking_actions,node_booking_page,node_booking_service,node_journey_service,node_shared_app_store,node_mobility_page,node_owner_page toneMint
class node_d_world,node_road_simulation,node_road_world,node_immersive_street,node_street_actors toneRose
class node_pilloit_assistant_2,node_copilot_hook,node_voice_input,node_pilloit_service toneIndigo
```

</details>

## MapmyIndia and Mappls World

Mappls connects a destination name to coordinates, route times and the path on screen. SlotPilot uses those answers to compare fictional parking options. The [client configuration](src/services/mappls.ts) targets `https://api.mappls.world`.

| Service | Purpose and location | Implementation status |
| --- | --- | --- |
| Mappls World JS SDK | Shared browser client for search, directions, matrix and transit | Integrated with a publishable key |
| Maps GL | Styles, streets, labels, markers and route overlays in Explore, Directions and guidance | Verified in Chromium, including pitched 3D |
| Search and places | Autosuggest near Bengaluru and coordinates for selected results | Verified for UB City, Indiranagar and Shivajinagar |
| Directions | Drive, two-wheeler and walking profiles for previews and guidance | Driving and walking verified. Bike profile wired in. |
| Route Matrix | One origin to multiple parking options in Explore and Planner | Verified. Local estimates remain available on failure. |
| Transit | First itinerary duration in Park & Ride | Previously returned HTTP 200. Origin or key restrictions can cause 403. |
| Immersive | Outdoor terrain, imagery, camera and lighting in World and demo navigation | First picture verified. Detail depends on coverage and WebGL 2. |
| Coverage | SDK layer status in the viewer and separate platform coverage checks | Tested Bengaluru bounds returned `no_data` for detailed scenes. No standalone coverage dashboard. |

See [recorded browser checks](docs/CURRENT_STATE.md#buildathon-verification) for test conditions and coverage bounds. Keep the MAPPLS mark visible at its original size on maps and link standalone results to [© MAPPLS](https://mappls.world).

[MapmyIndia](https://www.mapmyindia.com/) · [Mappls](https://www.mappls.com/) · [Developer portal](https://developers.mappls.world/) · [Builder guide](https://developers.mappls.world/docs/builders)

## Technology stack

Versions below reflect the installed [lockfile](package-lock.json). [package.json](package.json) defines the supported ranges and scripts.

| Area | Implementation |
| --- | --- |
| Frontend | React and React DOM 19.3.1, TypeScript 6.0.3 |
| Styling and icons | CSS, SVG and Lucide React 1.95.0 |
| State and storage | React hooks, `useSyncExternalStore`, hash navigation and `localStorage` under `slotpilot.v2` |
| Maps | `@mapplsworld/sdk` 2.1.0, `@mapplsworld/maps-gl` 1.7.1, `@mapplsworld/immersive` 0.2.0 |
| Street rendering | Three.js 0.188.0, WebGL |
| Pilot | TypeScript intent rules, optional browser LanguageModel, Web Speech recognition and synthesis |
| Build | Vite 8.4.5, React plugin 6.3.1 |
| Checks | Node.js 24.15.0 built-in test runner, ESLint 10.17.0, typescript-eslint 8.77.0 |

## Run SlotPilot locally

Use Git, Node.js 24 and npm 11. A modern WebGL 2 browser is recommended. The local demo requires no database or backend.

```sh
git clone https://github.com/Abh1ck/SlotPilot.git
cd SlotPilot
npm ci
npm run dev
```

Open the local URL printed by Vite. The root opens **Explore Parking**. Select the logo for **Welcome**. On Windows PowerShell, use `npm.cmd` if script execution is restricted.

### Enable Mappls

Without a key, start with the sample inventory, schematic map and local booking flow. To use provider data, obtain a **browser publishable key** through the [Mappls developer portal](https://developers.mappls.world/). Allow your local origin, including the port, and enable the services you plan to use.

1. Copy [.env.example](.env.example) to `.env.local` if the latter does not already exist. In PowerShell, run `if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }`.
2. Set `VITE_MAPPLS_PUBLISHABLE_KEY` in that file. Vite exposes client variables to the browser. Keep server secrets out of the project.
3. Restart Vite after a change. Rebuild before testing production output. Configure the preview origin separately if it differs.
4. Use localhost or HTTPS for microphone and location permissions. Allow them only when testing those features.

### Try the booking flow

Choose **UB City Parking** in Explore, adjust the arrival time and choose **Request parking**. Select **Switch to Owner Mode → Accept → Driver view** before the timer runs out. Choose **Start demo** for playback. Then use **Mark arrived → Start parking**. Try walking and return guidance, end the trip and select **Complete session** to leave a review.

### Build and verify

```sh
npm run lint
npm test
npm run build
npm run preview
```

The build runs TypeScript checks and creates the production bundle. Preview serves that bundle locally. The Node tests cover booking, navigation, Pilot, road geometry and search. Browser permissions, API access and graphics need separate browser checks.

<details>
<summary><strong>Troubleshooting</strong></summary>

- **Schematic map** · Check the key, allowed origin and WebGL support. Restart Vite after editing the environment.
- **No spaces** · Check the stay, vehicle and budget. Search can resolve a place beyond the sample inventory.
- **No transit estimate** · Read the access message and check the allowed origin and transit entitlement. The comparison cards remain simulated.
- **Sparse 3D or slow rendering** · Try Low quality, Street simulation or the 2D map. The SDK and 3D bundles can trigger Vite’s large chunk warning.
- **No voice** · Try a browser with speech support, grant microphone access or continue by typing.

</details>

## Project structure

<details>
<summary><strong>Source guide and supporting documents</strong></summary>

```text
SlotPilot/
├── docs/
│   ├── architecture/     GitDiagram export, Mermaid sources and stack badges
│   └── screenshots/      Browser captures
├── public/favicon.svg    SlotPilot pin
├── src/
│   ├── main.tsx          React entry point
│   ├── App.tsx           Screen selection and shared trip query
│   ├── layouts/          Shell and navigation
│   ├── pages/            Explore, Directions, World, Mobility, Owner,
│   │                     Booking, Account and Community
│   ├── components/       PillOit, ImmersiveStreet, RoadSimulator and actors
│   ├── features/         RouteMap, Navigation, filters and booking actions
│   ├── hooks/            Map, routes, guidance, voice and conversation
│   ├── data/             Sample Bengaluru parking inventory
│   ├── services/         Mappls, route cache, bookings, trips and local store
│   ├── utils/            Scoring, schedules, language rules and road geometry
│   ├── styles/           Page and feature CSS
│   └── types/            Shared TypeScript definitions
├── tests/                Node test suites
├── .env.example          Empty publishable key template
├── package.json          Scripts and dependencies
└── vite.config.ts        Development and build configuration
```

[Demo guide](docs/DEMO_GUIDE.md) · [Navigation notes](docs/NAVIGATION_ARCHITECTURE.md) · [Buildathon findings](docs/CURRENT_STATE.md) · [Project plan](docs/PROJECT_PLAN.md) · [Pitch](docs/PITCH.md) · [Next steps](docs/NEXT_STEPS.md)

These documents record earlier project stages. Use the current source and the setup above when following the walkthrough.

</details>

## Current status and limitations

| Area | What to expect |
| --- | --- |
| Verified locally | Clean dependency install, build, lint and 32 Node tests. Chromium exercised map rendering, driving and walking routes, local owner approval and emulated GPS guidance. |
| Browser prototype | Driver profiles, garage, ratings, saved spaces and booking history persist locally. Clearing site storage removes them. |
| Simulated | Occupancy, demand, prices, parking supply, owner identities and decisions, bookings and moving street actors. Approval requires a person switching roles locally. |
| Access dependent | Maps, remote search, routing, matrix, transit and immersive layers need appropriate Mappls access. Detailed Bengaluru scenes remain coverage dependent. |
| Under evaluation | Physical GPS guidance, voice recognition across devices, multilingual requests and performance on low-end graphics hardware. |
| Outside the prototype | Owner verification, cross-user reservations, sensor feeds, payments and payouts. |

## Roadmap

Development continues beyond Mappls World Builder Night. These are possible next steps.

- **Validate in Bengaluru** with field navigation trials, measured occupancy, IoT parking sensors and demand forecasts.
- **Connect drivers and owners** through verified listings, a scalable booking backend, concurrency controls and secure digital payments.
- **Extend access** with a mobile app, better multilingual voice conversations, richer Pilot assistance and smart city integrations.

## Acknowledgements and developer

Thank you to **MapmyIndia**, **Mappls World**, the **Mappls World Builder Night organisers** in Bengaluru and the developer community for the tools, event and shared knowledge behind this prototype.

**Abhishek Kumar** · Team **Index Zero** · [GitHub](https://github.com/Abh1ck) · [LinkedIn announcement](https://lnkd.in/p/dgyFwXEd) · [Detailed prototype video](https://drive.google.com/file/d/1a1Ff_tQywS1-NcQPF8RYs4ANBPCylr8K/view?usp=sharing)

Explore [Abhishek’s portfolio](https://abhishekku.vercel.app/) for project details and future development updates.

---

**Built with curiosity. Driven by innovation. More roads to explore.**

**SlotPilot — Predict. Navigate. Park Smarter.**
