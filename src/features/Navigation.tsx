import { shareRoute } from '../services/driverAssistant'
import { useEffect, useState } from 'react'
import { LocateFixed, Pause, Play, RotateCcw } from 'lucide-react'
import { useGuidance } from '../hooks/useGuidance'
import { useSingleRoute } from '../hooks/useRoutes'
import { endTrip, setPitch, type Trip, usePitch } from '../services/journey'
import { useMap } from '../hooks/useMap'
import { client } from '../services/mappls'
import { Perspective } from '../components/Perspective'
import { ImmersiveStreet } from '../components/ImmersiveStreet'
import { solarMode } from '../utils/roadWorld'
import { useSceneQuality } from '../hooks/useSceneQuality'
import type { QualityMode, TrafficDensity } from '../components/RoadSimulator'
import { MapplsCredit } from '../components/MapplsCredit'

type CamMode = 'immersive' | '2d' | '3d'

export function Navigation({ trip }: { trip: Trip }) {
  const { q, p, mode, booking } = trip
  const driving = mode === 'drive'
  const confirmed = !!booking
  const destination = mode === 'walk' ? q.destination : p.name
  const leg = useSingleRoute(q, p, confirmed, mode)
  const [follow, toggle] = useState(true)
  const pitch = usePitch()
  const [camMode, setCamMode] = useState<CamMode>(
    trip.demo ? 'immersive' : driving || pitch ? '3d' : '2d',
  )
  const [envPref, setEnvPref] = useState<'day' | 'night' | 'auto'>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('slotpilot.env') : null
    return saved === 'day' || saved === 'night' || saved === 'auto' ? saved : 'auto'
  })
  const [trafficDensity, setTrafficDensity] = useState<TrafficDensity>('medium')
  const [quality, setQuality] = useSceneQuality()
  const [clock, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const effectiveEnv = solarMode(envPref, clock)
  const { map, el, failed } = useMap(undefined, effectiveEnv)
  const demo = camMode === 'immersive'
  const preview = !confirmed && !demo
  const [ready, sceneReady] = useState(false)
  const {
    reading,
    paused,
    arrived,
    speed,
    setSpeed,
    accuracy,
    notice,
    center,
    recenter,
    resetGuidance,
    replay,
    togglePause,
    retryGps,
    liveFraction,
  } = useGuidance({ trip, map, leg, destination, demo, ready, follow, pitch })
  const [fallback, reason] = useState('')
  function choose(next: CamMode) {
    if (next === camMode) return
    if (demo !== (next === 'immersive')) {
      resetGuidance()
      sceneReady(false)
      toggle(true)
    }
    reason('')
    setCamMode(next)
    setPitch(next === '3d')
  }
  useEffect(() => {
    if (!map) return
    map.setLiveUpdates(!demo)
  }, [map, demo])
  useEffect(() => {
    if (!map || demo) return
    map.setLayerVisible('transit', true)
    map.setLayerVisible('poi', false)
    const style = effectiveEnv === 'night' ? 'night' : 'day'
    if (map.getStyle().id !== style) map.setStyle(style)
    map.setLighting({ hour: style === 'night' ? 21 : 10 })
  }, [map, effectiveEnv, demo])
  const state = failed
    ? 'Map unavailable'
    : !client
      ? 'Configure Mappls to start navigation'
      : leg && !leg.leg
        ? 'Mappls route unavailable'
        : fallback ||
          notice ||
          (preview
            ? 'Book and get owner approval for GPS navigation.'
            : demo && !ready
              ? 'Loading Mappls Immersive…'
              : !demo && accuracy === undefined
                ? 'Waiting for GPS permission and location…'
                : '')
  const progress = demo || accuracy !== undefined ? reading : undefined
  const remaining = arrived ? 0 : (progress?.distanceRemainingM ?? leg?.leg?.meters)
  const eta = progress?.eta
    ? new Date(progress.eta).toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : ''
  useEffect(
    () =>
      shareRoute({
        demo,
        destination,
        remaining,
        eta,
        turn:
          progress?.upcomingStep?.maneuver.instruction ??
          progress?.currentStep?.maneuver.instruction,
        metres: progress?.upcomingStep ? progress.distanceToManeuverM : undefined,
        arrived,
        notice: state,
      }),
    [demo, destination, remaining, eta, progress, arrived, state],
  )
  const path = leg?.leg?.path ?? []
  return (
    <div
      className={`guidance ${demo && ready ? 'sceneActive' : ''} ${effectiveEnv === 'night' ? 'night' : ''}`}
    >
      <div className="liveMap" ref={el} />
      {demo && path.length > 1 && (
        <ImmersiveStreet
          point={path[0]}
          path={path}
          walking={!driving}
          quality={quality}
          lighting={effectiveEnv}
          traffic={trafficDensity}
          onReady={() => {
            reason('')
            sceneReady(true)
          }}
          moving={ready && !paused && !arrived}
          liveFraction={liveFraction}
          fraction={arrived ? 1 : (progress?.fraction ?? 0)}
          follow={follow}
          recenter={center}
          onFailure={() => {
            reason('Immersive unavailable. Select another view to continue. ')
          }}
        />
      )}
      {!map && <p className="waitingMap">{state || 'Loading Mappls…'}</p>}
      <Perspective mode={camMode} choose={choose} preview={!confirmed} />
      <section className="instruction">
        <strong>
          {preview
            ? 'Route preview'
            : demo
              ? 'Demo Navigation · Simulated movement'
              : 'Live navigation · GPS'}{' '}
          · {driving ? 'Drive' : mode === 'return' ? 'Return on foot' : 'Walk'}
        </strong>
        <h2>
          {arrived
            ? 'Destination reached'
            : progress?.upcomingStep?.maneuver.instruction ||
              progress?.currentStep?.maneuver.instruction ||
              destination}
        </h2>
        <span>
          {progress?.upcomingStep && !arrived
            ? Math.round(progress.distanceToManeuverM) + ' m · '
            : ''}
          {destination}
        </span>
        {!demo && accuracy !== undefined && <span> · GPS ±{Math.round(accuracy)} m</span>}
        {progress?.speedKmh !== undefined && !arrived && (
          <span> · {Math.round(progress.speedKmh)} km/h</span>
        )}
        {state && <p role="status">{state}</p>}
        {!preview && !demo && notice && accuracy === undefined && (
          <button onClick={retryGps}>Retry GPS</button>
        )}
      </section>
      <section className="journeyTools">
        <div className="row">
          <b>
            {remaining === undefined
              ? 'Loading route'
              : Math.round(remaining) +
                ' m · ' +
                (arrived
                  ? 0
                  : Math.ceil(
                      (progress?.durationRemainingS ?? leg?.leg?.raw.durationS ?? 0) / 60,
                    )) +
                ' min'}{' '}
            {eta && '· ETA ' + eta + ' IST'}
          </b>
          <MapplsCredit />
        </div>
        <progress
          aria-label="Route progress"
          max={1}
          value={arrived ? 1 : (progress?.fraction ?? 0)}
        />
        <div className="tools">
          {!preview && (
            <>
              <button
                aria-label="Recenter"
                onClick={() => {
                  toggle(true)
                  recenter((i) => i + 1)
                }}
              >
                <LocateFixed />
              </button>
              <button aria-pressed={follow} onClick={() => toggle(!follow)}>
                Follow {follow ? 'on' : 'off'}
              </button>
            </>
          )}
          {demo && (
            <>
              <button disabled={!progress || arrived} onClick={togglePause}>
                {paused ? <Play /> : <Pause />}
                {paused ? 'Resume' : 'Pause'}
              </button>
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => setSpeed(+e.target.value)}
              >
                {[1, 2, 4, 8, 16, 32].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
              <button onClick={replay}>
                <RotateCcw />
                Reset
              </button>
            </>
          )}
          <select
            aria-label="Environment lighting"
            value={envPref}
            onChange={(e) => {
              const next = e.target.value as 'day' | 'night' | 'auto'
              setEnvPref(next)
              localStorage.setItem('slotpilot.env', next)
            }}
          >
            <option value="auto">Auto ({effectiveEnv === 'night' ? 'Night' : 'Day'})</option>
            <option value="day">Day</option>
            <option value="night">Night</option>
          </select>
          {demo && (
            <select
              aria-label="Traffic density"
              value={trafficDensity}
              onChange={(e) => setTrafficDensity(e.target.value as TrafficDensity)}
            >
              <option value="off">Traffic: Off</option>
              <option value="low">Traffic: Low</option>
              <option value="medium">Traffic: Medium</option>
              <option value="high">Traffic: High</option>
            </select>
          )}
          {demo && (
            <select
              aria-label="Graphics quality"
              value={quality}
              onChange={(e) => setQuality(e.target.value as QualityMode)}
            >
              <option value="auto">Quality: Auto</option>
              <option value="low">Quality: Low</option>
              <option value="medium">Quality: Medium</option>
              <option value="high">Quality: High</option>
              <option value="ultra">Quality: Ultra</option>
            </select>
          )}
        </div>
        <div className="tools">
          <button className="outline" onClick={() => endTrip()}>
            {preview
              ? 'Close preview'
              : demo
                ? 'End demo'
                : driving
                  ? 'End navigation'
                  : 'End walking navigation'}
          </button>
          {booking && driving && (
            <button className="primary" onClick={() => endTrip(true)}>
              Mark arrived
            </button>
          )}
        </div>
        <small>
          {demo
            ? 'Mappls Immersive · Simulated movement and traffic'
            : preview
              ? 'Illustrative parking location.'
              : 'GPS uses your device location. Parking is illustrative.'}
        </small>
      </section>
    </div>
  )
}
