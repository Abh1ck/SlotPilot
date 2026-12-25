import { destinations, parking } from '../data/parking.ts'
import type { Parking, Query } from '../types/index.ts'
// Illustrative demand at arrival. Keep the inventory and booking snapshots unchanged.
export function free(p: Parking, arrival?: string) {
  const hour = Number(arrival?.slice(11, 13))
  const peak = (hour >= 8 && hour < 11) || (hour >= 17 && hour < 20)
  const spare = Math.max(0, p.capacity - p.occupied)
  return peak ? Math.floor(spare * 0.8) : spare
}
export function nearbyLot(q: Query, p: Parking) {
  if (!q.target) return !p.id.startsWith('area-')
  const metres = Math.hypot(
    (q.target.lat - p.location.lat) * 111195,
    (q.target.lng - p.location.lng) * 108300,
  )
  return metres <= 2000
}
export function results(q: Query, inventory = parking, times: Record<string, number> = {}) {
  const place = destinations.find((d) => d.name === q.destination)
  if ((!place && !q.target) || !q.arrival) return []
  const [h, m] = q.arrival.slice(11).split(':').map(Number)
  const start = h + m / 60
  const score = (p: Parking) => {
    switch (q.priority) {
      case 'Lowest cost':
        return p.rate
      case 'Shortest walk':
        return p.walk
      case 'Most spaces':
        return -free(p, q.arrival)
      default:
        return p.walk + p.drive / 2 + p.rate / 10
    }
  }
  return inventory
    .filter(
      (p) =>
        nearbyLot(q, p) &&
        p.vehicles.includes(q.vehicle) &&
        p.rate * q.duration <= q.budget &&
        free(p, q.arrival) >= q.minimum &&
        (p.hours[1] - p.hours[0] === 24 ||
          (start >= p.hours[0] && start + q.duration <= p.hours[1])),
    )
    .map((p) => ({
      ...p,
      drive:
        times[p.id] ??
        (q.origin
          ? Math.max(
              2,
              Math.round(
                Math.hypot(q.origin.lat - p.location.lat, q.origin.lng - p.location.lng) * 410,
              ),
            )
          : p.drive),
      walk: q.target
        ? Math.max(
            1,
            Math.round(
              Math.hypot(
                (q.target.lat - p.location.lat) * 1390,
                (q.target.lng - p.location.lng) * 1350,
              ),
            ),
          )
        : !place || place === destinations[0]
          ? p.walk
          : Math.max(1, Math.round(Math.hypot(place.x - p.x, place.y - p.y) / 3)),
    }))
    .sort((a, b) => score(a) - score(b))
}
export function initialQuery(): Query {
  const arrival = new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 16) // IST plus 30 minutes
  return {
    arrival,
    origin: undefined,
    target: undefined,
    vehicleId: undefined,
    destination: destinations[0].name,
    duration: 2,
    vehicle: 'Car',
    priority: 'Best match',
    minimum: 1,
    budget: 300,
  }
}
