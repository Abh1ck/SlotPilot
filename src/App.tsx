import { DirectionsPage } from './pages/Directions'
import type { Directions, AssistantControls } from './services/directions'
import { useJourney, clearTrip } from './services/journey'
import { Navigation } from './features/Navigation'
import { useOptions } from './hooks/useOptions'
import { useState, useEffect } from 'react'
import { Shell } from './layouts/Shell'
import { usePage } from './hooks/usePage'
import { Explore } from './pages/Explore'
import { Planner, Welcome, Ride } from './pages/Mobility'
import { Account } from './pages/Account'
import { World } from './pages/World'
import { Owner } from './pages/Owner'
import { Insights } from './pages/Community'
import { BookingPage } from './pages/Booking'
import { initialQuery } from './utils/search'
import { useStore, change } from './services/store'
import type { Query } from './types'
import './styles/pages.css'
import './styles/app.css'
import './styles/mobility.css'
import './styles/parking.css'
import './styles/navigation.css'
import './styles/world.css'
import './styles/directions.css'
import './styles/motion.css'
const titles: Record<string, string> = {
  directions: 'Directions',
  planner: 'Journey Planner',
  world: '3D World',
  ride: 'Park & Ride',
  shared: 'Shared Parking',
  insights: 'Urban Insights',
  settings: 'Driver account',
  booking: 'My booking',
}
export default function App() {
  const [page, section] = usePage().split('/')
  const trip = useJourney()
  const show = trip && ['booking', 'world', 'explore'].includes(page)
  const { profile, garage, lots, bookings } = useStore()
  const [id, pick] = useState('')
  const [q, set] = useState<Query>(() => {
    const v = garage.find((v) => v.id === profile.defaultId) ?? garage[0]
    return {
      ...initialQuery(),
      vehicle: v.type,
      vehicleId: v.id,
      budget: profile.budget,
      priority: profile.priority,
    }
  })
  const [direct, setDirect] = useState<Directions>()
  const controls: AssistantControls = {
    query: q,
    preview: direct,
    plan: (next, lot, route) => {
      set(next)
      pick(lot ?? '')
      setDirect(route)
    },
  }
  const items = useOptions(q, lots)
  const selection = items.find((i) => i.id === id) ?? items[0]
  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView()
  }, [section, page])
  useEffect(() => {
    if (!trip) return
    const booking = bookings.find((b) => b.id === trip.booking?.id)
    if (!show && booking?.state === 'Navigating') change(booking.id, 'Accepted')
    if (
      !show ||
      (trip.booking && booking?.state !== (trip.mode === 'drive' ? 'Navigating' : 'Parking active'))
    )
      clearTrip()
  }, [show, trip, bookings])
  const update = (patch: Partial<Query>) => {
    if ('origin' in patch || 'destination' in patch || 'target' in patch) setDirect(undefined)
    set((prev) => ({ ...prev, ...patch }))
  }
  function choose(query: Query, id: string) {
    set(query)
    setDirect(undefined)
    pick(id)
    location.hash = 'explore'
  }
  return (
    <Shell controls={controls} page={page} selected={q.vehicleId} navigating={!!show}>
      {show ? (
        <Navigation trip={trip} />
      ) : page === 'welcome' ? (
        <Welcome />
      ) : !Object.hasOwn(titles, page) ? (
        <Explore items={items} q={q} update={update} id={id} pick={pick} />
      ) : (
        <div className="page stack">
          <h1>{titles[page]}</h1>
          {page === 'directions' && <DirectionsPage controls={controls} trip={direct} />}
          {page === 'planner' && <Planner items={items} q={q} update={update} />}
          {page === 'world' && <World id={id || selection?.id} q={q} update={update} pick={pick} />}
          {page === 'ride' && <Ride q={q} />}
          {page === 'shared' && <Owner />}
          {page === 'insights' && <Insights />}
          {page === 'booking' && <BookingPage choose={choose} origin={q.origin} />}
          {page === 'settings' && <Account update={update} choose={(id) => choose(q, id)} />}
        </div>
      )}
    </Shell>
  )
}
