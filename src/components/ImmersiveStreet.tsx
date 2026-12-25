import { streetActors } from './streetActors'
import { CarFront, Footprints } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { ImmersiveView, LayerStatus, QualitySetting } from '@mapplsworld/immersive'
import { apiKey, baseUrl } from '../services/mappls'
import type { Point } from '../types'
import {
  toLocalPath,
  streetPose,
  followDistance,
  followHeading,
  cameraRange,
} from '../utils/roadWorld'
import { drawBeams } from '../utils/headlights'
import { MapplsCredit } from './MapplsCredit'
import type { TrafficDensity, EnvMode } from './RoadSimulator'

type Props = {
  path: Point[]
  point: Point
  lighting: EnvMode
  quality: QualitySetting
  walking: boolean
  traffic: TrafficDensity
  fraction?: number
  liveFraction?: () => number
  moving: boolean
  follow?: boolean
  recenter?: number
  onReady?: () => void
  onFailure?: () => void
}
export function ImmersiveStreet(props: Props) {
  const pin = useRef<HTMLDivElement>(null)
  const beams = useRef<HTMLCanvasElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState('Loading Mappls 3D…')
  const [ready, show] = useState(false)
  const read = useEffectEvent(() => props)
  const {
    path,
    point: { lat, lng },
  } = props
  useEffect(() => {
    if (!host.current || !apiKey) return
    let disposed = false,
      view: ImmersiveView | undefined,
      frame = 0
    const pts = toLocalPath(path)
    const length = pts.at(-1)?.dist ?? 0
    const abort = new AbortController()
    let layout: ResizeObserver | undefined
    let viewport: IntersectionObserver | undefined
    let inView = true
    function visibility() {
      view?.setPaused(document.hidden || !inView)
    }
    document.addEventListener('visibilitychange', visibility)
    const preview = read().fraction === undefined
    const fail = () => {
      if (disposed) return
      clearTimeout(timeout)
      setStatus('Immersive view unavailable · Check WebGL 2 or coverage')
      read().onFailure?.()
    }
    const timeout = setTimeout(() => {
      if (!disposed) {
        setStatus('Still loading · Try Low quality')
      }
    }, 45000)
    let limited = true
    function coverage(s: LayerStatus) {
      if (s.sceneDetail) limited = s.sceneDetail !== 'detailed'
      if (disposed) return
      if (s.scene === 'unavailable' || s.sceneDetail === 'none')
        setStatus('Terrain and imagery only · No detailed buildings here')
      else if (s.scene === 'live')
        setStatus(s.sceneDetail === 'detailed' ? 'Mappls 3D' : 'Mappls 3D · Limited detail')
    }
    async function init() {
      const sdk = await import('@mapplsworld/immersive')
      if (disposed || !host.current) return
      if (!sdk.isSupported()) return fail()
      const initial = read()
      const startDistance = preview
        ? Math.max(length - (initial.walking ? 42 : 90), 0)
        : length * (initial.fraction ?? 0)
      const first = streetPose(path[0] ?? { lat, lng }, pts, startDistance)
      const origin = initial.follow && length ? first.position : { lat, lng }
      const pixelCap = (quality: QualitySetting) =>
        quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2
      const v = (view = new sdk.ImmersiveView(host.current, {
        apiKey,
        baseUrl,
        quality: initial.quality,
        lighting: initial.lighting,
        maxPixelRatio: pixelCap(initial.quality),
        restFps: 10,
        camera: {
          lookAt: origin,
          distanceM: initial.follow ? cameraRange(initial.walking, true) : 140,
          heading: initial.follow ? first.heading : 25,
          pitch: initial.follow ? -41 : -47,
        },
      }))
      let drawn = false,
        startMotion = Infinity,
        needsProjection = true
      let focus = first.position
      function projectFocus() {
        const marker = pin.current
        if (disposed || !marker || !length) return
        const { lng, lat } = focus
        const { x, y, visible } = v.worldToScreen({
          lng,
          lat,
          altitudeM: v.groundDrawnAt(lng, lat),
        })
        marker.hidden = !visible || y < 64
        if (!marker.hidden)
          marker.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'
      }
      v.on('viewchange', () => {
        projectFocus()
        needsProjection = true
      })
      v.on('load', () => {
        startMotion = 0
        needsProjection = true
      })
      v.on('firstpicture', () => {
        if (!disposed) {
          clearTimeout(timeout)
          drawn = true
          startMotion = Math.min(startMotion, performance.now() + 2500)
          show(true)
          read().onReady?.()
          setStatus('Loading street detail…')
          coverage(v.getStatus())
        }
      })
      v.on('status', coverage)
      v.on('error', () => {
        if (
          !disposed &&
          v.getStatus().terrain === 'unavailable' &&
          v.getStatus().imagery === 'unavailable'
        )
          fail()
      })
      const node = host.current
      viewport = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting
        visibility()
      })
      viewport.observe(node)
      if (!preview) {
        layout = new ResizeObserver(() => {
          if (disposed) return
          const mobile = node.clientWidth < 770
          v.setPadding(
            mobile
              ? { top: 180, bottom: Math.min(node.clientHeight * 0.36 + 42, 300) }
              : { left: Math.min(400, node.clientWidth * 0.35), bottom: 36 },
            { animate: false },
          )
        })
        layout.observe(node)
      }
      v.setLabelLevel('few')
      v.setEnhancedLook(initial.quality !== 'low')
      v.setNightLook(true)
      // Disable independent ambient crowds. The demo places a single coordinated set.
      v.setLayerVisible('life', false)
      for (const layer of [
        'buildings',
        'trees',
        'roads',
        'roadLines',
        'railLines',
        'figures',
      ] as const)
        v.setLayerVisible(layer, true)
      if (length)
        v.addLine(
          'journey',
          path.map((p) => [p.lng, p.lat] as [number, number]),
          {
            color: '#1383ff',
            widthPx: 5,
            widthM: 0.65,
            casing: '#e6f8ff',
            dashed: initial.walking,
            seeThrough: false,
          },
        )
      const updateActors = streetActors(v, origin, preview, length, abort.signal)
      let last = 0,
        elapsed = 0,
        following = false,
        reset = -1
      let distance = startDistance,
        heading = first.heading,
        range = cameraRange(initial.walking, true)
      let lastCrowd = -Infinity,
        lastPose = -1,
        lastBeams = -Infinity
      let previousTraffic: TrafficDensity | undefined
      let lighting = initial.lighting,
        quality = initial.quality
      function tick(now: number) {
        if (disposed) return
        frame = requestAnimationFrame(tick)
        const state = read()
        if (document.hidden || !inView) return
        const dt = Math.min((now - last) / 1000, 0.15)
        const changed =
          state.lighting !== lighting ||
          state.quality !== quality ||
          state.traffic !== previousTraffic ||
          following !== !!state.follow ||
          reset !== (state.recenter ?? 0)
        const target = preview ? 0 : length * (state.liveFraction?.() ?? state.fraction ?? 0)
        // Leave the SDK free to finish streaming tiles while resting.
        if (
          !needsProjection &&
          !changed &&
          !state.moving &&
          lastPose >= 0 &&
          (preview || Math.abs(target - distance) < 0.01)
        )
          return
        if (!changed && now - last < (quality === 'low' ? 32 : 15)) return
        last = now
        if (state.lighting !== lighting) v.setLighting((lighting = state.lighting), { easeMs: 400 })
        if (state.quality !== quality) {
          quality = state.quality
          v.setQuality(quality)
          v.setMaxPixelRatio(pixelCap(quality))
          v.setEnhancedLook(quality !== 'low')
        }
        if (!drawn || !length) return
        if (state.moving && now >= startMotion) elapsed += dt
        const span = Math.min(length, state.walking ? 42 : 90)
        const goal = preview
          ? length - span + ((elapsed * (state.walking ? 1.45 : 6)) % span)
          : target
        const snap = goal < distance || goal - distance > 24 || !state.moving
        distance = snap ? goal : followDistance(distance, goal, dt)
        const d = distance
        const pose = (m: number, offset = 0) => streetPose(path[0], pts, m, offset)
        const main = pose(d)
        const ahead = pose(Math.min(length, d + (state.walking ? 1 : 4)))
        heading = snap ? main.heading : followHeading(heading, ahead.heading, dt)
        range += (cameraRange(state.walking, limited) - range) * (1 - Math.exp(-dt * 2))
        if (state.follow && (changed || d !== lastPose)) {
          v.setCamera(
            { lookAt: main.position, pitch: limited ? -41 : -35, heading, distanceM: range },
            { animate: false },
          )
        } else if (preview && !state.follow && following) {
          v.setCamera({ lookAt: { lat, lng }, pitch: -48, heading: 25, distanceM: 155 })
        }
        following = !!state.follow
        reset = state.recenter ?? 0
        previousTraffic = state.traffic
        focus = main.position
        if (d !== lastPose) projectFocus()
        needsProjection = false
        if (!state.walking && d !== lastPose)
          v.setGameVehicle({ id: 'car', kind: 'vehicle.sedan', ...main })
        lastPose = d
        if (beams.current && !state.walking && now - lastBeams >= 48) {
          drawBeams(beams.current, v, lighting === 'night' && v.getStatus().scene === 'live')
          lastBeams = now
        }
        // Keep the focus vehicle smooth while limiting projection, station and crowd work.
        if (!changed && now - lastCrowd < (quality === 'low' ? 98 : 48)) return
        lastCrowd = now
        updateActors({ now, elapsed, span, d, pose, main, state })
      }
      frame = requestAnimationFrame(tick)
    }
    init().catch(fail)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', visibility)
      viewport?.disconnect()
      layout?.disconnect()
      abort.abort()
      cancelAnimationFrame(frame)
      clearTimeout(timeout)
      view?.destroy()
    }
  }, [lat, lng, path])
  return (
    <div className={'streetView' + (ready ? ' loaded' : '')}>
      <div ref={host} className="sceneHost" />
      {ready && !props.walking && props.lighting === 'night' && (
        <canvas ref={beams} aria-hidden="true" className="beams" />
      )}
      <div ref={pin} hidden aria-hidden="true" className="sceneFocus">
        {props.walking ? <Footprints size={16} /> : <CarFront size={17} />}
      </div>
      <div className="worldSource">
        <MapplsCredit /> · <span role="status">{status}</span>
      </div>
    </div>
  )
}
