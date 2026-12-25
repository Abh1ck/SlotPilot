import { useState } from 'react'
import {
  Flag,
  Plus,
  Minus,
  LocateFixed,
  Layers,
  Navigation,
  TreePine,
  TrainFront,
} from 'lucide-react'
import { City } from '../components/City'
import { MapplsCredit } from '../components/MapplsCredit'
import type { Parking } from '../types'
import { destinations } from '../data/parking'

export function MapPreview({
  items,
  selected,
  select,
  destination,
  alternate = false,
  route = true,
}: {
  items: Parking[]
  selected?: Parking
  select: (id: string) => void
  destination: string
  alternate?: boolean
  route?: boolean
}) {
  const [scale, zoom] = useState(1)
  const place = destinations.find((d) => d.name === destination) ?? destinations[0]
  const target = place.label ?? place
  const point = (x: number, y: number) => ({ left: x + '%', top: y + '%' })
  return (
    <div className="map">
      <div
        className="scene"
        style={{
          transform: 'scale(' + scale + ')',
          transformOrigin: (selected?.x ?? 50) + '% ' + (selected?.y ?? 50) + '%',
        }}
      >
        <City />
        <span className="park" style={point(11, 18)}>
          <TreePine />
          Cubbon Park
        </span>
        <span style={point(66, 12)}>
          <TrainFront /> MG Road
        </span>
        <span className="district" style={point(71, 59)}>
          ASHOK NAGAR
        </span>
        <span className="district" style={point(32, 74)}>
          SAMPANGI RAMA NAGARA
        </span>
        <span className="road" style={point(41, 35)}>
          Kasturba Road
        </span>
        <span className="road" style={point(45, 58)}>
          Vittal Mallya Road
        </span>
        <span className="road vertical" style={point(67, 33)}>
          Lavelle Road
        </span>
        <span className="here" aria-label="Demo origin" style={point(13, alternate ? 69 : 47)}>
          <Navigation />
        </span>
        {route && selected && (
          <svg className="trace" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline
              fill="none"
              points={
                (alternate ? '13,69 22,59 ' : '13,47 17,50 35,42 ') + selected.x + ',' + selected.y
              }
              stroke="#2563eb"
            />
            <line
              x1={selected.x}
              y1={selected.y}
              x2={target.x}
              y2={target.y}
              stroke="#008563"
              strokeDasharray="1 1"
            />
          </svg>
        )}
        <div className="flag" style={point(target.x, target.y)}>
          <Flag fill="white" />
          <strong>{destination.split(',')[0]}</strong>
        </div>
        {items.map((p) => (
          <button
            key={p.id}
            style={point(p.x, p.y)}
            className={'pin ' + (selected === p ? 'chosen' : '')}
            aria-pressed={selected === p}
            aria-label={p.name + ' ₹' + p.rate + ' per hour'}
            onClick={() => select(p.id)}
          >
            ₹{p.rate}
          </button>
        ))}
      </div>
      <div className="demoSource">
        <MapplsCredit />
      </div>
      <div className="mapTag">
        <Layers />
        Demo map
      </div>
      {
        <div className="zoom">
          <button aria-label="Zoom in" disabled={scale >= 1.6} onClick={() => zoom(scale + 0.25)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" disabled={scale <= 1} onClick={() => zoom(scale - 0.25)}>
            <Minus />
          </button>
          <button aria-label="Reset view" onClick={() => zoom(1)}>
            <LocateFixed />
          </button>
        </div>
      }
    </div>
  )
}
