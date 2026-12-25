import { useEffect, useState } from 'react'
import { fit, useMap } from '../hooks/useMap'
import { MapplsCredit } from '../components/MapplsCredit'
import { Perspective } from '../components/Perspective'
import {
  directions,
  routeSummary,
  type Directions,
  type AssistantControls,
} from '../services/directions'
import { origins } from '../services/mappls'
import { Plus, Minus } from 'lucide-react'
function RouteForm({ controls, trip }: { controls: AssistantControls; trip?: Directions }) {
  const { query, plan } = controls
  const [from, setFrom] = useState(trip?.from.name ?? query.origin?.name ?? origins[0].name)
  const [to, setTo] = useState(trip?.to.name ?? query.destination)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function preview(walk: boolean) {
    setBusy(true)
    setError('')
    try {
      const next = await directions({ from: from.trim(), to: to.trim(), walk }, query, false)
      if (location.hash !== '#directions') return
      plan(
        {
          ...query,
          origin: next.from,
          destination: next.to.name,
          target: { lat: next.to.lat, lng: next.to.lng },
        },
        undefined,
        next,
      )
      setFrom(next.from.name)
      setTo(next.to.name)
    } catch {
      setError('Route unavailable. Check both place names or use a nearby landmark.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <form
        className="directInputs"
        onSubmit={(e) => {
          e.preventDefault()
          void preview(false)
        }}
      >
        <label>
          From
          <input required value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          To
          <input required value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button className="outline" type="button" onClick={() => setFrom('My location')}>
          Use my location
        </button>
        <button className="primary" disabled={busy}>
          Drive
        </button>
        <button
          className="outline"
          disabled={busy || !to.trim() || !from.trim()}
          type="button"
          onClick={() => void preview(true)}
        >
          Walk
        </button>
      </form>
      <div role="status">
        {busy
          ? 'Checking Mappls…'
          : error || (trip ? routeSummary(trip) : 'Choose two places to preview directions.')}{' '}
        <MapplsCredit />
      </div>
    </>
  )
}
export function DirectionsPage(props: { trip?: Directions; controls: AssistantControls }) {
  const { trip } = props
  return (
    <>
      <RouteForm key={JSON.stringify([trip?.from, trip?.to, trip?.walk])} {...props} />
      {trip && <RouteCanvas trip={trip} />}
      {trip && (
        <a className="primary" href="#explore">
          Find demo parking near {trip.to.name}
        </a>
      )}
      {trip && (
        <details>
          <summary>Step-by-step directions</summary>
          <ol>
            {trip.leg.raw.legs
              .flatMap((l) => l.steps)
              .map((step, i) => (
                <li key={i}>
                  {step.maneuver.instruction} · {Math.round(step.distanceM)} m
                </li>
              ))}
          </ol>
        </details>
      )}
    </>
  )
}
function RouteCanvas({ trip }: { trip: Directions }) {
  const { map, el, bounds: boundsRef, failed } = useMap()
  useEffect(() => {
    if (!map || !trip) return
    map.clearShapes('direct-')
    map.clearMarkers()
    map.addMarker({
      id: 'start',
      kind: 'you',
      location: { lat: trip.from.lat, lng: trip.from.lng },
      title: trip.from.name,
    })
    map.addMarker({
      id: 'end',
      kind: 'destination',
      location: { lat: trip.to.lat, lng: trip.to.lng },
      title: trip.to.name,
    })
    map.drawLine('direct-trip', trip.leg.path, {
      colour: trip.walk ? '#007e60' : '#2465d5',
      width: 6,
      dotted: trip.walk,
    })
    boundsRef.current = trip.leg.path
    fit(map, boundsRef.current)
  }, [map, trip, boundsRef])
  return (
    <div className="navigation directMap">
      <div className="liveMap" ref={el} />
      {map ? (
        <>
          <Perspective />
          <div className="zoom">
            <button aria-label="Zoom in" onClick={() => map.zoomIn()}>
              <Plus />
            </button>
            <button aria-label="Zoom out" onClick={() => map.zoomOut()}>
              <Minus />
            </button>
          </div>
        </>
      ) : (
        <p>{failed ? 'Map unavailable' : 'Loading Mappls…'}</p>
      )}
    </div>
  )
}
