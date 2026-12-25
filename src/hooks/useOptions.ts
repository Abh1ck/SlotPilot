import { useEffect, useMemo, useState } from 'react'
import { client, matrix, origins } from '../services/mappls'
import type { Parking, Query } from '../types'
import { results, nearbyLot } from '../utils/search'

export function useOptions(q: Query, inventory: Parking[]) {
  const lots = useMemo(() => inventory.filter((p) => nearbyLot(q, p)), [inventory, q])
  const [data, set] = useState<{ key: string; times: Record<string, number> }>()
  const { lat, lng } = q.origin ?? origins[0]
  const profile = q.vehicle === 'Two-wheeler' ? 'bike' : 'car'
  const key = JSON.stringify([lat, lng, profile, lots.map((i) => [i.id, i.location])])
  useEffect(() => {
    if (!client || !lots.length) return
    const abort = new AbortController()
    const timer = setTimeout(
      () =>
        matrix({ lat, lng }, lots, profile, abort.signal)
          ?.then((r) => {
            if (abort.signal.aborted) return
            const times: Record<string, number> = {}
            r.durationsS[0]?.forEach((s, i) => {
              if (Number.isFinite(s) && lots[i]) times[lots[i].id] = Math.ceil(s / 60)
            })
            set({ key, times })
          })
          .catch(() => {
            /* Local ranking stays available. */
          }),
      350,
    )
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [lat, lng, lots, profile, key])
  return useMemo(
    () => results(q, lots, data?.key === key ? data.times : undefined),
    [q, lots, key, data],
  )
}
