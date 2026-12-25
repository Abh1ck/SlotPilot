import type { PillOitCard, PillOitReply } from './pilloit'
import type { Parking, Query } from '../types'
import type { Vehicle } from './vehicles'
import type { parseQuery } from '../utils/pilloitNlu'
import { center } from './mappls'
import { walkForCard } from './routeCache'
import { locate } from './directions'
import { istNow } from '../utils/schedule'
import { initialQuery, results, free as available } from '../utils/search'

async function parkingCard(r: Parking, q: Query): Promise<PillOitCard> {
  const walk = await walkForCard(q, r)
  return {
    id: r.id,
    name: r.name,
    type: r.category,
    rate: r.rate,
    query: q,
    total: r.rate * q.duration,
    available: available(r, q.arrival),
    distanceM: r.drive * 300,
    walkM: walk?.meters ?? r.walk * 75,
    measured: !!walk,
  }
}
export async function parkingReply(
  parsed: ReturnType<typeof parseQuery>,
  lastCards: PillOitCard[],
  query: Query,
  vehicle: Vehicle,
  lots: Parking[],
): Promise<PillOitReply> {
  // Search / Recommend
  const prior = lastCards[0]?.query
  const destName = parsed.destination ?? query.destination
  let matched = false
  let destPoint = { ...center, name: destName }
  try {
    destPoint = await locate(destName)
    matched = true
  } catch {
    // Only UB City has a known offline point.
  }

  if (!matched && !/ub city/i.test(destName))
    return {
      text: 'Mappls could not locate that destination. Try again with a nearby landmark.',
      cards: [],
    }
  const base = initialQuery()
  const q: Query = {
    ...base,
    origin: query.origin,
    destination: destPoint.name,
    target: { lat: destPoint.lat, lng: destPoint.lng },
    arrival: istNow(30),
    duration: parsed.duration ?? prior?.duration ?? 2,
    budget: parsed.budget ?? prior?.budget ?? 100,
    vehicle: vehicle.type,
    vehicleId: vehicle.id,
  }

  const matches = results(q, lots)
  if (!matches.length) {
    return {
      cards: [],
      plan: q,
      navigateTo: '#explore',
      text: `No matching demo lots within two kilometres of ${destName} for this budget and time. Say "show the map" to see directions.`,
    }
  }

  const cards = await Promise.all(matches.slice(0, 3).map((r) => parkingCard(r, q)))

  return {
    plan: q,
    lotId: cards[0].id,
    navigateTo: '#explore',
    text: `${matched ? '' : 'Using the saved UB City location. '}I found ${matches.length} demo ${matches.length === 1 ? 'lot' : 'lots'} near ${q.destination} for ${q.duration} hr within ₹${q.budget} (${vehicle.nickname}). My pick is ${cards[0].name} for ₹${cards[0].total}. Say “book the best one” or choose below.`,
    cards,
  }
}
