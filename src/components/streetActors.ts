import type { Figure, ImmersiveView } from '@mapplsworld/immersive'
import type { Point } from '../types'
import type { TrafficDensity } from './RoadSimulator'
import { client } from '../services/mappls'
import { reserveSpace, streetPose } from '../utils/roadWorld'

type Pose = (m: number, offset?: number) => ReturnType<typeof streetPose>
type Frame = {
  now: number
  elapsed: number
  span: number
  d: number
  pose: Pose
  main: ReturnType<Pose>
  state: { walking: boolean; traffic: TrafficDensity }
}
export function streetActors(
  v: ImmersiveView,
  origin: Point,
  preview: boolean,
  length: number,
  signal: AbortSignal,
) {
  let stopAnchor: Point | undefined
  let stations: { id: string; name: string; location: Point }[] = []
  const signs = new Set<string>()
  let query = 0
  function nearby(location: Point) {
    if (!client) return
    if (
      stopAnchor &&
      Math.hypot(stopAnchor.lat - location.lat, stopAnchor.lng - location.lng) < 0.006
    )
      return
    stopAnchor = location
    const request = ++query
    client.transit
      .stopsNearby({ near: location, radius: 1200, limit: 50 }, { signal })
      .then(({ items }) => {
        if (signal.aborted || request !== query) return
        stations = items
          .filter((s) => s.modes.includes('metro') || s.modes.includes('rail'))
          .slice(0, 5)
      })
      .catch(() => {
        /* Rail lines remain available without station data. */
      })
  }
  nearby(origin)
  const cars = new Set<string>()

  let stopCheck = -Infinity
  return function update({ now, elapsed, span, d, pose, main, state }: Frame) {
    const figures: Figure[] = []
    if (state.walking) figures.push({ id: 'walker', ...main, tone: 2 })

    const occupied: Parameters<typeof reserveSpace>[0] = []
    function fits(position: Point, radius: number, pixels: number) {
      const screen = v.worldToScreen(position)
      return reserveSpace(occupied, { position, radius, pixels, screen })
    }
    fits(main.position, state.walking ? 1 : 2.8, 46)
    if (now - stopCheck > 3000) {
      nearby(main.position)
      stopCheck = now
    }
    const visibleSigns = new Set<string>()
    for (const stop of stations) {
      const id = 'station-' + stop.id
      if (!v.worldToScreen(stop.location).visible || !fits(stop.location, 5, 54)) continue
      visibleSigns.add(id)
      if (!signs.has(id)) {
        v.addMarker({
          id,
          kind: 'stop',
          icon: 'metro',
          position: stop.location,
          title: stop.name,
          color: '#7b41b6',
        })
        signs.add(id)
      }
    }
    for (const id of signs)
      if (!visibleSigns.has(id)) {
        v.removeMarker(id)
        signs.delete(id)
      }
    const n = { off: 0, low: 2, medium: 4, high: 7 }[state.traffic]
    const kinds = [
      'vehicle.auto',
      'vehicle.motorcycle',
      'vehicle.sedan',
      'vehicle.auto',
      'vehicle.motorcycle',
      'vehicle.sedan',
      'vehicle.truck',
    ] as const
    const visibleCars = new Set<string>()
    for (let i = 0; i < n; i++) {
      // Oncoming traffic travels independently of the demo car. Recycle beyond the camera.
      const cycle = (elapsed * 7 + (i * span) / n) % span
      const at = preview ? length - cycle : Math.ceil((d + cycle - 9) / span) * span - cycle
      if (at < 0 || at > length) continue
      const other = pose(at, state.walking ? 5.5 : 3.6)
      if (!fits(other.position, 2.6, 22)) continue
      const id = 'traffic' + i
      visibleCars.add(id)
      cars.add(id)
      v.setGameVehicle({
        id,
        kind: kinds[i],
        position: other.position,
        heading: (other.heading + 180) % 360,
      })
    }
    for (const id of cars)
      if (!visibleCars.has(id)) {
        v.removeGameVehicle(id)
        cars.delete(id)
      }
    if (state.traffic !== 'off') {
      for (let i = 0; i < 5; i++) {
        const direction = i % 2 ? 1 : -1
        const offset =
          (((elapsed * (1.2 + i * 0.07) * direction + 11 + i * 17) % span) + span) % span
        const at = preview
          ? length - span + offset
          : Math.ceil((d - offset - 6) / span) * span + offset
        if (at < 0 || at > length) continue
        const person = pose(at, state.walking ? (i % 2 ? 1.8 : -1.8) : i % 2 ? 6.7 : -5.6)
        if (fits(person.position, 0.85, 20))
          figures.push({
            id: 'person' + i,
            ...person,
            heading: (person.heading + (direction === 1 ? 0 : 180)) % 360,
            tone: (i * 3 + 1) % 8,
          })
      }
    }
    v.setFigures(figures)
  }
}
