import type { Parking, Query } from '../types/index.ts'
import type { Vehicle } from './vehicles.ts'
export type State =
  | 'Available'
  | 'Request pending'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'
  | 'Cancelled'
  | 'Navigating'
  | 'Arrived'
  | 'Parking active'
  | 'Completed'
const next: Record<State, State[]> = {
  Available: ['Request pending'],
  'Request pending': ['Accepted', 'Rejected', 'Expired', 'Cancelled'],
  Accepted: ['Navigating', 'Cancelled'],
  Navigating: ['Accepted', 'Arrived', 'Cancelled'],
  Arrived: ['Parking active', 'Cancelled'],
  'Parking active': ['Completed'],
  Completed: [],
  Cancelled: [],
  Rejected: [],
  Expired: [],
}
export type Booking = {
  id: string
  state: State
  p: Parking
  q: Query
  driver: string
  vehicle: Vehicle
  expires: number
  seconds: number
}
export const active = (b: Booking) => b.state !== 'Available' && next[b.state].length > 0
export const confirmed = (b: Booking) =>
  ['Accepted', 'Navigating', 'Arrived', 'Parking active'].includes(b.state)
export function transition(b: Booking, state: State, now = Date.now()): Booking {
  if (!next[b.state].includes(state)) throw Error('Invalid booking transition')
  if (b.state === 'Request pending') {
    if (now >= b.expires) return { ...b, state: 'Expired' }
    if (state === 'Expired') throw Error('Still pending')
  }
  return { ...b, state }
}
export function request(
  bookings: Booking[],
  draft: Omit<Booking, 'id' | 'state' | 'expires'>,
  now = Date.now(),
) {
  if (
    bookings.some(active) ||
    draft.vehicle.type !== draft.q.vehicle ||
    !draft.p.vehicles.includes(draft.vehicle.type)
  )
    throw Error('Unavailable')
  return transition(
    {
      ...draft,
      id: 'SP-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      state: 'Available',
      expires: now + draft.seconds * 1000,
    },
    'Request pending',
    now,
  )
}

export function bookedQuery(b: Booking, origin?: Query['origin']): Query {
  return b.q.origin || origin?.name !== 'My location' ? b.q : { ...b.q, origin }
}
