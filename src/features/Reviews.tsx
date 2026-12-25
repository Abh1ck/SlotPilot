import { useState } from 'react'
import { Star } from 'lucide-react'
import { Modal } from '../components/Controls'
import { useStore, save } from '../services/store'
import { dimensions, ratings, review } from '../services/reviews'
import type { Booking } from '../services/booking'
export function Reviews({ id, booking }: { id: string; booking?: Booking }) {
  const { reviews } = useStore()
  const [open, set] = useState(false)
  const { all, mean } = ratings(id, reviews)
  const allowed = booking?.state === 'Completed' && !reviews.some((r) => r.id === booking.id)
  return (
    <>
      <button className="rating" onClick={() => set(true)}>
        <Star fill="currentColor" />
        {mean()} · {allowed ? 'Write review' : all.length + ' reviews'}
      </button>
      {open && (
        <Modal title="Demo reviews" close={() => set(false)}>
          <p>Fictional examples and local session feedback only.</p>
          {allowed && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                save({
                  reviews: [
                    review(
                      booking,
                      reviews,
                      dimensions.map((d) => Number(data.get(d))),
                      String(data.get('comment')),
                    ),
                    ...reviews,
                  ],
                })
              }}
            >
              <div className="grid">
                {dimensions.map((d) => (
                  <label key={d}>
                    {d}
                    <select name={d}>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <label>
                Comment
                <textarea
                  required
                  name="comment"
                  onChange={(e) =>
                    e.target.setCustomValidity(e.target.value.trim() ? '' : 'Enter a comment')
                  }
                />
              </label>
              <button className="primary">Submit review</button>
            </form>
          )}
          <h2>
            {mean()} / 5 · {all.length} reviews
          </h2>
          {dimensions.map((d, i) => (
            <div className="row" key={d}>
              {d}
              <b>{mean(i)}</b>
            </div>
          ))}
          {[5, 4, 3, 2, 1].map((n) => {
            const count = all.filter((r) => r.scores[0] === n).length
            return (
              <div className="bar" key={n}>
                {n} stars
                <meter aria-label={n + ' stars'} value={count} max={all.length} />
                {count}
              </div>
            )
          })}
          {all.map((r) => (
            <div key={r.id}>
              <strong>
                {r.scores[0]} / 5 · {r.date}
              </strong>
              <p>{r.comment}</p>
            </div>
          ))}
        </Modal>
      )}
    </>
  )
}
