type RouteInfo = {
  demo: boolean
  destination: string
  remaining?: number
  eta: string
  turn?: string
  metres?: number
  arrived: boolean
  notice: string
}
let current: RouteInfo | undefined
export function shareRoute(info: RouteInfo) {
  current = info
  return () => {
    if (current === info) current = undefined
  }
}
export function routeAnswer() {
  if (!current) return 'Start a route to hear the next turn and arrival time.'
  const { demo, destination, remaining, eta, turn, metres, notice, arrived } = current
  const label = demo ? 'Demo route. ' : ''
  if (arrived) return label + 'You have reached ' + destination + '.'
  if (notice && !demo) return notice
  if (remaining === undefined) return label + (notice || 'Waiting for the route.')
  const distance =
    remaining < 1000
      ? Math.round(remaining) + ' metres'
      : (remaining / 1000).toFixed(1) + ' kilometres'
  return (
    label +
    (turn
      ? (metres !== undefined ? 'In ' + Math.round(metres) + ' metres, ' : '') + turn + '. '
      : '') +
    distance +
    ' to ' +
    destination +
    '. ' +
    (eta ? 'Estimated arrival ' + eta + '.' : '')
  )
}

// The model can choose a read-only skill. It cannot authorize bookings or start a trip.
const skills = ['route', 'status', 'options', 'help'] as const
type Skill = (typeof skills)[number]
type Session = {
  prompt: (text: string, options: { signal: AbortSignal }) => Promise<string>
  destroy: () => void
}
type Model = {
  availability: () => Promise<string>
  create: (options: { signal: AbortSignal }) => Promise<Session>
}
export async function assistantIntent(input: string): Promise<Skill> {
  const model = (globalThis as typeof globalThis & { LanguageModel?: Model }).LanguageModel
  if (!model) return 'help'
  let session: Session | undefined
  try {
    const signal = AbortSignal.timeout(4500)
    if ((await model.availability()) !== 'available') return 'help'
    session = await model.create({ signal })
    const answer = await session.prompt(
      'Classify the driver question. Reply with one word only: route (next turn, distance or arrival), status (current booking), options (previous parking results), help (anything else). Question: ' +
        JSON.stringify(input.slice(0, 400)),
      { signal },
    )
    return skills.find((s) => answer.trim().toLowerCase() === s) ?? 'help'
  } catch {
    return 'help'
  } finally {
    session?.destroy()
  }
}
