import { route, publicPoint, target, origins, client } from './mappls'
import type { Parking, Query } from '../types'
export type Leg = Awaited<ReturnType<typeof route>>
export type Mode = 'drive' | 'walk' | 'return'
export function endpoints(q: Query, p: Parking, confirmed: boolean, mode: Mode) {
  const start = q.origin ?? origins[0],
    lot = publicPoint(p, confirmed),
    end = target(q)
  const from = mode === 'drive' ? start : mode === 'walk' ? lot : end
  const to = mode === 'walk' ? end : lot
  const profile = mode !== 'drive' ? 'walk' : q.vehicle === 'Two-wheeler' ? 'bike' : 'car'
  return { from: { lat: from.lat, lng: from.lng }, to, profile } as const
}
type Entry = { leg: Leg | null; at: number }
const cache = new Map<string, Entry>()
const pending = new Map<string, { controller: AbortController; users: number }>()
const listeners = new Set<() => void>()
export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function load(key: string) {
  const last = cache.get(key)
  if (last && Date.now() - last.at < (last.leg ? 300000 : 10000)) return
  let task = pending.get(key)
  if (!task) {
    const controller = new AbortController()
    task = { controller, users: 0 }
    pending.set(key, task)
    const [a, b, c, d, profile] = JSON.parse(key)
    const finish = (leg: Leg | null) => {
      if (controller.signal.aborted) return
      pending.delete(key)
      cache.set(key, { leg, at: Date.now() })
      if (cache.size > 100) cache.delete(cache.keys().next().value!)
      listeners.forEach((fn) => fn())
    }
    route({ lat: a, lng: b }, { lat: c, lng: d }, profile, controller.signal).then(finish, () =>
      finish(null),
    )
  }
  task.users++
  return () => {
    if (--task.users === 0)
      queueMicrotask(() => {
        if (!task.users && pending.get(key) === task) {
          pending.delete(key)
          task.controller.abort()
        }
      })
  }
}
export function legKey(q: Query, p: Parking, confirmed: boolean, mode: Mode) {
  const { from, to, profile } = endpoints(q, p, confirmed, mode)
  return JSON.stringify([from.lat, from.lng, to.lat, to.lng, profile])
}
export function readLeg(key: string) {
  return cache.get(key)
}

// Join in-flight map requests. A timeout releases only the assistant's subscription.
export function walkForCard(q: Query, p: Parking): Promise<Leg | null> {
  if (!client) return Promise.resolve(null)
  const key = legKey(q, p, false, 'walk')
  const release = load(key)
  if (!release) return Promise.resolve(readLeg(key)?.leg ?? null)
  return new Promise((resolve) => {
    const timer = setTimeout(() => finish(null), 5000)
    const unsubscribe = subscribe(() => {
      if (!pending.has(key)) finish(readLeg(key)?.leg ?? null)
    })
    function finish(leg: Leg | null) {
      clearTimeout(timer)
      unsubscribe()
      release?.()
      resolve(leg)
    }
  })
}
