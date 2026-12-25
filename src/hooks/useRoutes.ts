import { useEffect, useSyncExternalStore } from 'react'
import type { Parking, Query } from '../types'
import { client } from '../services/mappls'
import { subscribe, load, legKey, readLeg, type Mode } from '../services/routeCache'
export { endpoints, type Leg, type Mode } from '../services/routeCache'
function useLeg(q: Query, p: Parking | undefined, confirmed: boolean, mode: Mode, fetch: boolean) {
  const key = p ? legKey(q, p, confirmed, mode) : ''
  const result = useSyncExternalStore(subscribe, () => readLeg(key))
  useEffect(() => {
    if (key && fetch && client) return load(key)
  }, [key, fetch])
  return result
}
export function useRoutes(q: Query, p?: Parking, confirmed = false, fetch = true) {
  const drive = useLeg(q, p, confirmed, 'drive', fetch)
  const walk = useLeg(q, p, confirmed, 'walk', fetch)
  return {
    drive: drive?.leg,
    walk: walk?.leg,
    pending: !!(p && client && (!drive || !walk)),
    at: Math.max(drive?.at ?? 0, walk?.at ?? 0),
  }
}
export function useSingleRoute(q: Query, p: Parking, confirmed: boolean, mode: Mode) {
  return useLeg(q, p, confirmed, mode, true)
}
