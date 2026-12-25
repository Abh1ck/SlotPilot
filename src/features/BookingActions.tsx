import { useStore, save, change } from '../services/store'
import { request, active, bookedQuery } from '../services/booking'
import { startTrip } from '../services/journey'
import { arrivalValid } from '../utils/schedule'
import { results } from '../utils/search'
import type { Query, Parking } from '../types'
export function BookingActions({
  p,
  q,
  compact = false,
}: {
  p: Parking
  q: Query
  compact?: boolean
}) {
  const { bookings, profile, garage } = useStore()
  const b = bookings.find(active)
  const v = garage.find((v) => v.id === (q.vehicleId ?? q.vehicle))
  function send() {
    if (!v || b || !arrivalValid(q.arrival) || !results(q, [p]).length) return
    const next = request(bookings, {
      p,
      q: { ...q, origin: q.origin?.name === 'My location' ? undefined : q.origin },
      vehicle: v,
      driver: profile.name,
      seconds: profile.seconds,
    })
    if (save({ bookings: [next, ...bookings] })) location.hash = 'booking'
  }
  if (!b)
    return (
      <button
        className={compact ? 'requestLink' : 'primary'}
        disabled={!v || !results(q, [p]).length || !arrivalValid(q.arrival)}
        onClick={send}
      >
        Request parking
      </button>
    )
  if (b.p.id !== p.id)
    return (
      <div className="blocked">
        {!compact && (
          <small>
            New requests are blocked by {b.p.name} · {b.state}. Cancel or finish it first.
          </small>
        )}
        <a href="#booking">Manage existing booking</a>
      </div>
    )
  if (b.state === 'Request pending')
    return (
      <div className="tools">
        <a href="#booking">Waiting for owner</a>
        <button onClick={() => change(b.id, 'Cancelled')}>Cancel request</button>
      </div>
    )
  if (b.state === 'Parking active') return <a href="#booking">View active session</a>
  return (
    <div className="tools">
      <a href="#booking">View booking</a>
      {b.state !== 'Arrived' && (
        <button
          className="primary"
          onClick={() =>
            startTrip({
              q: bookedQuery(b, q.origin),
              p: b.p,
              booking: b,
              mode: 'drive',
              demo: false,
            })
          }
        >
          Start navigation
        </button>
      )}
    </div>
  )
}
