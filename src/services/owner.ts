import type { Booking } from './booking.ts'
import { confirmed } from './booking.ts'
export function access(b: Booking) {
  if (!confirmed(b)) return null
  return {
    owner: 'Demo host ' + b.p.id.slice(0, 3).toUpperCase(),
    rating: 4.8,
    contact: '+91 00000 00000',
    slot: 'A-' + b.id.slice(-2),
    entrance: b.p.entrance,
    instructions: b.p.instructions || 'Show your booking reference at the gate.',
  }
}
