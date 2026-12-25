import { useEffect, useState, useEffectEvent, useRef } from 'react'
import type { MapplsNavigation, NavigationProgress, MapplsMap } from '@mapplsworld/maps-gl'
import { distanceM } from '@mapplsworld/sdk'
import { endpoints, type useSingleRoute } from './useRoutes'
import type { Trip } from '../services/journey'
import { route } from '../services/mappls'
import type { Point } from '../types'

type Session = {
  trip: Trip
  map: MapplsMap | null
  leg: ReturnType<typeof useSingleRoute>
  destination: string
  demo: boolean
  ready: boolean
  follow: boolean
  pitch: boolean
}
export function useGuidance({ trip, map, leg, destination, demo, ready, follow, pitch }: Session) {
  const { p, q, mode, booking } = trip
  const driving = mode === 'drive',
    confirmed = !!booking,
    preview = !confirmed && !demo
  const playback = useRef(0)
  const nav = useRef<MapplsNavigation | null>(null)
  const [reading, report] = useState<NavigationProgress>()
  const [paused, pause] = useState(false)
  const [arrived, arrive] = useState(false)
  const [speed, setSpeed] = useState(2)
  const [accuracy, precision] = useState<number>()
  const [notice, message] = useState('')
  const [attempt, retry] = useState(0)
  const lastDisplay = useRef(0)
  const latest = useRef<Point | null>(null)
  const [center, recenter] = useState(0)
  const onProgress = useEffectEvent((value: NavigationProgress) => {
    if (demo) {
      playback.current = value.fraction
      const now = performance.now()
      if (now - lastDisplay.current < 140 && value.fraction > 0 && value.fraction < 1) return
      lastDisplay.current = now
    }
    report(value)
    if (!demo && follow && map && latest.current)
      map.jumpTo({
        center: latest.current,
        zoom: driving ? 16.7 : 17.4,
        pitch: pitch ? 52 : 0,
        bearing: pitch ? value.bearing : 0,
        padding: { top: 180, bottom: 70, left: 0, right: 0 },
        duration: 0,
      })
  })
  const startPlayback = useEffectEvent((n: MapplsNavigation) => {
    n.setSpeed(speed)
    n.start()
    if (playback.current > 0) n.seek(playback.current)
    if (paused) n.pause()
  })
  useEffect(() => {
    if (!map || !leg?.leg) return
    const initial = leg.leg
    const renderer = map
    const { from, to, profile } = endpoints(q, p, confirmed, mode)
    let stopped = false,
      watch: number | undefined,
      runner: MapplsNavigation | undefined
    let reliable = false,
      accurate = false,
      lastFix = 0,
      lastRoute = 0,
      busy = false
    const abort = new AbortController()
    function stopWatch() {
      if (watch !== undefined) {
        navigator.geolocation.clearWatch(watch)
        watch = undefined
      }
    }
    async function redirect(location: Point) {
      if (stopped || demo || busy || Date.now() - lastRoute < 20000) return
      lastRoute = Date.now()
      busy = true
      message('Recalculating from your position…')
      try {
        const next = await route(location, to, profile, abort.signal)
        if (stopped) return
        runner?.setRoute(next.raw)
        renderer.drawLine('guidance', next.path, { colour: '#2465d5', width: 5 })
        runner?.updateLocation({ location: latest.current ?? location })
        message('Route updated from GPS')
      } catch {
        if (!stopped) message('Reroute unavailable. Showing the previous route.')
      } finally {
        busy = false
      }
    }
    function fix({ coords }: GeolocationPosition) {
      if (stopped || Date.now() - lastFix < 1000) return
      accurate = coords.accuracy <= 150
      const first = accurate && !reliable
      reliable ||= accurate
      if (!lastFix) runner?.start()
      lastFix = Date.now()
      const location = { lat: coords.latitude, lng: coords.longitude }
      latest.current = location
      precision(coords.accuracy)
      if (!busy) message(coords.accuracy > 80 ? 'Low GPS accuracy' : '')
      if (first && distanceM(from, location) > 75) void redirect(location)
      runner?.updateLocation({
        location,
        accuracyM: coords.accuracy,
        bearing: coords.heading ?? undefined,
        speedKmh: coords.speed == null ? undefined : coords.speed * 3.6,
      })
    }
    if (demo && !ready) return
    if (!demo) {
      // The underlying map uses a small framebuffer while Immersive is active.
      // Restore its dimensions before fitting the live route on mode changes.
      renderer.resize()
      renderer.drawLine('guidance', initial.path, { colour: '#2465d5', width: 5 })
      renderer.fitBounds(initial.path, {
        padding: 65,
        duration: 0,
        maxZoom: 17,
        pitch: renderer.getCamera().pitch,
      })
      renderer.addMarker({ id: 'goal', kind: 'destination', location: to, title: destination })
    }
    if (preview) return
    async function start() {
      const { MapplsNavigation } = await import('@mapplsworld/maps-gl')
      if (stopped) return
      const n = new MapplsNavigation(renderer, initial.raw, {
        simulate: demo,
        voice: false,
        useGeolocation: false,
        follow: false,
        speed: 2,
        offRouteThresholdM: 60,
      })
      nav.current = runner = n
      n.on('progress', (value) => {
        if (!stopped && (demo || latest.current)) onProgress(value)
      })
      n.on('offroute', (event) => {
        if (!stopped && accurate && !demo) void redirect(event.location)
      })
      n.on('arrive', () => {
        if (!stopped && (demo || accurate)) {
          arrive(true)
          stopWatch()
        }
      })
      if (demo) startPlayback(n)
      if (!demo) {
        if (!navigator.geolocation) {
          message('Geolocation unavailable on this device')
          return
        }
        watch = navigator.geolocation.watchPosition(
          fix,
          (error) => {
            if (stopped) return
            if (error.code === 1) stopWatch()
            message(
              error.code === 1
                ? 'Location permission denied. Enable location or switch to demo.'
                : 'Waiting for a reliable GPS fix.',
            )
          },
          { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
        )
      }
    }
    start().catch(() => {
      if (!stopped) message('Guidance unavailable. End navigation and try again.')
    })
    return () => {
      stopped = true
      abort.abort()
      stopWatch()
      runner?.stop()
      nav.current = null
      latest.current = null
    }
  }, [map, leg, mode, demo, q, p, confirmed, destination, attempt, ready, preview])

  useEffect(() => {
    nav.current?.setSpeed(speed)
  }, [speed])
  useEffect(() => {
    const loc = latest.current ?? nav.current?.progress?.location
    if (map && loc && follow && !demo)
      map.jumpTo({
        center: loc,
        zoom: driving ? 16.7 : 17.4,
        pitch: pitch ? 52 : 0,
        bearing: pitch ? (nav.current?.progress?.bearing ?? 0) : 0,
        padding: { top: 180, bottom: 70, left: 0, right: 0 },
      })
  }, [map, center, follow, pitch, driving, demo])
  function resetGuidance() {
    playback.current = 0
    lastDisplay.current = 0
    report(undefined)
    arrive(false)
    precision(undefined)
    message('')
  }
  function replay() {
    playback.current = 0
    nav.current?.seek(0)
    nav.current?.resume()
    pause(false)
    arrive(false)
  }
  function togglePause() {
    if (paused) nav.current?.resume()
    else nav.current?.pause()
    pause(!paused)
  }
  function retryGps() {
    message('')
    report(undefined)
    precision(undefined)
    retry((i) => i + 1)
  }
  return {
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
    liveFraction: () => (arrived ? 1 : playback.current),
  }
}
