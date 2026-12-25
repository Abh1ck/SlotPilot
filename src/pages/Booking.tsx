import { TripMetrics } from '../components/TripMetrics'
import { startTrip } from '../services/journey'
import { useState, useEffect } from 'react'
import { active, bookedQuery, type Booking, type State } from '../services/booking'
import { useStore, change } from '../services/store'
import { access } from '../services/owner'

import { Reviews } from '../features/Reviews'
import { results } from '../utils/search'
import type { Query } from '../types'
import { Clock, Phone, MessageCircle } from 'lucide-react'

function Timer({ b }: { b: Booking }) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = Math.max(0, Math.ceil((b.expires - now) / 1000))
  return (
    <div className="waiting">
      <Clock />
      <h2>Waiting for owner</h2>
      <strong>{left}s</strong>
      <progress aria-label="Seconds remaining" value={left} max={b.seconds} />
    </div>
  )
}
export function Summary({ b }: { b: Booking }) {
  return (
    <div>
      <h2>
        {b.p.name} · {b.state}
      </h2>
      <p>
        {b.vehicle.nickname} · {b.vehicle.type} · {b.vehicle.registration}
      </p>
      <p>
        {b.q.arrival.replace('T', ' ')} IST · {b.q.duration} hr · ₹{b.q.duration * b.p.rate}{' '}
        estimated
      </p>
    </div>
  )
}
export function BookingPage({
  choose,
  origin,
}: {
  choose: (q: Query, id: string) => void
  origin: Query['origin']
}) {
  const { lots, bookings } = useStore()
  const b = bookings.find(active) ?? bookings[0]
  const [action, set] = useState('')
  if (!b) return <a href="#explore">Find your first space</a>
  const host = access(b)
  const next: Partial<Record<State, [string, State]>> = {
    Navigating: ['Mark arrived', 'Arrived'],
    Arrived: ['Start parking', 'Parking active'],
    'Parking active': ['Complete session', 'Completed'],
  }
  const step = next[b.state]
  const end = new Date(Date.parse(b.q.arrival + 'Z') + 900000).toISOString().slice(11, 16)
  const other = results(b.q, lots).filter((p) => p.id !== b.p.id)
  return (
    <>
      <p>Simulated booking · No owner is contacted or charged.</p>
      <section className="stack">
        <Summary b={b} />
        {active(b) && <TripMetrics p={b.p} q={bookedQuery(b, origin)} confirmed={!!host} load />}
        {b.state === 'Request pending' && (
          <>
            <Timer b={b} />
            <a className="primary" href="#shared">
              Switch to Owner Mode
            </a>
          </>
        )}
        {host && (
          <>
            <h2>Booking confirmed · {b.id}</h2>
            <p>
              {host.owner} · {host.rating} / 5 · Demo {host.contact}
            </p>
            <p>
              {b.p.area}, Bengaluru · Slot {host.slot}
              <br />
              {host.entrance} · {host.instructions}
            </p>
            <p>
              Arrival window {b.q.arrival.slice(11)} – {end} IST · {b.vehicle.colour}{' '}
              {b.vehicle.manufacturer} {b.vehicle.model}
            </p>
            <div className="actions">
              <button className="outline" onClick={() => set('Call')}>
                <Phone />
                Call
              </button>
              <button className="outline" onClick={() => set('Message')}>
                <MessageCircle />
                Message
              </button>
            </div>
            {action && <p role="status">{action} simulated. No external contact.</p>}
            {b.state === 'Arrived' && <h2>Arrived at parking</h2>}
            {(b.state === 'Accepted' ||
              b.state === 'Navigating' ||
              b.state === 'Parking active') && (
              <div className="stack">
                <p>
                  Driving opens in 3D. Both map views use GPS and send route coordinates to Mappls.
                  Immersive demo simulates movement.
                </p>
                {(b.state === 'Parking active'
                  ? (['walk', 'return'] as const)
                  : (['drive'] as const)
                ).map((mode) => {
                  const start = (demo: boolean) =>
                    startTrip({ p: b.p, q: bookedQuery(b, origin), mode, booking: b, demo })
                  return (
                    <div className="tools" key={mode}>
                      <button className="primary" onClick={() => start(false)}>
                        {mode === 'drive'
                          ? 'Start navigation'
                          : mode === 'walk'
                            ? 'Start walking navigation'
                            : 'Return to vehicle'}
                      </button>
                      <button className="outline" onClick={() => start(true)}>
                        {mode === 'drive'
                          ? 'Start demo'
                          : mode === 'walk'
                            ? 'Start walking demo'
                            : 'Return demo'}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
            {step && (
              <button className="primary" onClick={() => change(b.id, step[1])}>
                {step[0]}
              </button>
            )}
          </>
        )}
        {active(b) && b.state !== 'Parking active' && (
          <button className="outline" onClick={() => change(b.id, 'Cancelled')}>
            {host ? 'Cancel booking' : 'Cancel request'}
          </button>
        )}
        {b.state === 'Completed' && <Reviews booking={b} id={b.p.id} />}
      </section>
      {!active(b) && (
        <>
          <a href="#explore">Return to Explore Parking</a>
          {['Rejected', 'Expired'].includes(b.state) && (
            <>
              <h2>Other suitable spaces</h2>
              {other.map((p) => (
                <button key={p.id} className="outline" onClick={() => choose(b.q, p.id)}>
                  {p.name} · ₹{p.rate * b.q.duration} · View
                </button>
              ))}
              {!other.length && <p>No alternatives match. Adjust filters in Explore Parking.</p>}
            </>
          )}
        </>
      )}
    </>
  )
}
