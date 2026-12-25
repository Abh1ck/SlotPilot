import { useState } from 'react'
import { useStore } from '../services/store'
export function Insights() {
  const { lots: parking } = useStore()
  const [factor, set] = useState(0)
  const total = parking.reduce((sum, p) => sum + p.capacity, 0)
  const used = parking.reduce((sum, p) => sum + p.occupied, 0)
  const adjust = (n: number) => Math.min(100, Math.round(n * (1 + factor / 100)))
  const occupancy = adjust((used / total) * 100)
  return (
    <>
      <p>Simulated analytics · Bengaluru · {parking.length} illustrative sites</p>
      <div className="grid">
        <section>
          <p>Estimated occupancy</p>
          <strong className="metric">{occupancy}%</strong>
        </section>
        <section>
          <p>Demand for {total} spaces</p>
          <strong className="metric">{Math.round(used * (1 + factor / 100))} vehicles</strong>
        </section>
      </div>
      <section className="stack">
        <h2>Occupancy trend</h2>
        {[38, 59, 74, 65, 90, 53].map((n, i) => (
          <div className="bar" key={i}>
            {8 + i * 2}:00{' '}
            <meter max={100} value={adjust(n)} aria-label={'Occupancy at ' + (8 + i * 2)} />
            {adjust(n)}%
          </div>
        ))}
        <label>
          Simulate demand change · {factor}%
          <input
            type="range"
            min="-50"
            max="60"
            step="5"
            value={factor}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <button className="outline" onClick={() => set(0)}>
          Reset simulation
        </button>
      </section>
    </>
  )
}
