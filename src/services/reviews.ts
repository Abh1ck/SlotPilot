import type { Booking } from './booking.ts'
export const dimensions = ['Overall', 'Safety', 'Cleanliness', 'Accessibility', 'Value for money']
export type Review = { id: string; lot: string; date: string; scores: number[]; comment: string }
export function review(b: Booking, reviews: Review[], scores: number[], comment: string): Review {
  if (
    b.state !== 'Completed' ||
    reviews.some((r) => r.id === b.id) ||
    scores.length !== 5 ||
    scores.some((s) => !Number.isInteger(s) || s < 1 || s > 5) ||
    !comment.trim()
  )
    throw Error('Review unavailable')
  return { id: b.id, lot: b.p.id, scores, comment, date: new Date().toISOString().slice(0, 10) }
}
export function ratings(lot: string, reviews: Review[]) {
  const seed = [
    'Easy to spot from the road.',
    'Well lit, even after sunset.',
    'Allow extra time for the ramp.',
    'Clear signs and a short walk.',
    'A quiet spot with helpful staff.',
  ]
  const all = [
    ...reviews.filter((r) => r.lot === lot),
    ...seed.map((comment, i) => ({
      comment,
      id: String(i),
      date: '2026-09-0' + (6 - i),
      scores: [i === 2 ? 3 + (lot.length % 2) : i === 3 ? 4 : 5, 5, 4, i === 2 ? 3 : 5, 4],
    })),
  ]
  return {
    all,
    mean: (index = 0) => (all.reduce((n, r) => n + r.scores[index], 0) / all.length).toFixed(1),
  }
}
