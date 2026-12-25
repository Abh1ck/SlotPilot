import { useState, useEffect } from 'react'
import type { TripProps } from './Filters'
import { istNow, arrivalValid, endTime } from '../utils/schedule'

export function Schedule({ q, update }: TripProps) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 10000)
    return () => clearInterval(id)
  }, [])
  const [date, time] = q.arrival.split('T')
  const [hour, minute] = time.split(':')
  const part = +hour >= 12 ? 'PM' : 'AM'
  const pad = (x: number) => String(x).padStart(2, '0')
  function change(h: number, m: string, period: string) {
    update({ arrival: date + 'T' + pad((h % 12) + (period === 'PM' ? 12 : 0)) + ':' + m })
  }
  return (
    <div className="schedule">
      <div className="when">
        <label>
          Arrival · IST
          <input
            type="date"
            min={istNow(0, now).slice(0, 10)}
            value={date}
            onChange={(e) => {
              if (e.target.value) update({ arrival: e.target.value + 'T' + time })
            }}
          />
        </label>
        <label>
          Time
          <span className="clockFields">
            <select
              aria-label="Arrival hour"
              value={+hour % 12 || 12}
              onChange={(e) => change(+e.target.value, minute, part)}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
            :
            <select
              aria-label="Arrival minute"
              value={minute}
              onChange={(e) => change(+hour, e.target.value, part)}
            >
              {Array.from({ length: 60 }, (_, i) => (
                <option key={i}>{pad(i)}</option>
              ))}
            </select>
            <select
              aria-label="AM or PM"
              value={part}
              onChange={(e) => change(+hour, minute, e.target.value)}
            >
              <option>AM</option>
              <option>PM</option>
            </select>
          </span>
        </label>
      </div>
      <div className="quick">
        {[0, 15, 30, 60].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => {
              set(Date.now())
              update({ arrival: istNow(n) })
            }}
          >
            {n ? '+' + n + ' min' : 'Arrive now'}
          </button>
        ))}
      </div>
      <div className="stay">
        <label>
          Duration
          <select
            aria-label="Duration"
            value={q.duration}
            onChange={(e) => update({ duration: +e.target.value })}
          >
            {[1, 2, 3, 4, 6, 8, 12, 24].map((n) => (
              <option key={n} value={n}>
                {n} hr
              </option>
            ))}
          </select>
        </label>
        {arrivalValid(q.arrival, now) ? (
          <small>Ends {endTime(q.arrival, q.duration)} IST</small>
        ) : (
          <small role="alert">Choose a future arrival or Arrive now.</small>
        )}
      </div>
    </div>
  )
}
