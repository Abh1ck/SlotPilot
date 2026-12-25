import { useRoutes } from '../hooks/useRoutes'
import { Car, Footprints } from 'lucide-react'
import { MapplsCredit } from './MapplsCredit'
import type { Parking, Query } from '../types'
export function TripMetrics({
  q,
  p,
  confirmed = false,
  load = false,
  totals = false,
}: {
  q: Query
  p: Parking
  confirmed?: boolean
  load?: boolean
  totals?: boolean
}) {
  const { drive, walk, pending } = useRoutes(q, p, confirmed, load)
  if (load && pending) return <small role="status">Checking routes…</small>
  return (
    <div className="metrics">
      <span>
        <Car />
        {((drive?.meters ?? p.drive * 300) / 1000).toFixed(1)} km · {drive?.minutes ?? p.drive} min{' '}
        {!drive && ' est.'}
      </span>
      <span>
        <Footprints />
        {Math.round(walk?.meters ?? p.walk * 75)} m · {walk?.minutes ?? p.walk} min{' '}
        {!walk && ' est.'}
      </span>
      {drive || walk ? <MapplsCredit /> : <small>Unverified estimates</small>}
      {totals && (
        <b>
          {(drive?.minutes ?? p.drive) + (walk?.minutes ?? p.walk)} min total · ₹
          {p.rate * q.duration + (drive?.minutes ?? p.drive) * 3} est.
        </b>
      )}
    </div>
  )
}
