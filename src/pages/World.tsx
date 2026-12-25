import { RoutePanel } from '../features/RoutePanel'
import { Origin, Destination, type TripProps } from '../features/Filters'
import { useEffect, useRef, useState } from 'react'
import { client, publicPoint, setup } from '../services/mappls'
import { useStore } from '../services/store'
import { confirmed, bookedQuery } from '../services/booking'
import { useSingleRoute } from '../hooks/useRoutes'
import { lazy, Suspense } from 'react'
import { MapplsCredit } from '../components/MapplsCredit'
import { ImmersiveStreet } from '../components/ImmersiveStreet'
import { solarMode } from '../utils/roadWorld'
import { useSceneQuality } from '../hooks/useSceneQuality'
import type { QualitySetting } from '@mapplsworld/immersive'
import type { Point, Parking, Query } from '../types'
const RoadSimulator = lazy(async () => ({
  default: (await import('../components/RoadSimulator')).RoadSimulator,
}))
const empty: Point[] = []
export function World({
  id,
  q,
  update,
  pick,
}: TripProps & { id?: string; pick: (id: string) => void }) {
  const { lots, bookings } = useStore()
  const [immersive, show] = useState(false)
  const p = lots.find((i) => i.id === id) ?? lots[0]
  const booking = bookings.find((b) => confirmed(b) && b.p.id === p.id)
  return (
    <>
      <h2>Start route</h2>
      {booking ? (
        <p>Using the confirmed trip for {booking.id}.</p>
      ) : (
        <>
          <Origin q={q} update={update} />
          <Destination key={q.destination} q={q} update={update} />
        </>
      )}
      <label>
        Parking environment
        <select value={p.id} onChange={(e) => pick(e.target.value)}>
          {lots.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </label>
      <RoutePanel key={p.id} p={p} q={q} world />
      <small>
        3D on the route map tilts the map. Immersive terrain and imagery load separately.
      </small>
      <button className="outline" aria-expanded={immersive} onClick={() => show(!immersive)}>
        {immersive ? 'Close immersive view' : 'Open immersive view'}
      </button>
      {immersive && (
        <Scene
          p={booking?.p ?? p}
          q={booking ? bookedQuery(booking, q.origin) : q}
          confirmed={!!booking}
          key={p.id + booking?.id}
          point={publicPoint(booking?.p ?? p, !!booking)}
        />
      )}
      <section>
        <h2>{p.area}</h2>
        <p>
          {p.category} · {p.capacity} spaces · {p.restriction}
        </p>
        <p>
          {booking?.p.entrance ??
            (p.category === 'Residential' ? 'Approximate public area' : p.entrance)}{' '}
          · Outdoor terrain and imagery only where available. Detailed 3D scenes were unavailable in
          the Bengaluru coverage check.
        </p>
      </section>
    </>
  )
}
function Scene({
  point,
  p,
  q,
  confirmed,
}: {
  point: Point
  p: Parking
  q: Query
  confirmed: boolean
}) {
  const frame = useRef<HTMLDivElement>(null)
  const [follow, track] = useState(true)
  const [street, switchScene] = useState(false)
  const [walk, choose] = useState(false)
  const [moving, play] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [lighting, light] = useState<'auto' | 'night' | 'day'>('auto')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const [quality, set] = useSceneQuality()
  const data = useSingleRoute(q, p, confirmed, walk ? 'walk' : 'drive')
  const path = data?.leg?.path ?? empty
  if (!client) return <p>{setup}</p>
  return (
    <div className="worldStage" ref={frame}>
      <div className="tools">
        <button aria-pressed={!street} onClick={() => switchScene(false)}>
          Mappls 3D
        </button>
        <button aria-pressed={street} onClick={() => switchScene(true)}>
          Street simulation
        </button>
      </div>
      <div className="tools">
        <select
          aria-label="Scene subject"
          value={walk ? 'walk' : 'drive'}
          onChange={(e) => choose(e.target.value === 'walk')}
        >
          <option value="drive">Cars</option>
          <option value="walk">Pedestrian</option>
        </select>
        <select
          aria-label="Scene lighting"
          value={lighting}
          onChange={(e) => light(e.target.value as typeof lighting)}
        >
          <option value="auto">Auto · IST</option>
          <option value="day">Day</option>
          <option value="night">Night</option>
        </select>
        <select
          aria-label="Rendering quality"
          value={quality}
          onChange={(e) => set(e.target.value as QualitySetting)}
        >
          <option value="auto">Auto quality</option>
          <option value="low">Low quality</option>
          <option value="medium">Medium quality</option>
          <option value="high">High quality</option>
          <option value="ultra">Ultra quality</option>
        </select>
        {!street && (
          <button aria-pressed={follow} onClick={() => track(!follow)}>
            {follow ? 'Overview' : 'Follow'}
          </button>
        )}
        <button onClick={() => play(!moving)}>{moving ? 'Pause motion' : 'Play motion'}</button>
        <button
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : frame.current?.requestFullscreen()
          }
        >
          Fullscreen
        </button>
      </div>
      <div className="viewer">
        {!data ? (
          <p role="status">Preparing route…</p>
        ) : street && path.length > 1 ? (
          <>
            <Suspense fallback={<p role="status">Loading street simulation…</p>}>
              <RoadSimulator
                path={path}
                preview
                fraction={0}
                mode={walk ? 'walk' : 'drive'}
                cameraMode={walk ? 'walk' : 'chase'}
                env={solarMode(lighting, now)}
                quality={quality}
                trafficDensity="medium"
                moving={moving}
                speedKmh={walk ? 5 : 24}
              />
            </Suspense>
            <div className="worldSource">
              <MapplsCredit /> · Simulated streets
            </div>
          </>
        ) : (
          <ImmersiveStreet
            key={String(walk)}
            point={point}
            follow={follow}
            path={path}
            walking={walk}
            quality={quality}
            lighting={solarMode(lighting, now)}
            traffic="medium"
            moving={moving}
          />
        )}
      </div>
      <small>
        {street
          ? 'Illustrative buildings and traffic on a Mappls route.'
          : path.length
            ? 'Simulated movement on a Mappls route. Try Street simulation where building detail is limited.'
            : data
              ? 'Terrain preview · Route unavailable'
              : 'Waiting for a route'}
      </small>
    </div>
  )
}
