import { useState } from 'react'
import { ArrowRight, Car, TrainFront, ParkingCircle, Route, Shuffle, Map } from 'lucide-react'
import { City } from '../components/City'
import { Choice } from '../components/Controls'
import { MapplsCredit } from '../components/MapplsCredit'
import { Destination, type TripProps } from '../features/Filters'
import { TripMetrics } from '../components/TripMetrics'
import { Origin } from '../features/Filters'
import type { Parking } from '../types'
import { confirmed, bookedQuery } from '../services/booking'
import { useStore } from '../services/store'
import { matrix, origins, transit, client } from '../services/mappls'
import { priorities } from '../data/parking'

import type { Query } from '../types'

export function Welcome() {
  return (
    <div className="welcome">
      <div className="banner">
        <City />
        <svg
          aria-hidden="true"
          className="welcomeRoute"
          viewBox="0 0 1000 800"
          preserveAspectRatio="none"
        >
          <path
            pathLength="1"
            d="M98 600L223 565 383 503 600 429 714 378 681 282 616 137 836 121 908 130"
          />
        </svg>
        <span className="welcomePin start" aria-hidden="true" />
        <span className="welcomePin finish" aria-hidden="true">
          P
        </span>
        <div>
          <img src="/favicon.svg" alt="" />
          SlotPilot
        </div>
      </div>
      <h1>Where are you headed in Bengaluru?</h1>
      <p>
        Ask PillOit for directions, or compare parking prices and walking times for your next trip.
      </p>
      <div className="grid">
        <section>
          <ParkingCircle />
          <h2>
            <a href="#explore">
              Predictive parking
              <ArrowRight />
            </a>
          </h2>
          <p>Check estimated spaces for your arrival time using simulated parking data.</p>
        </section>
        <section>
          <Route />
          <h2>
            <a href="#planner">
              Journey planning
              <ArrowRight />
            </a>
          </h2>
          <p>Compare the cost and time of driving, parking and walking.</p>
        </section>
        <section>
          <Shuffle />
          <h2>
            <a href="#explore">
              Backup parking
              <ArrowRight />
            </a>
          </h2>
          <p>Use Alternative to see another eligible lot when your first choice is busy.</p>
        </section>
        <section>
          <Map />
          <h2>
            <a href="#world">
              Powered by Mappls World
              <ArrowRight />
            </a>
          </h2>
          <p>See routes, walking directions and 3D streets where Mappls has coverage.</p>
        </section>
      </div>
      <a className="primary" href="#explore">
        Launch SlotPilot <ArrowRight />
      </a>
    </div>
  )
}
export function Planner({ q, update, items }: TripProps & { items: Parking[] }) {
  const { bookings } = useStore()
  const origin = q.origin ?? origins[0]
  return (
    <>
      <section className="stack">
        <Origin q={q} update={update} />
        <strong>Destination</strong>
        <Destination key={q.destination} q={q} update={update} />
        <Choice
          label="Journey preference"
          value={q.priority}
          choices={priorities}
          set={(priority) => update({ priority })}
        />
        <a href="#explore">
          Edit parking filters · {q.vehicle} · {q.duration} hr · ₹{q.budget} max
        </a>
      </section>
      <h2>Sample parking comparison</h2>
      <Compare
        key={JSON.stringify([origin, q.vehicle, q.destination, items.map((i) => i.id)])}
        load={async () => {
          if (!items.length) return 'No matching parking spaces.'
          const result = await matrix(origin, items, q.vehicle === 'Two-wheeler' ? 'bike' : 'car')
          return result?.durationsS[0]
            .map(
              (s, i) =>
                items[i].name + ' · ' + (s == null ? 'Unreachable' : Math.ceil(s / 60) + ' min'),
            )
            .join(' / ')
        }}
      />
      <p>Journey totals include parking and illustrative fuel at ₹3 per driving minute.</p>
      {!items.length && <p>No matches. Adjust filters in Explore Parking.</p>}
      {items.map((p) => {
        const b = bookings.find((b) => b.p.id === p.id && confirmed(b))
        return (
          <section key={p.id} className="row">
            <div>
              <strong>{p.name}</strong>
              <TripMetrics
                totals
                p={b?.p ?? p}
                q={b ? bookedQuery(b, q.origin) : q}
                confirmed={!!b}
              />
            </div>
          </section>
        )
      })}
    </>
  )
}
export function Ride({ q }: { q: Query }) {
  const [hours, set] = useState(q.duration)
  return (
    <>
      <Compare load={transit} />
      <p>Simulated comparison · Indiranagar to UB City</p>
      <Choice
        label="Stay"
        choices={['1 hr', '2 hr', '3 hr', '4 hr', '6 hr', '8 hr', '12 hr', '24 hr']}
        value={hours + ' hr'}
        set={(s) => set(parseInt(s))}
      />
      <div className="grid">
        <section>
          <Car />
          <h2>Direct drive</h2>
          <strong className="metric">40 min · ₹{111 + 60 * hours}</strong>
          <p>37 min drive + 3 min walk</p>
          <p>UB City Parking · ₹60/hr</p>
          <p>Fuel ₹111</p>
        </section>
        <section>
          <TrainFront />
          <h2>Park & Ride</h2>
          <strong className="metric">33 min · ₹{60 + 20 * hours}</strong>
          <p>10 min drive + 15 min metro + 8 min walk</p>
          <p>Indiranagar station lot · ₹20/hr</p>
          <p>Fuel ₹30 · Metro fare ₹30</p>
        </section>
      </div>
      <p>
        Metro-assisted travel saves 7 minutes and ₹{51 + 40 * hours} in this example. One-way travel
        costs shown.
      </p>
    </>
  )
}

function Compare({ load }: { load: () => Promise<string | undefined> }) {
  const [info, set] = useState('')
  return client ? (
    <>
      <button
        className="outline"
        disabled={info === 'Loading…'}
        onClick={async () => {
          set('Loading…')
          try {
            set((await load()) || 'No coverage')
          } catch {
            set('Mappls unavailable')
          }
        }}
      >
        Check Mappls times
      </button>
      <p role="status">
        {info} {info && info !== 'Loading…' && <MapplsCredit />}
      </p>
    </>
  ) : null
}
