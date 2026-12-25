import { useState, useRef, useEffect, useEffectEvent } from 'react'
import type { MapplsMap } from '@mapplsworld/maps-gl'
import type { Point } from '../types'
import { apiKey, baseUrl, center, client } from '../services/mappls'
import { usePitch } from '../services/journey'
export function fit(map: MapplsMap, points: Point[]) {
  const node = map.getContainer()
  if (!node.clientWidth || !node.clientHeight || !points.length) return
  map.fitBounds(points, {
    padding: {
      top: node.closest('.navigation') ? 125 : Math.min(90, node.clientHeight * 0.22),
      left: 40,
      right: 40,
      bottom: node.closest('.navigation') ? 45 : Math.min(node.clientHeight * 0.45, 290),
    },
    duration: 0,
    maxZoom: 18,
    pitch: map.getCamera().pitch,
    bearing: map.getCamera().bearing,
  })
}

export function useMap(select?: (id: string) => void, style: 'day' | 'night' = 'day') {
  const initialStyle = useRef(style)
  const pitch = usePitch()
  const el = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapplsMap | null>(null)
  const [failed, setFailed] = useState(false)
  const bounds = useRef<Point[]>([])
  const clicked = useEffectEvent((id: string) => {
    select?.(id)
  })

  // The SDK owns this DOM node for its lifetime. Wait for a visible layout
  // (including mobile list/map switches) before allocating a WebGL context.
  useEffect(() => {
    if (!client || !el.current) return
    const node = el.current
    let disposed = false,
      starting = false
    let instance: MapplsMap | undefined
    let settled = false
    let timeout: number | undefined
    const observer = new ResizeObserver(() => {
      if (disposed || !node.clientWidth || !node.clientHeight) return
      if (instance?.isReady) {
        instance.resize()
        fit(instance, bounds.current)
      } else if (!starting) {
        starting = true
        timeout = window.setTimeout(fail, 25000)
        init().catch(fail)
      }
    })
    function dispose(failed = false) {
      if (disposed) return
      disposed = true
      observer.disconnect()
      clearTimeout(timeout)
      const map = instance
      if (!map) return
      // Let navigation detach first. Removing a loading GL style aborts its
      // sprite requests inside the renderer. Bound the wait for broken styles.
      if (settled || failed) {
        queueMicrotask(() => map.destroy())
        return
      }
      let destroyed = false
      const release = () => {
        if (destroyed) return
        destroyed = true
        clearTimeout(limit)
        map.destroy()
      }
      // ready() can resolve before the style sprites and tile indexes finish.
      const limit = setTimeout(release, 25000)
      map.on('idle', () => queueMicrotask(release))
    }
    function fail() {
      if (disposed) return
      // Let the SDK finish dispatching its style error before teardown.
      setFailed(true)
      setMap(null)
      dispose(true)
    }
    async function init() {
      const [{ MapplsMap }] = await Promise.all([
        import('@mapplsworld/maps-gl'),
        import('@mapplsworld/maps-gl/style.css'),
      ])
      if (disposed) return
      if (!node.clientWidth || !node.clientHeight) {
        starting = false
        clearTimeout(timeout)
        return
      }
      const m = new MapplsMap(node, {
        apiKey,
        apiBase: baseUrl,
        center,
        zoom: 14,
        style: initialStyle.current,
        // GL 1.7.1 uses a native text mark. Explicit credit avoids its legacy /v1/config request.
        credit: '© MAPPLS',
      })
      instance = m
      m.on('idle', () => {
        settled = true
      })
      m.on('style', () => {
        settled = false
      })
      m.on('error', (e) => {
        if (!m.isReady || e.code !== 'internal') fail()
      })
      m.on('marker-click', ({ id }) => {
        if (!disposed) clicked(id)
      })
      await m.ready()
      if (disposed) return
      clearTimeout(timeout)
      m.resize()
      setMap(m)
    }
    observer.observe(node)
    return () => dispose()
  }, [])

  useEffect(() => {
    if (!map) return
    map.setLayerVisible('buildings3d', pitch)
    map.jumpTo({ pitch: pitch ? 53 : 0, bearing: pitch ? 20 : 0 })
    if (bounds.current.length) fit(map, bounds.current)
  }, [map, pitch])
  return { map, el, failed, bounds }
}
