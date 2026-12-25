import { useState } from 'react'
import { RouteMap } from './RouteMap'
import { BookingActions } from './BookingActions'
import { useStore } from '../services/store'
import { confirmed, bookedQuery } from '../services/booking'
import { startTrip } from '../services/journey'
import { useSingleRoute } from '../hooks/useRoutes'
import { MapplsCredit } from '../components/MapplsCredit'
import { client, origins } from '../services/mappls'
import type { Parking, Query } from '../types'
export function RoutePanel({ p, q, world = false }: { p: Parking; q: Query; world?: boolean }) {
  const { bookings } = useStore()
  const b = bookings.find((b) => b.p.id === p.id && confirmed(b))
  const [choice, select] = useState<'drive' | 'walk'>(
    b?.state === 'Parking active' ? 'walk' : 'drive',
  )
  const trip = { q: b ? bookedQuery(b, q.origin) : q, p: b?.p ?? p, mode: choice }
  const data = useSingleRoute(trip.q, trip.p, !!b, choice)
  const allowed =
    b &&
    (choice === 'drive'
      ? ['Accepted', 'Navigating'].includes(b.state)
      : b.state === 'Parking active')
  return (
    <div className="stack">
      <div className="row">
        <strong>{trip.p.name}</strong>
        <select
          aria-label="Route mode"
          className="routeMode"
          value={choice}
          onChange={(e) => select(e.target.value as 'walk' | 'drive')}
        >
          <option value="drive">Driving</option>
          <option value="walk">Walking</option>
        </select>
      </div>
      <p>
        {trip.q.origin?.name ?? origins[0].name} → {trip.p.name} → {trip.q.destination}
      </p>
      <div className="navigation">
        <RouteMap
          q={trip.q}
          p={trip.p}
          items={[trip.p]}
          confirmed={!!b}
          mode={choice}
          select={() => {}}
        />
      </div>
      <p>
        {data?.leg ? (
          <>
            {choice === 'drive' ? 'Drive to parking' : 'Walk to destination'} ·{' '}
            {data.leg.meters.toFixed(0)} m · {data.leg.minutes} min <MapplsCredit />
          </>
        ) : !client || data ? (
          'Mappls directions unavailable'
        ) : (
          'Loading directions…'
        )}
      </p>
      {p.category === 'Residential' && !b && (
        <small>Approximate public area until acceptance.</small>
      )}
      <p>Demo navigation follows Mappls geometry with simulated movement.</p>
      <button
        className="outline"
        disabled={!data?.leg}
        onClick={() => startTrip({ ...trip, booking: allowed ? b : undefined, demo: true })}
      >
        Start demo
      </button>
      {allowed ? (
        <button className="primary" onClick={() => startTrip({ ...trip, booking: b, demo: false })}>
          {world
            ? 'Start route'
            : choice === 'drive'
              ? 'Start navigation'
              : 'Start walking navigation'}{' '}
          · GPS
        </button>
      ) : (
        <small>
          {choice === 'drive'
            ? 'Live driving requires an accepted booking.'
            : 'Live walking starts after you start parking.'}
        </small>
      )}
      {!allowed ? <BookingActions p={p} q={q} /> : <a href="#booking">View booking</a>}
    </div>
  )
}
