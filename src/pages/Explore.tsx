import { BookingActions } from '../features/BookingActions'
import { Schedule } from '../features/Schedule'
import { VehicleChoice } from '../features/Filters'
import { TripMetrics } from '../components/TripMetrics'
import { RoutePanel } from '../features/RoutePanel'
import { access } from '../services/owner'
import { useState } from 'react'
import { Bookmark, Shuffle, List, Map, Star } from 'lucide-react'
import { Filters, type TripProps } from '../features/Filters'
import { RouteMap } from '../features/RouteMap'
import { Reviews } from '../features/Reviews'
import { LotArt } from '../components/LotArt'

import { Modal } from '../components/Controls'
import { results, free, initialQuery } from '../utils/search'
import { active, bookedQuery, confirmed } from '../services/booking'
import { save, useStore } from '../services/store'
import { client, setup } from '../services/mappls'
import { ratings } from '../services/reviews'
import { priorities } from '../data/parking'
import type { Parking } from '../types'

export function Explore({
  q,
  update,
  id,
  pick,
  items,
}: TripProps & { items: Parking[]; id: string; pick: (id: string) => void }) {
  const { saved, garage, bookings, reviews } = useStore()
  const [detail, set] = useState<Parking>()
  const [route, showRoute] = useState(false)
  const [mobile, view] = useState(false)
  const p =
    (detail && items.find((i) => i.id === detail.id)) ??
    detail ??
    items.find((i) => i.id === id) ??
    items[0]
  const booking = bookings.find((b) => b.p.id === p?.id && confirmed(b))
  const plan = booking ? bookedQuery(booking, q.origin) : q
  const host = booking && access(booking)
  const choose = (id: string) => {
    pick(id)
    view(true)
  }
  const busy = bookings.some(active)
  const v = booking?.vehicle ?? garage.find((v) => v.id === (q.vehicleId ?? q.vehicle))
  const change = (patch: Parameters<typeof update>[0]) => {
    pick('')
    update(patch)
  }
  return (
    <div className={'explore ' + (mobile ? 'showMap' : '')}>
      <section className="panel">
        <div className="intro">
          <div className="row">
            <h1>Explore Parking</h1>
            {busy && <a href="#booking">My booking</a>}
          </div>
          <Filters q={q} update={change} />
        </div>
        <div className="summary row">
          <h2 aria-live="polite">{items.length} demo spaces</h2>
          <select
            aria-label="Sort parking"
            value={q.priority}
            onChange={(e) => change({ priority: e.target.value })}
          >
            {priorities.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button className="openMap" onClick={() => view(true)}>
            <Map /> Map
          </button>
        </div>
        <div className="results">
          {items.map((lot, i) => {
            const reserved = bookings.find((b) => b.p.id === lot.id && confirmed(b))
            const stay = reserved ? bookedQuery(reserved, q.origin) : q
            const { all, mean } = ratings(lot.id, reviews)
            return (
              <div key={lot.id} className="listing">
                <button className="result" aria-pressed={lot === p} onClick={() => choose(lot.id)}>
                  <LotArt p={lot} />
                  <div>
                    <div className="row">
                      <strong>{lot.name}</strong>
                      <b>₹{(reserved?.p.rate ?? lot.rate) * stay.duration}</b>
                    </div>
                    <small>
                      <Star fill="currentColor" />
                      {mean()} ({all.length}) · {lot.category} · ₹{lot.rate}/hr
                    </small>
                    <span className="listHint">Select to preview route</span>
                    <small className="availability">
                      {i === 0 ? 'Top pick · ' : ''}
                      {free(lot, stay.arrival)} free est.
                    </small>
                  </div>
                </button>
                <div className="listInfo">
                  <TripMetrics p={reserved?.p ?? lot} q={stay} confirmed={!!reserved} />
                  <BookingActions compact q={q} p={lot} />
                </div>
              </div>
            )
          })}
          {!p && (
            <>
              <p>No suitable spaces. Try changing your stay or filters.</p>
              <button
                onClick={() =>
                  change({ ...initialQuery(), vehicle: garage[0].type, vehicleId: garage[0].id })
                }
              >
                Reset search
              </button>
            </>
          )}
        </div>
      </section>
      <section className="canvas" aria-label="Route preview">
        <RouteMap
          confirmed={!!booking}
          p={booking?.p ?? p}
          items={items}
          select={choose}
          q={plan}
        />
        {p ? (
          <>
            <article className="detail">
              {route && (
                <Modal title="Route preview" close={() => showRoute(false)}>
                  <RoutePanel p={p} q={q} />
                </Modal>
              )}
              <div className="row">
                <div>
                  <h2>{p.name}</h2>
                  <p>
                    {p.area} ·{' '}
                    {!booking && p.category === 'Residential' ? 'Approximate area' : p.category}
                  </p>
                </div>
                <button
                  aria-label="Save parking"
                  aria-pressed={saved.includes(p.id)}
                  onClick={() =>
                    save({
                      saved: saved.includes(p.id)
                        ? saved.filter((id) => id !== p.id)
                        : [...saved, p.id],
                    })
                  }
                >
                  <Bookmark fill={saved.includes(p.id) ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div className="row">
                <Reviews id={p.id} />
                <button className="routeButton" onClick={() => showRoute(true)}>
                  Route preview
                </button>
                <b>
                  ₹{(booking?.p.rate ?? p.rate) * plan.duration} · {plan.duration} hr
                </b>
              </div>
              <div className="actions">
                <button
                  className="outline"
                  disabled={items.length < 2}
                  onClick={() => choose(items[(items.indexOf(p) + 1) % items.length].id)}
                >
                  <Shuffle />
                  Alternative
                </button>
                <button className="primary" onClick={() => set(p)}>
                  View details
                </button>
              </div>
              <BookingActions p={p} q={q} />
            </article>
            {detail && (
              <Modal title={p.name} close={() => set(undefined)}>
                <div className="row">
                  <LotArt p={p} />
                  <Reviews id={p.id} />
                </div>
                <b>
                  {items.some((i) => i.id === p.id) ? 'Available' : 'Outside search limits'} ·{' '}
                  {free(p, plan.arrival)} of {p.capacity} estimated free
                </b>
                <p>
                  {p.category} · {p.area} · {p.hours[0]}:00 – {p.hours[1]}:00 IST
                  <br />
                  {['Metro', 'Residential'].includes(p.category)
                    ? 'Uncovered · Gate attendant'
                    : 'Covered · CCTV'}{' '}
                  · Demo host unverified
                  <br />
                  {p.vehicles.join(', ')} · {p.restriction}
                </p>
                <p>
                  {host
                    ? host.entrance
                    : p.category === 'Residential'
                      ? 'Approximate area only. Private entrance revealed after acceptance.'
                      : p.entrance}
                </p>
                <p>
                  {p.id === items[0]?.id ? 'Recommended' : 'Alternative'} ·{' '}
                  {q.priority === 'Best match'
                    ? 'Based on driving time, walking time and price'
                    : q.priority}
                  .
                </p>
                <TripMetrics p={booking?.p ?? p} q={plan} confirmed={!!booking} load />
                {host && booking ? (
                  <p>
                    Confirmed · {booking.id} · {host.owner} · Slot {host.slot} · {host.instructions}{' '}
                    · {booking.q.arrival.replace('T', ' ')} IST
                  </p>
                ) : (
                  <>
                    <Schedule q={q} update={update} />
                    <VehicleChoice q={q} update={update} />
                    {!results(q, [p]).length && (
                      <small role="alert">
                        Check parking hours, budget, availability and vehicle compatibility.
                      </small>
                    )}
                  </>
                )}
                <b>
                  {v?.nickname} · {plan.duration} hr × ₹{booking?.p.rate ?? p.rate} = ₹
                  {plan.duration * (booking?.p.rate ?? p.rate)}
                </b>
                <div className="tools">
                  <button
                    onClick={() => {
                      set(undefined)
                      pick(p.id)
                      showRoute(true)
                    }}
                    disabled={!items.some((i) => i.id === p.id)}
                  >
                    Route preview
                  </button>
                  <button
                    onClick={() =>
                      save({
                        saved: saved.includes(p.id)
                          ? saved.filter((i) => i !== p.id)
                          : [...saved, p.id],
                      })
                    }
                  >
                    {saved.includes(p.id) ? 'Unsave parking' : 'Save parking'}
                  </button>
                </div>
                <BookingActions p={p} q={q} />
                <small>Local simulation only. No request leaves this browser.</small>
              </Modal>
            )}
          </>
        ) : (
          <button className="primary noMatches" onClick={() => view(false)}>
            No matches · Adjust search
          </button>
        )}
        {!client && (
          <a className="credit" href="#settings" title={setup}>
            Demo map · Set up Mappls
          </a>
        )}
      </section>
      {mobile && (
        <button className="view" onClick={() => view(false)}>
          <List />
          List
        </button>
      )}
    </div>
  )
}
