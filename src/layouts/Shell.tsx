import type { AssistantControls } from '../services/directions'
import { ProfileMenu } from '../components/ProfileMenu'
import { PillOit } from '../components/PillOit'
import { useStore } from '../services/store'
import { useState, type ReactNode } from 'react'
import {
  Ticket,
  Map,
  Route,
  Box,
  TrainFront,
  House,
  ChartNoAxesCombined,
  Settings,
  Bell,
  MapPin,
  PanelLeft,
  Menu,
  X,
  Info,
} from 'lucide-react'
import { Modal } from '../components/Controls'
const links = [
  ['explore', 'Explore Parking', Map],
  ['booking', 'My booking', Ticket],
  ['planner', 'Journey Planner', Route],
  ['directions', 'Directions', MapPin],
  ['world', '3D World', Box],
  ['ride', 'Park & Ride', TrainFront],
  ['shared', 'Shared Parking', House],
  ['insights', 'Urban Insights', ChartNoAxesCombined],
  ['welcome', 'Welcome', Info],
  ['settings', 'Settings', Settings],
] as const
export function Shell({
  page,
  children,
  selected,
  navigating,
  controls,
}: {
  controls: AssistantControls
  page: string
  children: ReactNode
  selected?: string
  navigating: boolean
}) {
  const { profile, bookings } = useStore()
  const [open, toggle] = useState(false)
  const [notice, show] = useState(false)
  return (
    <div
      className={'shell ' + (open ? 'expanded' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') toggle(false)
      }}
    >
      <header>
        <button
          className="menu"
          aria-expanded={open}
          aria-label="Toggle navigation"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <a href="#welcome" className="brand" onClick={() => toggle(false)}>
          <img src="/favicon.svg" alt="" />
          Slot<span>Pilot</span>
        </a>
        <div className="location">
          <MapPin /> Bengaluru, IN
        </div>
        {!navigating && page !== 'directions' && <small className="demo">Demo parking</small>}
        <PillOit
          controls={controls}
          navigating={navigating}
          go={(hash) => {
            window.location.hash = hash
          }}
        />
        <button aria-label="Notifications" onClick={() => show(true)}>
          <Bell />
        </button>
        <ProfileMenu selected={selected} />
      </header>
      {open && (
        <button className="shade" aria-label="Close navigation" onClick={() => toggle(false)} />
      )}
      <nav aria-label="Main">
        <button
          className="collapse"
          aria-label="Toggle sidebar"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <PanelLeft />
          <span>Collapse</span>
        </button>
        {links.map(([url, title, Icon]) => (
          <a
            key={url}
            href={'#' + url}
            title={title}
            aria-label={title}
            aria-current={page === url ? 'page' : undefined}
            onClick={() => toggle(false)}
          >
            <Icon />
            <span>{title}</span>
          </a>
        ))}
      </nav>
      <main key={navigating ? 'guidance' : page} inert={open}>
        {children}
      </main>

      {notice && (
        <Modal title="Notifications" close={() => show(false)}>
          {profile.alerts && bookings.length > 0 && (
            <a href="#booking" onClick={() => show(false)}>
              Latest booking · {bookings[0].state}
            </a>
          )}
          <p>
            Parking inventory, prices, bookings and reviews are simulated. Mappls route estimates
            are labelled separately. Live parking alerts are unavailable.
          </p>
        </Modal>
      )}
    </div>
  )
}
