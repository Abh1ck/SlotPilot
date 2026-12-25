import { useState } from 'react'
import { useStore, save, change } from '../services/store'
import { active } from '../services/booking'
import { Summary } from './Booking'
import { vehicles } from '../data/parking'
import { upsert } from '../services/vehicles'
import type { Parking } from '../types'
import { Modal } from '../components/Controls'

export function Owner() {
  const { lots, bookings } = useStore()
  const [editing, set] = useState<Parking>()
  const [error, warn] = useState('')
  return (
    <>
      <div className="row">
        <h2>Owner Mode</h2>
        <a href="#booking">Driver view</a>
      </div>
      <p>Local simulation. Use fictional details only.</p>
      {['Incoming requests', 'Active bookings', 'Completed bookings'].map((title, index) => {
        const rows = bookings.filter((b) =>
          index === 0
            ? b.state === 'Request pending'
            : index === 1
              ? active(b) && b.state !== 'Request pending'
              : b.state === 'Completed',
        )
        return (
          <section key={title}>
            <h2>
              {title} ({rows.length})
            </h2>
            {rows.map((b) => (
              <div className="stack" key={b.id}>
                <strong>{b.driver}</strong>
                <Summary b={b} />
                {index === 0 && (
                  <div className="actions">
                    <button className="outline" onClick={() => change(b.id, 'Rejected')}>
                      Reject
                    </button>
                    <button className="primary" onClick={() => change(b.id, 'Accepted')}>
                      Accept
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )
      })}
      <button
        className="primary"
        onClick={() =>
          set({
            ...lots.find((p) => p.id === 'r')!,
            id: crypto.randomUUID(),
            x: 46 + (lots.length % 3) * 12,
            y: 16 + Math.floor((lots.length - 6) / 3) * 7,
            name: '',
            area: '',
            entrance: '',
            capacity: 1,
            occupied: 0,
            vehicles: [...vehicles],
            instructions: '',
          })
        }
      >
        Add parking space
      </button>
      {lots
        .filter((p) => p.category === 'Residential')
        .map((p) => (
          <section className="row" key={p.id}>
            <div>
              <strong>{p.name}</strong>
              <p>
                {p.area} · ₹{p.rate}/hr
              </p>
            </div>
            <button onClick={() => set(p)}>Edit listing</button>
          </section>
        ))}
      {editing && (
        <Modal title="Parking listing" close={() => set(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (editing.hours[0] >= editing.hours[1] || !editing.vehicles.length) {
                warn('Choose a same-day window and at least one vehicle.')
                return
              }
              if (save({ lots: upsert(lots, editing) })) {
                set(undefined)
                warn('')
              }
            }}
          >
            <label>
              Listing name
              <input
                required
                value={editing.name}
                onChange={(e) => set({ ...editing, name: e.target.value })}
              />
            </label>
            <label>
              Public neighbourhood
              <input
                required
                value={editing.area}
                onChange={(e) => set({ ...editing, area: e.target.value })}
              />
            </label>
            <p>Demo entrance coordinates in Bengaluru</p>
            <div className="grid">
              {(['lat', 'lng'] as const).map((k) => (
                <label key={k}>
                  {k}
                  <input
                    type="number"
                    step="any"
                    required
                    min={k === 'lat' ? 12.7 : 77.3}
                    max={k === 'lat' ? 13.3 : 77.9}
                    defaultValue={editing.location[k]}
                    onChange={(e) =>
                      set({ ...editing, location: { ...editing.location, [k]: +e.target.value } })
                    }
                  />
                </label>
              ))}
            </div>
            <div className="grid">
              {['From hour', 'Until hour'].map((text, i) => (
                <label key={text}>
                  {text}
                  <input
                    type="number"
                    min={0}
                    max={24}
                    required
                    defaultValue={editing.hours[i]}
                    onChange={(e) => {
                      const hours: [number, number] = [...editing.hours]
                      hours[i] = +e.target.value
                      set({ ...editing, hours })
                    }}
                  />
                </label>
              ))}
            </div>
            <label>
              Hourly price (₹)
              <input
                required
                type="number"
                min={1}
                defaultValue={editing.rate}
                onChange={(e) => set({ ...editing, rate: +e.target.value })}
              />
            </label>
            {vehicles.map((v) => (
              <label className="check" key={v}>
                <input
                  type="checkbox"
                  checked={editing.vehicles.includes(v)}
                  onChange={(e) =>
                    set({
                      ...editing,
                      vehicles: e.target.checked
                        ? [...editing.vehicles, v]
                        : editing.vehicles.filter((t) => t !== v),
                    })
                  }
                />
                {v}
              </label>
            ))}
            <label>
              Private entrance
              <input
                required
                value={editing.entrance}
                onChange={(e) => set({ ...editing, entrance: e.target.value })}
              />
            </label>
            <label>
              Access instructions
              <textarea
                required
                value={editing.instructions ?? ''}
                onChange={(e) => set({ ...editing, instructions: e.target.value })}
              />
            </label>
            <label className="check">
              <input type="checkbox" required />I have owner permission
            </label>
            <p role="alert">{error}</p>
            <button className="primary">Save demo listing</button>
          </form>
        </Modal>
      )}
    </>
  )
}
