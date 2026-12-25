import { useSyncExternalStore } from 'react'
import type { Parking, Query } from '../types'
import type { Mode } from '../hooks/useRoutes'
import type { Booking } from './booking'
import { change } from './store'
export type Trip = { p: Parking; q: Query; mode: Mode; demo: boolean; booking?: Booking }
let current: Trip | null = null
let pitch = false
const listeners = new Set<() => void>()
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
function notify() {
  listeners.forEach((fn) => fn())
}
export function useJourney() {
  return useSyncExternalStore(subscribe, () => current)
}
export function usePitch() {
  return useSyncExternalStore(subscribe, () => pitch)
}
export function setPitch(value: boolean) {
  pitch = value
  notify()
}
export function startTrip(trip: Trip) {
  if (current || (!trip.demo && !trip.booking)) return
  if (
    trip.booking &&
    (trip.mode === 'drive'
      ? !['Accepted', 'Navigating'].includes(trip.booking.state)
      : trip.booking.state !== 'Parking active')
  )
    return
  if (trip.booking && trip.mode === 'drive' && trip.booking.state === 'Accepted')
    change(trip.booking.id, 'Navigating')
  if (!trip.demo && trip.mode === 'drive') pitch = true
  current = trip
  notify()
}
export function endTrip(arrived = false) {
  const b = current?.booking
  if (b && current?.mode === 'drive') change(b.id, arrived ? 'Arrived' : 'Accepted')
  current = null
  notify()
  if (b) location.hash = 'booking'
}
export function clearTrip() {
  current = null
  notify()
}
