import { Car, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from '../services/store'
import { client, suggest, origins } from '../services/mappls'
import type { Point } from '../types'
import { Choice, Modal } from '../components/Controls'
import { MapplsCredit } from '../components/MapplsCredit'
import { destinations, priorities } from '../data/parking'
import type { Query } from '../types'
import { Schedule } from './Schedule'
export type TripProps = { q: Query; update: (patch: Partial<Query>) => void }

export function Destination({ q, update }: TripProps) {
  const [input, set] = useState(q.destination)
  const [open, toggle] = useState(false)
  const matches = destinations.filter(
    (d) => input === q.destination || d.name.toLowerCase().includes(input.trim().toLowerCase()),
  )
  const [remote, setRemote] = useState<(Point & { name: string })[]>([])
  const [status, message] = useState('')
  useEffect(() => {
    if (!client || !open || input === q.destination || input.trim().length < 2) return
    const abort = new AbortController()
    const t = setTimeout(() => {
      message('Searching Mappls…')
      suggest(input, abort.signal)
        .then((list) => {
          if (!abort.signal.aborted) {
            setRemote(list)
            message(list.length ? '' : 'No Mappls results')
          }
        })
        .catch(() => {
          if (!abort.signal.aborted) message('Mappls unavailable · Try a demo destination')
        })
    }, 300)
    return () => {
      clearTimeout(t)
      abort.abort()
    }
  }, [input, open, q.destination])
  function choose(name: string, target?: Point) {
    update({ destination: name, target })
    set(name)
    toggle(false)
  }
  return (
    <div
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          toggle(false)
          set(q.destination)
          setRemote([])
          message('')
        }
      }}
    >
      {q.target && (
        <div className="destinationSource">
          <MapplsCredit />
        </div>
      )}
      <div className="field">
        <Search />
        <input
          type="search"
          aria-label="Destination"
          value={input}
          placeholder="Search destinations"
          onFocus={(e) => {
            toggle(true)
            e.target.select()
          }}
          onClick={() => toggle(true)}
          onChange={(e) => {
            setRemote([])
            message('')
            set(e.target.value)
            toggle(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (matches.length || remote.length)) {
              if (input !== q.destination) {
                if (matches.length) choose(matches[0].name)
                else choose(remote[0].name, { lat: remote[0].lat, lng: remote[0].lng })
              }
              e.currentTarget.blur()
            }
            if (e.key === 'Escape') e.currentTarget.blur()
          }}
        />
      </div>
      {open && (
        <div className="suggestions">
          {remote.length > 0 && !q.target && (
            <div className="suggestionSource">
              <MapplsCredit />
            </div>
          )}
          {matches.map((d) => (
            <button
              key={d.name}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(d.name)}
            >
              {d.name}
            </button>
          ))}
          {remote.map((d, i) => (
            <button
              key={i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(d.name, { lat: d.lat, lng: d.lng })}
            >
              {d.name}
            </button>
          ))}
          {status && <p role="status">{status}</p>}
          {!remote.length && !matches.length && (
            <p>No demo matches. Try UB City, Cubbon Park, MG Road or Richmond Circle.</p>
          )}
        </div>
      )}
    </div>
  )
}

export function Filters({ q, update }: TripProps) {
  const [open, toggle] = useState(false)
  return (
    <div className="filters">
      <Origin q={q} update={update} />
      <Destination key={q.destination} q={q} update={update} />
      <Schedule q={q} update={update} />
      <div className="pair">
        <VehicleChoice q={q} update={update} />
        <button className="outline" onClick={() => toggle(true)}>
          <SlidersHorizontal />
          Filters
        </button>
      </div>
      {open && (
        <Modal title="Parking filters" close={() => toggle(false)}>
          <label>
            Maximum total budget (₹)
            <input
              type="number"
              min="0"
              value={q.budget || ''}
              onChange={(e) => update({ budget: Math.max(0, +e.target.value) })}
            />
          </label>
          <Choice
            label="Recommendation priority"
            value={q.priority}
            choices={priorities}
            set={(priority) => update({ priority })}
          />
          <Choice
            label="Estimated availability"
            value={q.minimum + '+ spaces'}
            choices={[1, 5, 10, 20, 40].map((n) => n + '+ spaces')}
            set={(s) => update({ minimum: parseInt(s) })}
          />
          <button className="primary" onClick={() => toggle(false)}>
            Show results
          </button>
        </Modal>
      )}
    </div>
  )
}

export function VehicleChoice({ q, update }: TripProps) {
  const { garage } = useStore()
  return (
    <label>
      Vehicle
      <span className="field">
        <Car />
        <select
          aria-label="Vehicle"
          value={q.vehicleId ?? q.vehicle}
          onChange={(e) => {
            const v = garage.find((v) => v.id === e.target.value)!
            update({ vehicleId: v.id, vehicle: v.type })
          }}
        >
          {garage.map((v) => (
            <option value={v.id} key={v.id}>
              {v.nickname} · {v.type}
            </option>
          ))}
        </select>
      </span>
    </label>
  )
}
export function Origin({ q, update }: TripProps) {
  const { profile } = useStore()
  const [error, set] = useState('')
  return (
    <>
      <div className="from">
        From{' '}
        <select
          aria-label="Origin"
          value={q.origin?.name ?? origins[0].name}
          onChange={(e) =>
            update({ origin: origins.slice(1).find((o) => o.name === e.target.value) })
          }
        >
          {origins.map((o) => (
            <option key={o.name}>{o.name}</option>
          ))}
          {q.origin && !origins.some((o) => o.name === q.origin?.name) && (
            <option>{q.origin.name}</option>
          )}
        </select>
        {profile.location && (
          <button
            onClick={() =>
              navigator.geolocation?.getCurrentPosition(
                ({ coords }) => {
                  set('')
                  update({
                    origin: { name: 'My location', lat: coords.latitude, lng: coords.longitude },
                  })
                },
                () => set('Location unavailable'),
              )
            }
          >
            Use location
          </button>
        )}
      </div>
      {error && <p>{error}</p>}
    </>
  )
}
