import { useSyncExternalStore } from 'react'
import { parking, areaLots } from '../data/parking'
import { profile, garage } from './profile'
import { active, transition, type Booking, type State } from './booking'
import type { Review } from './reviews'
const key = 'slotpilot.v2'
const initial = {
  profile,
  garage,
  lots: [...parking, ...areaLots],
  bookings: [] as Booking[],
  reviews: [] as Review[],
  saved: [] as string[],
}
type Store = typeof initial
function read(): Store {
  try {
    const saved = localStorage.getItem(key)
    if (saved) {
      const stored: Store = JSON.parse(saved)
      const ids = new Set(stored.lots.map((l) => l.id))
      return { ...stored, lots: [...stored.lots, ...areaLots.filter((l) => !ids.has(l.id))] }
    }
    const legacy = JSON.parse(localStorage.getItem('slotpilot.defaults') || 'null')
    if (legacy && garage.some((v) => v.id === legacy.vehicle))
      return {
        ...initial,
        profile: {
          ...profile,
          defaultId: legacy.vehicle,
          budget: legacy.budget,
          priority: legacy.priority,
        },
      }
  } catch {
    return initial
  }
  return initial
}
let data = read()
const listeners = new Set<() => void>()
function refresh() {
  data = read()
  listeners.forEach((fn) => fn())
}
window.addEventListener('storage', refresh)
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function useStore() {
  return useSyncExternalStore(subscribe, () => data)
}
export function save(patch: Partial<Store>) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...data, ...patch }))
  } catch {
    alert('Could not save. Check browser storage or use a smaller photo.')
    return false
  }
  data = { ...data, ...patch }
  listeners.forEach((fn) => fn())
  return true
}
export function change(id: string, state: State) {
  const b = data.bookings.find((i) => i.id === id)
  if (!b || !active(b)) return
  save({ bookings: data.bookings.map((i) => (i === b ? transition(b, state) : i)) })
}
export function expire() {
  const pending = data.bookings.find((b) => b.state === 'Request pending')
  if (pending && Date.now() >= pending.expires) change(pending.id, 'Expired')
}
expire()
setInterval(expire, 1000)
