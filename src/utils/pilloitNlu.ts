export function parseQuery(input: string): {
  destination?: string
  duration?: number
  budget?: number
  intent:
    | 'route'
    | 'options'
    | 'help'
    | 'cancel'
    | 'unknown'
    | 'confirm'
    | 'navigate'
    | 'status'
    | 'park_ride'
    | 'insights'
    | 'book_best'
    | 'search'
} {
  const lower = input
    .toLowerCase()
    .trim()
    .replace(/[.?!।]+$/, '')
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?= hours?)/g, (w) =>
      String('zero one two three four five six seven eight nine ten'.split(' ').indexOf(w)),
    )
    .replace(/\b(one|two|three|four|five|a) hundred/g, (_, n) =>
      String(Math.max(1, 'zero one two three four five'.split(' ').indexOf(n)) * 100),
    )
    .replace(/दो घंटे/g, '2 hours')
    .replace(/रुपये/g, 'rupees')
    .replace(/बेस्ट बुक करो|पहला बुक करो/g, 'book first')
    .replace(/यू बी सिटी|यूबी सिटी|u b city/g, 'ub city')
    .replace(/इंदिरानगर/g, 'indiranagar')
    .replace(/शिवाजीनगर/g, 'shivajinagar')
  if (/\b(don't|do not|never|don't ever)\b/.test(lower)) return { intent: 'cancel' }
  if (
    /^(book|request|reserve)\b/.test(lower) &&
    /\b(first|second|third|option [123])\b/.test(lower)
  )
    return { intent: 'book_best' }
  if (/^(cancel|no|never mind|नहीं|रद्द करो)$/.test(lower)) return { intent: 'cancel' }
  if (
    /next turn|next step|direction now|which way|how (far|long)|when (will|do)|\beta\b|arrival|where am i|kitna (door|time)|कितनी दूर|कब पहुंच|अगला मोड़/.test(
      lower,
    )
  )
    return { intent: 'route' }
  if (
    /^(?:book|reserve|request) (?:the )?(?:cheapest|closest|lowest price|shortest walk)/.test(lower)
  )
    return { intent: 'book_best' }
  if (
    /other options|repeat options|which ones|cheapest|cheaper|lowest price|closest option|least walking|shortest walk|how much|second option|third option/.test(
      lower,
    )
  )
    return { intent: 'options' }
  if (/^(help|hello|hi|what can you do|मदद)$/.test(lower)) return { intent: 'help' }
  if (/बुकिंग/.test(lower)) return { intent: 'status' }
  if (/^(confirm|yes|haan|ha|book it|do it|हाँ|कन्फर्म)$/.test(lower)) {
    return { intent: 'confirm' }
  }
  if (/(navigate|take me|chalo|start nav|directions|raasta)/.test(lower)) {
    return { intent: 'navigate' }
  }
  if (/(status|my booking|booking status|kahan tak)/.test(lower)) {
    return { intent: 'status' }
  }
  if (
    !/parking (?:near|in|at)/.test(lower) &&
    /(park\s*(?:&|and)?\s*ride|metro|transit)/.test(lower)
  ) {
    return { intent: 'park_ride' }
  }
  if (/(insight|supply|demand|urban)/.test(lower)) {
    return { intent: 'insights' }
  }

  const durMatch = lower.match(/(\d+)\s*(?:hr|hrs|hour|hours|ghante|ghanta)/)
  const duration = durMatch ? Math.min(12, Math.max(1, Number(durMatch[1]))) : undefined

  const budgetMatch = lower.match(
    /(?:under|below|max|₹|rs\.?|rupees?)\s*(\d+)|(\d+)\s*(?:rupees?|rs\.?|₹|ke andar)/,
  )
  const budget = budgetMatch ? Number(budgetMatch[1] || budgetMatch[2]) : undefined

  let destination: string | undefined
  if (/ub\s*city/.test(lower)) destination = 'UB City, Bengaluru'
  else if (/indiranagar/.test(lower)) destination = 'Indiranagar, Bengaluru'
  else if (/mg\s*road/.test(lower)) destination = 'MG Road, Bengaluru'
  else if (/koramangala/.test(lower)) destination = 'Koramangala, Bengaluru'
  else if (/shivajinagar/.test(lower)) destination = 'Shivajinagar, Bengaluru'
  else
    destination = lower.match(
      /(?:parking|park) (?:near|at|in|around|for) (.+?)(?= (?:for|under|below|within) |$)/,
    )?.[1]
  if (/(book|reserve|request)\b/.test(lower) && !destination) {
    return { intent: 'book_best', duration, budget }
  }

  if (!destination && !/parking|park near|पार्किंग/.test(lower) && !duration && !budget)
    return { intent: 'unknown' }
  return { intent: 'search', destination, duration, budget }
}

export function rankCards<T extends { total: number; walkM: number }>(input: string, cards: T[]) {
  if (/shortest walk|closest|least walking/i.test(input))
    return [...cards].sort((a, b) => a.walkM - b.walkM || a.total - b.total)
  if (/cheapest|cheaper|lowest price/i.test(input))
    return [...cards].sort((a, b) => a.total - b.total || a.walkM - b.walkM)
  return cards
}
