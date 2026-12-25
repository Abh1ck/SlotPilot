import type { Parking } from '../types'
// Original parking illustration
export function LotArt({ p }: { p: Parking }) {
  const roof =
    p.category === 'Mall' || (p.category === 'Commercial' && p.id !== 'v' && !p.id.endsWith('-1'))
  const car = p.rate >= 50 ? '#f7fcff' : p.rate >= 40 ? '#42bcd9' : '#ffc842'
  return (
    <svg
      className="lotArt"
      viewBox="0 0 144 112"
      role="img"
      aria-label="Illustrative parking scene"
    >
      <rect width="144" height="112" fill={roof ? '#304054' : '#b7e1ef'} />
      {roof ? (
        <>
          <path d="M0 0L50 45H98L144 0" fill="#5c7181" />
          <path d="M0 12H144M32 31H112" stroke="#333e45" strokeWidth="7" />
          <path d="M25 18h28m34 0h28M56 37h32" stroke="white" strokeWidth="4" />
        </>
      ) : (
        <>
          <path d="M0 68V8H35V39H53V20H101V50H144V68" fill="#c6b399" />
          <path d="M6 17h20m33 14h34M6 30h20" stroke="#4f626a" strokeWidth="7" />
          <circle cx="121" cy="39" r="28" fill="#588364" />
        </>
      )}
      {!roof && (
        <g>
          <path d="M0 62V19h30v43M36 62V4h28v58m9 0V25h28v37" fill="#f4d3ae" />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M5 ${27 + i * 11}h18m19 -12h17m18 16h18`}
              stroke="#447186"
              strokeWidth="6"
            />
          ))}
          <circle cx="121" cy="37" r="25" fill="#298472" />
          <circle cx="103" cy="43" r="15" fill="#66af76" />
          <circle cx="15" cy="47" r="18" fill="#4d9c71" />
          {p.category === 'Metro' && (
            <g>
              <path d="M0 35h144" stroke="#4a617a" strokeWidth="7" />
              <rect x="14" y="9" width="122" height="22" rx="6" fill="white" />
              <path d="M18 26h113" stroke="#9860bd" strokeWidth="5" />
              <path d="M20 17h108" stroke="#174259" strokeWidth="8" strokeDasharray="13 3" />
            </g>
          )}
        </g>
      )}
      <path fill="#596e7a" d="M0 61H144V112H0z" />
      <path
        stroke="#ffe8aa"
        strokeWidth="2"
        d="M0 104L46 62M98 62l45 43M65 62L46 112M80 62l20 50"
      />
      {[14, 117].map((x) => (
        <g key={x} transform={'translate(' + x + ' 59)'}>
          <rect x="-11" y="-41" width="16" height="53" fill="#d2d0c4" />
          <rect x="-11" y="-15" width="16" height="19" fill="#fbb754" />
          <rect x="-12" y="-35" width="18" height="18" fill="#215790" />
          <text x="-8" y="-21" fill="white" fontWeight="bold">
            P
          </text>
        </g>
      ))}
      <ellipse cx="72" cy="87" rx="34" ry="6" fill="#24313c" />
      <rect x="44" y="76" width="9" height="12" rx="3" fill="#162835" />
      <rect x="91" y="76" width="9" height="12" rx="3" fill="#162835" />
      <path d="M43 84V67l9-15h39l10 15v17Z" fill={car} />
      <path d="M49 66l6-11h33l7 11Z" fill="#243643" />
      <path stroke="#fa443e" strokeWidth="5" d="M44 72h13m30 0h13" />
      <path d="M57 65l8-9h13l-9 9" fill="#70aec4" opacity=".52" />
      <path d="M51 81h41" stroke="#142b4099" strokeWidth="3" />
      <rect x="65" y="75" width="14" height="6" fill="#fafafa" />
    </svg>
  )
}
