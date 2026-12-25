const pages: [RegExp, string, string][] = [
  [/vehicle|garage/, 'settings/vehicles', 'Vehicles'],
  [/history|past bookings/, 'settings/history', 'Booking history'],
  [/saved|favourite|favorite/, 'settings/saved', 'Saved parking'],
  [/profile/, 'settings/profile', 'Driver profile'],
  [/settings|account|preferences/, 'settings', 'Settings'],
  [/booking|reservation|requests/, 'booking', 'My booking'],
  [/planner|plan (?:my )?journey/, 'planner', 'Journey Planner'],
  [/3\s*d|three d|immersive/, 'world', '3D World'],
  [/park (?:and |& )?ride|transit/, 'ride', 'Park and Ride'],
  [/shared|owner|residential/, 'shared', 'Shared Parking'],
  [/insights|demand/, 'insights', 'Urban Insights'],
  [/welcome|home page/, 'welcome', 'Welcome'],
  [/explore|parking list|^parking$|^home$/, 'explore', 'Explore Parking'],
]
export type RouteRequest = { from?: string; to?: string; walk: boolean }
export function command(raw: string): { page: string; title: string } | RouteRequest | undefined {
  const t = raw
    .toLowerCase()
    .replace(/[,.?!।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(
      /^(?:(?:hey|okay|ok|pilot|pilloit|please|can you|could you|would you|let's|just) )+/,
      '',
    )
    .replace(/ (?:please|for me|right now|instead)$/, '')
    .replace(
      /^(?:i (?:want|need|would like) (?:you )?to |help me |let me |could we |would you mind )/,
      '',
    )
    .replace(/^(?:see|display|bring up) (?:a |the )?(?:map|route)/, 'show the route')
    .replace(
      /^(?:get me|lead me|direct me|head|travel|let's go|let us go|i am going) to /,
      'guide me to ',
    )
    .replace(
      /^(?:show me |show )?(?:a |the )?(?:map|route|directions) (?:from )?(?:my )?(?:current location|here) (?:till|to) /,
      'from here to ',
    )
    .replace(/^(?:open|go to|show me) (?:the )?(?:section|page) (?:for |of )?/, 'open ')
    .replace(
      /^(?:i'm |i am )?(?:in|at) (.+?) (?:and )?(?:want to go|take me|guide me) to /,
      'from $1 to ',
    )
    .replace(/^(?:from )?(.+?) se (.+?) (?:tak|jana hai)$/, 'from $1 to $2')
    .replace(/^(.+?) (?:का रास्ता दिखाओ|ले चलो|जाना है)$/, 'guide me to $1')
    .replace(/\bu b city\b|you bee city|यूबी सिटी/g, 'ub city')
  if (/\b(?:don't|do not|cancel|stop|never)\b|^no /.test(t)) return
  if (/^(?:show me |show |open )?(?:parking|parking spots?) (?:near|at|in|around|for) /.test(t))
    return
  if (
    /^(?:show me |show |open )?(?:the )?(?:walking|driving)? ?(?:route|map|directions) (?:for|of|towards|till) /.test(
      t,
    ) &&
    !t.includes(' to ')
  ) {
    return { walk: t.includes('walking'), to: t.split(/ (?:for|of|towards|till) /).pop() }
  }
  const change = t.match(
    /^(?:change (?:the |my )?destination to|what about|instead take me to|make it|go via) (.+?)(?: instead)?$/,
  )
  if (
    change &&
    !/^(walking|driving|on foot|a walk|by car)/.test(change[1]) &&
    !/parking|cheapest|budget|hours?|rupees|under/.test(change[1]) &&
    !t.startsWith('go via')
  )
    return { walk: false, to: change[1] }
  if (/\b(?:cheapest|lowest price|shortest walk|closest option|least walking|cheaper)\b/.test(t))
    return
  const section = t
    .replace(
      /^(?:open|switch to|show(?: me)?|go to|take me to|navigate to|bring up|visit|launch|go|pull up) (?:the |my )?/,
      '',
    )
    .replace(/ (?:page|section|tab|screen|mode)$/, '')
  if (
    (section !== t ||
      /^(?:settings|my bookings|profile|3d world|journey planner|owner mode)$/.test(t)) &&
    !/\b(?:from|near|to|at|via)\b/.test(section)
  ) {
    for (const [pattern, page, title] of pages) if (pattern.test(section)) return { page, title }
  }
  if (/^(?:how far|how long).* to /.test(t))
    return { to: t.split(' to ').pop(), walk: /walk/.test(t) }
  if (
    /(?:parking|park) (?:near|at|in|around)|book (?:a|the)|navigate me there|start (?:demo |gps )?(?:navigation|nav)$|to (?:my |the )?(?:booking|parking spot)|next turn|booking status|start navigation|how (?:far|long)|when will|how much/.test(
      t,
    )
  )
    return
  const hindi = t.match(/^(.+?) से (.+?) (?:तक|का रास्ता)/)
  if (hindi) return { from: hindi[1], to: hindi[2], walk: /पैदल/.test(t) }
  const walk = /\b(?:walk|walking|on foot)\b/.test(t)
  const path = t
    .replace(/ on foot$| by (?:car|road)$/, '')
    .replace(
      /^(?:show me |give me )?(?:the )?(?:driving |walking )?(?:routes?|directions?|map) /,
      '',
    )
  const pair = path.match(/^(.+?) (?:to|till) (.+)$/)
  if (
    pair &&
    !/^(?:guide|take|navigate|show|go|drive|walk|how|i |get|find|open|help|from |what|tell|where|want|please|till |the |can |bring |switch |lead |give |map |route )/.test(
      pair[1],
    ) &&
    !/\b(?:me|want|routes?|directions?)\b/.test(pair[1])
  ) {
    return { from: pair[1], to: pair[2], walk }
  }
  const explicit = t.match(/\bfrom (.+?) (?:to|till) (.+)$/)
  if (explicit) return { from: explicit[1], to: explicit[2], walk }
  if (
    /^(?:make it |switch to |show me )?(?:a )?(?:walk|walking|walking route|walking directions|on foot|driving|driving route|driving directions|by car)$/.test(
      t,
    )
  )
    return { walk }
  if (
    !/\b(?:guide|map|routes?|directions?|navigate|take me|drive|walk|reach|get to|go to|going to|jana hai|how do i|show me|way to|lead me)\b/.test(
      t,
    )
  )
    return
  if (
    /^(?:show (?:me )?(?:the )?)?(?:map|routes?|directions?|walking directions|walking route|guide me|walk|drive|on foot)$/.test(
      t,
    )
  )
    return { walk }
  if (/^(?:open |show |show me )?(?:the )?(?:map|directions|route)(?: there)?$/.test(t))
    return { walk }
  const reverse = t.match(/(?:^| )to (.+?) from (.+)$/)
  if (reverse) return { from: reverse[2], to: reverse[1], walk }
  const target = t.match(
    /(?:^| )(?:to|towards|till|reach|navigate|guide me|map of|show me|drive me|map|route for|route till) (.+)$/,
  )
  const dest = t.match(/(?:^| )to (.+)$/)?.[1] ?? target?.[1] ?? t.match(/^(.+?) jana hai/)?.[1]
  const to = dest
    ?.replace(/^the routes? (?:till |towards )?/, '')
    .replace(/^here to /, '')
    .replace(/^(?:get to |go to |reach |visit |the map (?:of )?|the route to )/, '')
    .replace(/ from (here|my location)$/, '')
  return {
    walk,
    from: /\b(?:here|my location|current location)\b/.test(t) ? 'here' : undefined,
    to:
      !to || /^(?:there|the map|map|directions?|the route|routes?|me|it|that place)$/.test(to)
        ? undefined
        : to,
  }
}
export function preferredVoice<T extends { lang: string; name: string }>(voices: T[]) {
  const india = voices.filter((v) => /^en[-_]in$/i.test(v.lang))
  const female = (v: T) =>
    /\b(?:neerja|heera|veena|raveena|aditi|priya|female|isha|kavya|shruti|lekha|meera|ananya|kajal)\b/i.test(
      v.name,
    )
  return (
    india.find((v) => female(v) && /natural|neural|premium|enhanced/i.test(v.name)) ??
    india.find(female) ??
    india.find((v) => /natural|neural|premium/i.test(v.name)) ??
    india[0]
  )
}
