import { useState } from 'react'
import { useStore, save } from '../services/store'
import { sample, upsert, type Vehicle } from '../services/vehicles'
import { client, setup } from '../services/mappls'
import { priorities, vehicles } from '../data/parking'
import { active } from '../services/booking'
import { Summary } from './Booking'
import { Reviews } from '../features/Reviews'
import { Modal, Choice } from '../components/Controls'
import type { Query } from '../types'

export function Account({
  update,
  choose,
}: {
  update: (patch: Partial<Query>) => void
  choose: (id: string) => void
}) {
  const { garage, profile, bookings, lots, saved } = useStore()
  const [draft, set] = useState(profile)
  const [editing, edit] = useState<Vehicle>()
  const [status, message] = useState('')
  function manage(list: Vehicle[], id: string) {
    const v = list.find((i) => i.id === id) ?? list[0]
    if (save({ garage: list, profile: { ...profile, defaultId: v.id } })) {
      set({ ...draft, defaultId: v.id })
      update({ vehicle: v.type, vehicleId: v.id })
      edit(undefined)
    }
  }
  return (
    <>
      <div className="row">
        <a href="#shared">Owner Mode</a>
        <a href="#booking">My booking</a>
      </div>
      <section>
        <h2>Mappls World</h2>
        <p>{client ? 'Publishable key configured. See map for request status.' : setup}</p>
      </section>
      <p>
        Demo account · Use fictional information only. This browser stores profile and booking
        details.
      </p>
      <form
        className="stack"
        onChange={() => message('')}
        onSubmit={(e) => {
          e.preventDefault()
          if (save({ profile: draft })) {
            update({
              budget: draft.budget,
              priority: draft.priority,
              ...(!draft.location ? { origin: undefined } : {}),
            })
            message('Preferences saved')
          }
        }}
      >
        <h2 id="profile">Driver profile</h2>
        {draft.photo && <img width="72" alt="Driver" src={draft.photo} />}
        <label>
          Profile photograph (up to 300 KB)
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              if (file.size > 300000) {
                message('Choose a smaller image')
                return
              }
              const reader = new FileReader()
              reader.onload = () => set((prev) => ({ ...prev, photo: String(reader.result) }))
              reader.readAsDataURL(file)
            }}
          />
        </label>
        <div className="grid">
          {(
            [
              ['name', 'Full name'],
              ['phone', 'Phone number'],
              ['email', 'Email address'],
            ] as const
          ).map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}
                required={k === 'name'}
                value={draft[k]}
                onChange={(e) => set({ ...draft, [k]: e.target.value })}
              />
            </label>
          ))}
          <label>
            Default budget (₹)
            <input
              type="number"
              min="1"
              required
              value={draft.budget || ''}
              onChange={(e) => set({ ...draft, budget: +e.target.value })}
            />
          </label>
          <Choice
            label="Default priority"
            choices={priorities}
            value={draft.priority}
            set={(priority) => set({ ...draft, priority })}
          />
          <label>
            Demo countdown (seconds)
            <input
              type="number"
              min={5}
              max={900}
              required
              value={draft.seconds || ''}
              onChange={(e) => set({ ...draft, seconds: +e.target.value })}
            />
          </label>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.alerts}
            onChange={(e) => set({ ...draft, alerts: e.target.checked })}
          />
          Show booking notifications
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.location}
            onChange={(e) => set({ ...draft, location: e.target.checked })}
          />
          Offer current location for routing (separate browser permission)
        </label>
        <button className="primary">Save preferences</button>
        <p role="status">{status}</p>
      </form>
      <div className="row">
        <h2 id="vehicles">Vehicles</h2>
        <button
          onClick={() =>
            edit({
              ...sample('Car'),
              id: crypto.randomUUID(),
              nickname: '',
              registration: '',
              manufacturer: '',
              model: '',
            })
          }
        >
          Add vehicle
        </button>
      </div>
      {garage.map((v) => (
        <section key={v.id}>
          <strong>
            {v.nickname} · {v.type} · {v.registration}
          </strong>
          <p>
            {v.colour} {v.manufacturer} {v.model} {v.dimensions}
          </p>
          {v.id === profile.defaultId ? (
            <b>Default</b>
          ) : (
            <button onClick={() => manage(garage, v.id)}>Make default</button>
          )}
          <button onClick={() => edit(v)}>Edit vehicle</button>
          <button
            disabled={garage.length === 1}
            onClick={() =>
              manage(
                garage.filter((i) => i.id !== v.id),
                profile.defaultId,
              )
            }
          >
            Remove
          </button>
        </section>
      ))}
      {editing && (
        <Modal title="Vehicle details" close={() => edit(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              manage(upsert(garage, editing), profile.defaultId)
            }}
          >
            <Choice
              label="Vehicle type"
              choices={vehicles}
              value={editing.type}
              set={(type) => edit({ ...editing, type })}
            />
            {(
              ['nickname', 'manufacturer', 'model', 'registration', 'colour', 'dimensions'] as const
            ).map((k) => (
              <label key={k}>
                {k === 'dimensions'
                  ? 'Dimensions (optional)'
                  : k === 'registration'
                    ? 'Registration number'
                    : k[0].toUpperCase() + k.slice(1)}
                <input
                  required={k !== 'dimensions'}
                  value={editing[k]}
                  onChange={(e) => edit({ ...editing, [k]: e.target.value })}
                />
              </label>
            ))}
            <button className="primary">Save vehicle</button>
          </form>
        </Modal>
      )}
      <h2 id="saved">Saved parking ({saved.length})</h2>
      {lots
        .filter((p) => saved.includes(p.id))
        .map((p) => (
          <button key={p.id} onClick={() => choose(p.id)}>
            {p.name}
          </button>
        ))}
      <h2 id="history">Active bookings & parking history</h2>
      {bookings.map((b) => (
        <section key={b.id}>
          <Summary b={b} />
          {active(b) && <a href="#booking">View booking</a>}
          {b.state === 'Completed' && <Reviews id={b.p.id} booking={b} />}
        </section>
      ))}
    </>
  )
}
