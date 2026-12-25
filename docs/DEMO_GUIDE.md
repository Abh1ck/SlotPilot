# SlotPilot Demo Guide

This guide walks through the end-to-end Buildathon demonstration on `http://localhost:5173`.

## 1. Parking Discovery (`#explore`)
1. Open `http://localhost:5173` (Explore Parking).
2. Confirm the Mappls map renders with `© MAPPLS` attribution at the bottom-left.
3. Select **UB City Parking** from the results or map markers.
4. Click **View details**, choose **+30 min**, **2 hr** duration, and a compatible vehicle (e.g., `Demo Car · Car`).
5. Click **Request parking**.

## 2. Owner Acceptance (`#shared` → `#booking`)
1. Switch to **Owner Mode** (`#shared`).
2. Under **Incoming requests**, click **Accept**.
3. Return to **Driver view** (`#booking`).
4. Confirm the booking status is **Accepted** and owner contact details (`Demo host UB`, phone, slot, entrance) are now revealed.

## 3. 2D & 3D Driving Navigation (`#booking` / `#world`)
1. Click **Start demo** to launch simulated driving along the Mappls route.
2. Switch between **2D** and **3D** using the perspective toggle.
3. Observe the 3D-tilted car model (`.navActor.car`) moving along the route with camera-follow, remaining distance, ETA (IST), maneuver instructions, and speed.
4. Test **Pause**, **Resume**, **Traffic on/off**, playback speed (`1×`–`32×`), and **Reset**.
5. Click **End demo** to return to `#booking`.

## 4. Walking Navigation & Return to Vehicle
1. Click **Mark arrived**, then **Start parking**.
2. Click **Start walking demo** to navigate on foot from the parking space to **UB City**.
3. Observe the pedestrian avatar (`.navActor.pedestrian`) moving along the walking route.
4. End the walking demo, optionally test **Return demo**, and click **Complete session** to unlock post-session reviews.

## 5. Shared Parking, Park & Ride, and Urban Insights
- **Shared Parking (`#shared`)**: Create or edit a residential listing and toggle availability.
- **Park & Ride (`#ride`)**: Compare direct driving against Mappls transit itineraries.
- **Urban Insights (`#insights`)**: View simulated Bengaluru supply, demand, and shared-parking impact.
