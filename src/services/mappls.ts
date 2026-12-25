import { MapplsClient, MapplsError, decodePolyline } from '@mapplsworld/sdk'
import type { Parking, Point, Query } from '../types'
import { destinations } from '../data/parking'
const key = import.meta.env.VITE_MAPPLS_PUBLISHABLE_KEY as string | undefined
export const apiKey = key?.startsWith('mpk_') ? key : ''
export const baseUrl = 'https://api.mappls.world'
export const client = apiKey ? new MapplsClient({ apiKey, baseUrl }) : null
export const setup =
  'Demo map · Set VITE_MAPPLS_PUBLISHABLE_KEY in .env.local and restart Vite for Mappls.'
export const origins = [
  { name: 'Shivajinagar', lat: 12.985, lng: 77.605 },
  { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
]
export const center = { lat: 12.9719, lng: 77.5965 }
export function target(q: Query) {
  return (
    q.target ??
    [
      center,
      { lat: 12.976, lng: 77.592 },
      { lat: 12.9756, lng: 77.6067 },
      { lat: 12.966, lng: 77.594 },
    ][destinations.findIndex((d) => d.name === q.destination)] ??
    center
  )
}
export function publicPoint(p: Parking, confirmed = false) {
  return p.category === 'Residential' && !confirmed
    ? { lat: +p.location.lat.toFixed(2), lng: +p.location.lng.toFixed(2) }
    : p.location
}
export async function suggest(q: string, signal: AbortSignal) {
  if (!client) return []
  const { items } = await client.search.autosuggest({ q, near: center, limit: 5 }, { signal })
  return items.flatMap((item) =>
    item.type === 'place' ? [{ name: item.place.name, ...item.place.location }] : [],
  )
}
export async function route(
  origin: Point,
  destination: Point,
  profile: 'car' | 'walk' | 'bike',
  signal: AbortSignal,
) {
  if (!client) throw Error('Offline')
  const { routes } = await client.routes.directions({ origin, destination, profile }, { signal })
  const r = routes[0]
  if (!r?.geometry) throw Error('No route')
  return {
    raw: r,
    path: decodePolyline(r.geometry),
    minutes: Math.ceil(r.durationS / 60),
    meters: r.distanceM,
  }
}
export const matrix = (
  origin: Point,
  items: Parking[],
  profile: 'bike' | 'car' = 'car',
  signal?: AbortSignal,
) =>
  client?.routes.matrix(
    {
      origins: [{ lat: origin.lat, lng: origin.lng }],
      destinations: items.map((p) => publicPoint(p)),
      profile,
    },
    { signal },
  )
export async function transit() {
  try {
    const response = await client?.transit.plan({
      origin: { lat: origins[1].lat, lng: origins[1].lng },
      destination: center,
    })
    const plan = response?.itineraries[0]
    return plan
      ? 'Mappls · ' + Math.ceil(plan.durationS / 60) + ' min by transit (estimated)'
      : 'No Mappls itinerary available.'
  } catch (error) {
    if (MapplsError.is(error) && error.status === 403) {
      if (/not allowed for this origin/i.test(error.message))
        return 'Transit access denied for this website (403).'
      if (/not enabled for the .transit. API/i.test(error.message))
        return 'Transit API is disabled for this key (403).'
      return 'Mappls denied transit access (403).'
    }
    return 'Mappls transit is unavailable.'
  }
}
