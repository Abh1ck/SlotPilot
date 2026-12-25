import { useId } from 'react'

// Original Bengaluru auto-rickshaw. Each copy has independent paint references.
export function PilotAuto({ wave = false }: { wave?: boolean }) {
  const id = useId()
  return (
    <svg className="pilotAuto" viewBox="0 0 124 112" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'roof'} x2="0" y2="1">
          <stop stopColor="#fff09a" />
          <stop offset=".48" stopColor="#ffcf39" />
          <stop offset="1" stopColor="#ff9b0d" />
        </linearGradient>
        <linearGradient id={id + 'body'} x2="0" y2="1">
          <stop stopColor="#56ebbb" />
          <stop offset=".48" stopColor="#00bb86" />
          <stop offset="1" stopColor="#008364" />
        </linearGradient>
      </defs>
      <ellipse cx="55" cy="104" rx="41" ry="5" fill="#072e3f" opacity=".15" />
      <g stroke="#102d40" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <rect x="19" y="77" width="16" height="24" rx="6" fill="#163448" />
        <rect x="75" y="77" width="16" height="24" rx="6" fill="#163448" />
        <rect x="45" y="86" width="20" height="20" rx="6" fill="#224158" />
        <path d="M51 98v4m8-4v4" stroke="#61818d" strokeWidth="2" />
        <g className={wave ? 'pilotWave' : ''}>
          <path d="M86 78Q108 81 107 56" strokeWidth="9" />
          <path d="M86 78Q108 81 107 56" stroke="#00b888" strokeWidth="4" />
          <path
            fill="white"
            strokeWidth="2.5"
            d="M100 57c-6-5-7-10-4-11 2-1 4 1 6 3l-1-11c0-4 5-4 6 0l1 6 2-10c1-4 6-2 5 2l-1 9 3-4c3-3 6 0 4 4l-4 10c-2 6-12 8-17 2Z"
          />
          <path d="M103 50q6-3 8 3" strokeWidth="2" />
        </g>
        <path fill="#ffb61f" d="m17 62 3-32Q21 14 55 14t35 16l3 32z" />
        <path d="m19 56-9-9m81 9 7-9" />
        <rect x="3" y="37" width="11" height="15" rx="5" fill="#1fc498" />
        <rect x="94" y="36" width="8" height="13" rx="4" fill="#1fc498" />
        <path fill="#102d40" d="M24 58q0-27 7-29h48q7 2 7 29Z" />
        <path d="m27 48 12-14h14L31 56h-5z" fill="#31596a" stroke="none" />
        <path fill={'url(#' + id + 'roof)'} d="M15 30C16 12 30 8 55 8s38 4 40 22q-40-5-80 0Z" />
        <path d="M25 19q8-7 24-6" stroke="#fff4ab" />
        <rect x="44" y="3" width="22" height="12" rx="4" fill="#fff5c2" />
        <path d="M50 9h10" strokeWidth="3" />
        <g className="autoEyes" fill="#fff" stroke="none">
          {[39, 71].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="43" rx="6" ry="8" />
              <ellipse cx={x + 1} cy="44" rx="3.8" ry="5.5" fill="#0b2c43" />
              <circle cx={x + 2} cy="41" r="1.7" />
            </g>
          ))}
        </g>
        <path
          d="M27 55q-13 0-14 13v14q1 9 15 9h54q14 0 15-9V68Q95 55 83 55Z"
          fill={'url(#' + id + 'body)'}
        />
        <path d="M19 63q3-5 11-5h50" stroke="#95ffe3" strokeWidth="2" />
        <path d="M46 65q9 12 18 0z" fill="#fff" strokeWidth="2.3" />
        {[28, 82].map((x) => (
          <g key={x}>
            <circle cx={x} cy="72" r="8" fill="#fff8bd" />
            <circle cx={x - 1} cy="70" r="4" fill="#fff" stroke="none" />
          </g>
        ))}
        <path d="M13 84q42 7 84 0" strokeWidth="6" />
        <path d="M13 84q42 7 84 0" stroke="#c7e2e7" strokeWidth="2" />
        <rect x="40" y="81" width="30" height="12" rx="3" fill="#ffcf39" />
        <path d="M46 87h2m5 0h11" strokeWidth="2" />
      </g>
    </svg>
  )
}
