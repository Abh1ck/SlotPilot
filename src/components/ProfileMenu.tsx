import { useEffect, useRef, useState } from 'react'
import { useStore } from '../services/store'
export function ProfileMenu({ selected }: { selected?: string }) {
  const { profile, garage } = useStore()
  const [open, show] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const vehicle = garage.find((v) => v.id === (selected ?? profile.defaultId))
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
  const photo = profile.photo ? <img src={profile.photo} alt="" /> : initials
  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) show(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  return (
    <div
      ref={ref}
      className="profileMenu"
      onKeyDown={(e) => {
        if (e.key === 'Escape') show(false)
      }}
    >
      <button
        className="avatar"
        aria-expanded={open}
        aria-label="Driver profile"
        onClick={() => show(!open)}
      >
        {photo}
      </button>
      {open && (
        <div className="dropdown">
          <div className="row">
            <span className="avatar">{photo}</span>
            <div>
              <strong>{profile.name}</strong>
              <p>{profile.email || 'No email added'}</p>
              <p>
                {vehicle?.nickname} · {vehicle?.registration}
              </p>
            </div>
          </div>
          {Object.entries({
            'Edit profile': 'settings/profile',
            'My vehicles': 'settings/vehicles',
            'My bookings': 'settings/history',
            'Saved parking': 'settings/saved',
            'Owner mode': 'shared',
            Settings: 'settings',
          }).map(([label, path]) => (
            <a
              key={path}
              href={'#' + path}
              onClick={() => {
                show(false)
                requestAnimationFrame(() =>
                  document.getElementById(path.split('/')[1])?.scrollIntoView(),
                )
              }}
            >
              {label}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
