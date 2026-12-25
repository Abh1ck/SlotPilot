import { useEffect, useState, useMemo } from 'react'
import type { Query, Parking } from '../types'
import { useMap, fit } from '../hooks/useMap'
import { useRoutes } from '../hooks/useRoutes'
import { Perspective } from '../components/Perspective'
import { client, target, origins, publicPoint } from '../services/mappls'
import { MapPreview } from './MapPreview'
import { Plus, Minus } from 'lucide-react'

type Props = {
  items: Parking[]
  p?: Parking
  q: Query
  select: (id: string) => void
  confirmed?: boolean
  mode?: 'drive' | 'walk'
}

export function RouteMap({ items, p, q, select, confirmed, mode }: Props) {
  const {
    el,
    map,
    failed,
    bounds: boundsRef,
  } = useMap((id) => {
    if (items.some((i) => i.id === id)) select(id)
  })
  const { drive: car, walk: foot, pending, at } = useRoutes(q, p, confirmed)
  const start = q.origin ?? origins[0]
  const end = target(q)
  const lot = useMemo(() => p && publicPoint(p, confirmed), [p, confirmed])
  const id = p?.id
  const { lat: fromLat, lng: fromLng, name } = start
  const { lat: toLat, lng: toLng } = end
  const lat = lot?.lat,
    lng = lot?.lng
  useEffect(() => {
    if (!map) return
    map.clearMarkers()
    map.addMarker({
      id: 'start',
      location: { lat: fromLat, lng: fromLng },
      kind: 'you',
      title: name,
    })
    map.addMarker({
      id: 'end',
      location: { lat: toLat, lng: toLng },
      kind: 'destination',
      title: q.destination,
    })
    for (const i of items) {
      map.addMarker({
        id: i.id,
        location: i.id === id && lot ? lot : publicPoint(i),
        selected: i.id === id,
        colour: i.id === id ? '#008563' : '#142639',
        label: '₹' + i.rate,
        title: i.name,
      })
    }
  }, [map, items, id, lot, confirmed, fromLat, fromLng, toLat, toLng, name, q.destination])

  useEffect(() => {
    if (!map) return
    map.clearShapes('trip-')
    boundsRef.current = []
    if (lat === undefined || lng === undefined) return
    if (car && mode !== 'walk')
      map.drawLine('trip-drive', car.path, { colour: '#2465d5', width: 6 })
    if (foot && mode !== 'drive')
      map.drawLine('trip-walk', foot.path, { colour: '#007e60', dotted: true })
    boundsRef.current = [
      { lat, lng },
      ...(mode === 'walk' ? [] : [{ lat: fromLat, lng: fromLng }, ...(car?.path ?? [])]),
      ...(mode === 'drive' ? [] : [{ lat: toLat, lng: toLng }, ...(foot?.path ?? [])]),
    ]
    fit(map, boundsRef.current)
  }, [map, car, foot, boundsRef, lat, lng, fromLat, fromLng, toLat, toLng, mode])
  const data = { drive: car, walk: foot }
  const status = failed
    ? 'Map unavailable · Schematic'
    : !client
      ? 'Demo route'
      : pending
        ? 'Checking Mappls…'
        : mode
          ? (mode === 'drive' ? car : foot)
            ? 'Mappls route'
            : 'Demo estimate'
          : car && foot
            ? 'Mappls route'
            : car
              ? 'Mappls drive · Demo walk'
              : foot
                ? 'Demo drive · Mappls walk'
                : 'Routing unavailable · Demo estimates'
  const drive = data?.drive?.minutes ?? p?.drive ?? 0
  const walk = data?.walk?.minutes ?? p?.walk ?? 0
  const [time] = useState(Date.now)
  const eta = new Date((at || time) + (mode === 'walk' ? walk : drive) * 60000).toLocaleTimeString(
    'en-IN',
    {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    },
  )
  return (
    <>
      <div className="liveMap" ref={el} />
      {!map ? (
        <MapPreview
          items={items}
          selected={p}
          select={select}
          destination={q.destination}
          alternate={!!q.origin}
        />
      ) : (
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
      )}
      {p && (
        <div className="tripLine" role="status">
          <strong>
            {status} · {mode === 'walk' ? 'Walk' : 'Drive'} ETA {eta} IST
          </strong>
          <br />
          {mode !== 'walk' && (
            <>
              {((data.drive?.meters ?? drive * 300) / 1000).toFixed(1)} km drive · {drive} min
            </>
          )}
          {!mode && ' · '}
          {mode !== 'drive' && (
            <>
              {(data.walk?.meters ?? walk * 75).toFixed(0)} m walk · {walk} min
            </>
          )}
        </div>
      )}
    </>
  )
}
