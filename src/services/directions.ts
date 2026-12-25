import { center, origins, route, suggest, target } from './mappls'
import type { Query, Point } from '../types'
import type { RouteRequest } from '../utils/copilotCommands'
type Place = Point & { name: string }
export type Directions = {
  from: Place
  to: Place
  walk: boolean
  leg: Awaited<ReturnType<typeof route>>
}
export type AssistantControls = {
  query: Query
  preview?: Directions
  plan: (query: Query, id?: string, directions?: Directions) => void
}
export async function locate(name: string): Promise<Place> {
  const key = name
    .trim()
    .replace(/^(?:the )?bangalore (?!palace)/i, '')
    .replace(/\s+(?:bangalore|bengaluru)$/i, '')
  const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '')
  const nearby = (p: Place) => Math.hypot(p.lat - center.lat, p.lng - center.lng) < 0.62
  if (normal(key).length < 2) throw new Error('place')
  const signal = AbortSignal.timeout(10000)
  for (const query of [key, key + ', Bengaluru']) {
    const hits = (await suggest(query, signal)).filter(nearby)
    const exact = hits.find((p) => normal(p.name) === normal(key))
    if (exact) return exact
    const match = hits.find((p) => normal(p.name).includes(normal(key)))
    if (match) return match
    const words = normal(key)
    const similar = hits.find(
      (p) => words.length > 4 && normal(p.name).length >= 5 && words.includes(normal(p.name)),
    )
    if (similar) return similar
    if (query !== key && hits.length && /\P{ASCII}/u.test(key)) return hits[0]
  }
  throw new Error('place')
}
export function here(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('gps'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ name: 'My location', lat: coords.latitude, lng: coords.longitude }),
      () => reject(new Error('gps')),
      { timeout: 9000, maximumAge: 30000, enableHighAccuracy: true },
    )
  })
}
export async function directions(
  request: RouteRequest,
  q: Query,
  allowLocation: boolean,
): Promise<Directions> {
  const live = /^(?:here|my location|current location|my current location|my place|यहीं)$/i.test(
    request.from ?? '',
  )
  const from =
    live ||
    (!request.from && q.origin?.name === 'My location') ||
    (!request.from && !q.origin && allowLocation)
      ? await here()
      : request.from
        ? await locate(request.from)
        : (q.origin ?? origins[0])
  const to = request.to ? await locate(request.to) : { ...target(q), name: q.destination }
  const leg = await route(
    { lat: from.lat, lng: from.lng },
    { lat: to.lat, lng: to.lng },
    request.walk ? 'walk' : 'car',
    AbortSignal.timeout(12000),
  )
  return { from, to, walk: request.walk, leg }
}
export function routeSummary({ from, to, walk, leg }: Directions) {
  const distance =
    leg.meters < 1000
      ? Math.round(leg.meters) + ' metres'
      : (leg.meters / 1000).toFixed(1) + ' kilometres'
  return (
    (walk ? 'Walking' : 'Driving') +
    ' from ' +
    from.name +
    ' to ' +
    to.name +
    '. ' +
    distance +
    ', about ' +
    leg.minutes +
    ' minutes.'
  )
}
