import test from 'node:test'
import assert from 'node:assert/strict'
import { initialQuery } from '../src/utils/search.ts'
import { parking } from '../src/data/parking.ts'
import { active, request, transition } from '../src/services/booking.ts'
import { sample, upsert } from '../src/services/vehicles.ts'
import { access } from '../src/services/owner.ts'
import { review, ratings } from '../src/services/reviews.ts'

const draft = {
  seconds: 30,
  p: parking[4],
  driver: 'Demo',
  q: initialQuery(),
  vehicle: sample('Car'),
}
const b = request([], draft, 100)
test('pending request locks contact, duplicate and incompatible vehicles', () => {
  assert.equal(access(b), null)
  assert.throws(() => request([b], draft))
  assert.throws(() => request([], { ...draft, vehicle: sample('SUV') }))
  assert.throws(() => transition(b, 'Completed', 101))
  assert.throws(() => transition(b, 'Expired', 101))
})
test('deadline wins over late acceptance', () => {
  const late = transition(b, 'Accepted', 30100)
  assert.equal(late.state, 'Expired')
  assert.equal(access(late), null)
  assert.equal(active(late), false)
})
test('reject or cancel releases request without exposing contact', () => {
  for (const state of ['Rejected', 'Cancelled']) {
    const ended = transition(b, state, 500)
    assert.equal(ended.state, state)
    assert.equal(access(ended), null)
    assert.throws(() => transition(ended, 'Accepted'))
    assert.ok(active(request([ended], draft)))
  }
})
test('accepted booking unlocks contact and cancellation relocks it', () => {
  const accepted = transition(b, 'Accepted', 101)
  assert.ok(access(accepted).contact)
  assert.equal(access(transition(accepted, 'Cancelled')), null)
  assert.throws(() => transition(accepted, 'Parking active'))
})
test('one review per completed session and persisted scores', () => {
  const scores = [4, 5, 5, 3, 4]
  assert.throws(() => review(b, [], scores, 'Before'))
  const done = ['Accepted', 'Navigating', 'Arrived', 'Parking active', 'Completed'].reduce(
    (a, s) => transition(a, s, 102),
    b,
  )
  assert.equal(active(done), false)
  const r = review(done, [], scores, 'After')
  assert.throws(() => review(done, [r], scores, 'Duplicate'))
  assert.equal(ratings(done.p.id, JSON.parse(JSON.stringify([r]))).all.length, 6)
})
test('vehicle edits preserve other vehicles', () => {
  const garage = upsert([sample('Car')], sample('SUV'))
  const edited = upsert(garage, { ...sample('Car'), nickname: 'Weekend' })
  assert.equal(edited.length, 2)
  assert.equal(edited[1].nickname, 'Weekend')
})
