const roads = [
  'M-30 520L172 400 350 337 527 255 750 145 1040 75',
  'M-20 660L223 565 383 503 600 429 1010 245',
  'M305 -20L398 190 482 339 589 533 740 840',
  'M575 -20L616 137 681 282 775 480 1020 700',
  'M150 830L280 600 355 443 350 337 259 143 208 -20',
  'M-20 310L133 323 350 337 571 363 710 339 1020 376',
  'M-30 730L385 621 590 531 835 442 1010 461',
  'M-20 97L240 84 410 68 560 65 780 30',
  'M807 -20L830 119 884 300 912 458 939 820',
  'M-10 145L86 309 171 400 216 567 320 800',
  'M433 810L478 590 529 452 571 363 527 255 450 76 430 -10',
  'M-20 215L185 187 395 184 616 137 836 121 1050 148',
]
export function City() {
  return (
    <svg aria-hidden="true" className="city" viewBox="0 0 1000 800" preserveAspectRatio="none">
      <defs>
        <pattern
          id="blocks"
          width="164"
          height="122"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-23)"
        >
          <rect width="164" height="122" fill="#ecece8" />
          <path
            fill="#dedfdd"
            d="M7 8h32v13H23v16H7zM48 8h18v28H48zM8 43h58v6H8zM87 9h14v27H87zM107 8h39v18h-39zM117 34h32v15h-32zM8 72h18v36H8zM33 74h28v12H49v23H33zM82 70h41v19h-20v19H82zM131 74h19v30h-19z"
          />
          <path
            stroke="white"
            strokeWidth="5"
            fill="none"
            d="M0 0H164V122H0ZM75 0v54l-4 68M0 60h164M110 0v60"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#blocks)" />
      <path
        fill="#c5e5c2"
        d="M0 0H304L397 190 435 295 349 335 136 323 0 290ZM0 345l74 10 42 66L0 488ZM710 341l154-21 19 101-104 47zM825 0h175v84l-149 20zM350 656l108-31-34 175H292z"
      />
      <path
        stroke="#f6fcf3"
        strokeWidth="4"
        fill="none"
        d="M11 75Q315 112 350 334M104 0Q175 230 78 322M0 261Q292 226 310 0M0 125L293 306 398 192M142 322L233 126 348 94M771 341l52 102"
      />
      <path
        fill="#aad9ef"
        d="M0 44Q80 42 66 105T107 213Q90 262 46 218T0 194ZM1000 506Q907 534 957 603T1000 689Z"
      />
      {[15, 11].map((w) => (
        <g
          key={w}
          stroke={w === 15 ? '#d4d6d6' : 'white'}
          strokeWidth={w}
          fill="none"
          strokeLinejoin="round"
        >
          {roads.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      ))}
      <g fill="none" stroke="#ffda92" strokeWidth="7">
        <path d={roads[0]} />
        <path d={roads[2]} />
        <path d={roads[6]} />
      </g>
    </svg>
  )
}
