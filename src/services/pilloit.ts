import { parkingReply } from './parkingReply'
import { command } from '../utils/copilotCommands'
import { directions, routeSummary, type Directions } from './directions'
import { assistantIntent, routeAnswer } from './driverAssistant'
import { active as isBookingActive, bookedQuery, request } from './booking'
import { startTrip } from './journey'
import { save, useStore } from './store'
import { parseQuery, rankCards } from '../utils/pilloitNlu'
import { arrivalValid } from '../utils/schedule'
import { initialQuery, results, free as available } from '../utils/search'
import type { Parking, Query } from '../types'

export type PillOitCard = {
  id: string
  name: string
  type: string
  rate: number
  total: number
  available: number
  distanceM: number
  query: Query
  walkM: number
  measured: boolean
}

export type PillOitPending = {
  type: 'book'
  parking: Parking
  query: Query
  total: number
}

export type PillOitReply = {
  plan?: Query
  lotId?: string
  directions?: Directions
  reveal?: boolean
  text: string
  cards?: PillOitCard[]
  pending?: PillOitPending
  startingTrip?: boolean
  canNavigate?: boolean
  navigateTo?: string
}

type StoreSnapshot = ReturnType<typeof useStore>

export async function runPillOit(
  input: string,
  pending: PillOitPending | null,
  lastCards: PillOitCard[],
  store: StoreSnapshot,
  driving = false,
  query = initialQuery(),
  preview?: Directions,
): Promise<PillOitReply> {
  const action = command(input)
  if (action && !driving) {
    if ('page' in action)
      return { text: 'Opening ' + action.title + '.', navigateTo: '#' + action.page, reveal: true }
    try {
      const trip = await directions(action, query, store.profile.location)
      const plan = {
        ...query,
        origin: trip.from,
        target: { lat: trip.to.lat, lng: trip.to.lng },
        destination: trip.to.name,
      }
      return {
        text: routeSummary(trip),
        navigateTo: '#directions',
        reveal: true,
        plan,
        directions: trip,
        cards: [],
      }
    } catch (error) {
      const code = error instanceof Error ? error.message : ''
      if (code === 'gps')
        return {
          text: 'I could not get your current location. Allow location access or name a starting point, for example, from Jayanagar to UB City.',
        }
      if (code === 'place')
        return {
          text: 'I couldn’t match that Bengaluru location. Try a nearby landmark or a more specific address.',
        }
      return { text: 'Mappls could not load this route. Check the locations and try again.' }
    }
  }
  if (action && driving && !('page' in action) && !action.to && !action.from)
    return { text: routeAnswer(), reveal: true }
  if (action && driving)
    return {
      text: 'Your current navigation is still active. End it before opening another page or route.',
    }
  const parsed = parseQuery(input)
  const intent = parsed.intent === 'unknown' ? await assistantIntent(input) : parsed.intent
  if (intent === 'cancel') return { text: 'No new request sent.' }
  if (intent === 'route')
    return { text: !driving && preview ? routeSummary(preview) : routeAnswer() }
  if (parsed.intent === 'unknown' && intent === 'help')
    return {
      text: 'I didn’t catch the action. Say “open” followed by a section name, or “guide me to” followed by a place.',
    }
  if (intent === 'help')
    return {
      text: 'Try “Guide me to Lalbagh”, “Whitefield to MG Road”, “Open my vehicles” or “Find parking near HSR Layout”.',
    }
  if (intent === 'options') {
    const options = rankCards(input, lastCards)
    const best = options[0]
    if (best && /cheapest|lowest price|cheaper|shortest walk|closest|least walking/i.test(input)) {
      const byWalk = /shortest walk|closest|least walking/i.test(input)
      return {
        text: byWalk
          ? `${best.name} has the shortest ${options.every((c) => c.measured) ? '' : 'estimated '}walk of these options, about ${Math.round(best.walkM)} metres.`
          : `${best.name} costs the least at ₹${best.total} for ${best.query.duration} hr.`,
        cards: options,
      }
    }
    return {
      text: options.length
        ? options
            .map(
              (c, i) => `${i + 1}. ${c.name}, ₹${c.total}, about ${Math.round(c.walkM)} m on foot`,
            )
            .join('. ')
        : 'Search for parking first.',
      cards: options,
    }
  }
  if (driving && intent !== 'status')
    return {
      text: 'Navigation is active. Ask for the next turn, arrival time or booking status. End navigation to plan another trip.',
    }
  if (intent === 'confirm' && !pending) return { text: 'There is no parking request to confirm.' }
  const vehicle = store.garage.find((v) => v.id === store.profile.defaultId) ?? store.garage[0]

  if (intent === 'confirm' && pending) {
    const lot = store.lots.find((l) => l.id === pending.parking.id)
    if (
      !lot ||
      store.bookings.some(isBookingActive) ||
      vehicle.id !== pending.query.vehicleId ||
      !arrivalValid(pending.query.arrival) ||
      !results(pending.query, [lot]).length ||
      lot.rate * pending.query.duration !== pending.total
    )
      return { text: 'Booking unavailable. Check your active booking or refresh the search.' }
    const booking = request(store.bookings, {
      p: lot,
      q: {
        ...pending.query,
        origin: pending.query.origin?.name === 'My location' ? undefined : pending.query.origin,
      },
      vehicle,
      driver: store.profile.name,
      seconds: store.profile.seconds,
    })
    if (!save({ bookings: [booking, ...store.bookings] }))
      return { text: 'Could not save this booking.' }
    return {
      text: `Demo parking request sent for ${pending.parking.name} (${booking.id}). Waiting for Owner Mode acceptance. Private contact details stay hidden until accepted.`,
      navigateTo: '#booking',
    }
  }

  if (intent === 'status') {
    const current = store.bookings.find(isBookingActive)
    if (!current) return { text: 'You have no active parking request or booking right now.' }
    return {
      text: `Active booking ${current.id} at ${current.p.name}: ${current.state}. Total: ₹${current.p.rate * current.q.duration}.`,
      canNavigate: current.state === 'Accepted' || current.state === 'Navigating',
      navigateTo: driving ? undefined : '#booking',
    }
  }

  if (intent === 'navigate') {
    const current = store.bookings.find(isBookingActive)
    if (!current || (current.state !== 'Accepted' && current.state !== 'Navigating')) {
      return { text: 'Navigation is available once a booking is accepted by the owner.' }
    }
    startTrip({
      p: current.p,
      q: bookedQuery(current),
      mode: 'drive',
      booking: current,
      demo: /demo/i.test(input),
    })
    return {
      startingTrip: true,
      text: `Starting ${/demo/i.test(input) ? 'demo' : 'GPS'} navigation to ${current.p.name}.`,
      navigateTo: '#booking',
    }
  }

  if (intent === 'park_ride') {
    return { text: 'Opening Park & Ride comparison with Mappls transit.', navigateTo: '#ride' }
  }

  if (intent === 'insights') {
    const totalCap = store.lots.reduce((s, l) => s + l.capacity, 0)
    const free = store.lots.reduce((s, l) => s + available(l), 0)
    return {
      text: `Simulated Bengaluru Urban Insights: ${totalCap} total spaces across ${store.lots.length} lots, with ~${free} spaces currently free.`,
      navigateTo: '#insights',
    }
  }

  if (intent === 'book_best') {
    const top = rankCards(input, lastCards)[
      /second|option 2|दूसरा/i.test(input) ? 1 : /third|option 3|तीसरा/i.test(input) ? 2 : 0
    ]
    const lot = top ? store.lots.find((l) => l.id === top.id) : undefined
    if (!lot || !top) {
      return {
        text: 'Tell me your destination first (e.g., "UB City jana hai, 2 hours ke liye parking chahiye under 100 rupees").',
      }
    }
    const q = top.query
    return {
      text: `Confirm demo booking for ${lot.name}? Estimated total: ₹${top.total} for ${q.duration} hr (${vehicle.nickname}).`,
      pending: { type: 'book', parking: lot, query: q, total: top.total },
    }
  }

  return parkingReply(parsed, lastCards, query, vehicle, store.lots)
}
