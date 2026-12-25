import { useEffect, useState } from 'react'
import type { MapplsMap } from '@mapplsworld/maps-gl'
import type { Point } from '../types'

type Props = {
  map: MapplsMap
  location: Point | null
  bearing: number
  mode: 'drive' | 'walk' | 'return'
  moving: boolean
  traffic?: { id: string; location: Point; bearing: number }[]
}

export function NavActor({ map, location, bearing, mode, moving, traffic = [] }: Props) {
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    let raf = 0
    const sync = () => {
      setFrame((f) => (f + 1) % 100000)
      raf = requestAnimationFrame(sync)
    }
    raf = requestAnimationFrame(sync)
    return () => cancelAnimationFrame(raf)
  }, [])

  void frame
  if (!location) return null

  const cam = map.getCamera()
  const pos = map.project(location)
  const relBearing = bearing - cam.bearing
  const tilt = Math.min(62, Math.max(0, cam.pitch))
  const scale = Math.max(1.05, Math.min(1.65, (cam.zoom - 14) * 0.16 + 1.15))

  return (
    <div className="navOverlay" aria-hidden="true">
      {traffic.map((t) => {
        const tp = map.project(t.location)
        const tb = t.bearing - cam.bearing
        return (
          <div
            key={t.id}
            className="navTraffic"
            style={{
              transform: `translate(${tp.x}px, ${tp.y}px) translate(-50%, -50%) perspective(520px) rotateX(${tilt * 0.58}deg) rotateZ(${tb}deg) scale(${scale * 0.82})`,
            }}
          >
            <svg viewBox="0 0 44 78" width="32" height="56">
              <ellipse cx="22" cy="40" rx="16" ry="32" fill="rgba(7, 19, 36, 0.28)" />
              <rect x="7" y="8" width="30" height="62" rx="10" fill="#475569" stroke="#e2e8f0" strokeWidth="1.6" />
              <rect x="11" y="18" width="22" height="15" rx="4" fill="#94a3b8" />
              <rect x="11" y="44" width="22" height="12" rx="3" fill="#64748b" />
            </svg>
            <span className="trafficTag">Sim</span>
          </div>
        )
      })}

      <div
        className={`navActor ${mode === 'drive' ? 'car' : 'pedestrian'} ${moving ? 'moving' : ''}`}
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%) perspective(640px) rotateX(${tilt * 0.58}deg) rotateZ(${relBearing}deg) scale(${scale})`,
        }}
      >
        {mode === 'drive' ? (
          <svg viewBox="0 0 72 128" width="56" height="98" className="carModel">
            <ellipse cx="36" cy="66" rx="28" ry="56" fill="rgba(7, 19, 36, 0.38)" />
            <rect x="8" y="26" width="6" height="18" rx="2" fill="#0f172a" />
            <rect x="58" y="26" width="6" height="18" rx="2" fill="#0f172a" />
            <rect x="8" y="82" width="6" height="18" rx="2" fill="#0f172a" />
            <rect x="58" y="82" width="6" height="18" rx="2" fill="#0f172a" />
            <rect x="12" y="14" width="48" height="98" rx="16" fill="#0f2b46" stroke="#f8fafc" strokeWidth="2.2" />
            <rect x="16" y="20" width="40" height="24" rx="9" fill="#1e3a8a" opacity="0.6" />
            <path d="M18 38 C18 28, 54 28, 54 38 L50 56 L22 56 Z" fill="#38bdf8" opacity="0.9" />
            <rect x="20" y="54" width="32" height="30" rx="7" fill="#14b8a6" stroke="#ccfbf1" strokeWidth="1.4" />
            <path d="M21 84 L51 84 L53 98 C53 102, 19 102, 19 98 Z" fill="#1e293b" />
            <rect x="15" y="13" width="11" height="5" rx="2" fill="#fef08a" />
            <rect x="46" y="13" width="11" height="5" rx="2" fill="#fef08a" />
            <rect x="16" y="108" width="10" height="4" rx="2" fill="#ef4444" />
            <rect x="46" y="108" width="10" height="4" rx="2" fill="#ef4444" />
          </svg>
        ) : (
          <svg viewBox="0 0 56 56" width="46" height="46" className="pedModel">
            <circle cx="28" cy="30" r="18" fill="rgba(15, 43, 70, 0.28)" />
            <path d="M28 4 L37 18 L19 18 Z" fill="#14b8a6" />
            <circle cx="28" cy="28" r="12" fill="#0f2b46" stroke="#ffffff" strokeWidth="2.8" />
            <circle cx="28" cy="23" r="4.2" fill="#f8fafc" />
            <path d="M21 35 C21 30, 35 30, 35 35" stroke="#2dd4bf" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </svg>
        )}
      </div>
    </div>
  )
}
