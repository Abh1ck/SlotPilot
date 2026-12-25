import test from 'node:test'
import assert from 'node:assert/strict'
import { arrivalValid, istNow, endTime } from '../src/utils/schedule.ts'
import { request, active, transition } from '../src/services/booking.ts'
import { parking } from '../src/data/parking.ts'
import { sample } from '../src/services/vehicles.ts'
import { results, initialQuery } from '../src/utils/search.ts'
const now = Date.parse('2026-12-22T18:25:10Z')
test('IST schedule crosses midnight and rejects invalid or past arrivals', () => {
  assert.equal(istNow(0, now), '2026-12-22T23:55')
  assert.equal(istNow(15, now), '2026-12-23T00:10')
  assert.equal(arrivalValid(istNow(0, now), now), true)
  assert.equal(arrivalValid('2026-12-22T23:54', now), false)
  assert.equal(arrivalValid('2027-02-30T13:00', now), false)
  assert.match(endTime(istNow(0, now), 2), /23 Dec.*1:55/i)
})
test('ending navigation preserves reservation until explicit parking transitions', () => {
  const draft = {
    seconds: 60,
    p: parking[0],
    q: initialQuery(),
    driver: 'Demo',
    vehicle: sample('Car'),
  }
  const accepted = transition(request([], draft, now), 'Accepted', now)
  const ended = transition(transition(accepted, 'Navigating'), 'Accepted')
  assert.ok(active(ended))
  assert.throws(() => request([ended], draft))
  assert.throws(() => transition(ended, 'Parking active'))
  const parked = transition(
    transition(transition(ended, 'Navigating'), 'Arrived'),
    'Parking active',
  )
  assert.ok(active(parked))
  assert.throws(() => transition(parked, 'Navigating'))
  assert.ok(!active(transition(parked, 'Completed')))
})
test('matrix changes drive component without bypassing compatibility or budget', () => {
  const q = { ...initialQuery(), arrival: '2026-12-22T12:00' }
  const lots = results(q, parking, { ub: 100, k: 1 })
  assert.equal(lots[0].id, 'k')
  assert.equal(lots[0].drive, 1)
  assert.ok(!results({ ...q, budget: 60 }, parking, { ub: 1 }).some((p) => p.id === 'ub'))
})

test('arrival demand changes eligibility without mutating demo occupancy', () => {
  const q = { ...initialQuery(), minimum: 40 }
  const matches = (time) =>
    results({ ...q, arrival: '2026-12-22T' + time }).some((p) => p.id === 'ub')
  assert.ok(matches('12:00'))
  assert.ok(!matches('18:00'))
  assert.ok(matches('12:00'))
})
