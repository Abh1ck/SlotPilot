import test from 'node:test'
import assert from 'node:assert/strict'
import { results, initialQuery, free } from '../src/utils/search.ts'

const search = (patch) => results({ ...initialQuery(), arrival: '2026-12-23T12:00', ...patch })
test('default ranking and hourly costs', () => {
  assert.equal(search()[0].name, 'UB City Parking')
  assert.deepEqual(
    search({ budget: 50 }).map((p) => p.rate),
    [25],
  )
  assert.equal(search({ budget: 50, duration: 3 }).length, 0)
})
test('vehicle and availability filters combine', () => {
  const items = search({ vehicle: 'SUV', minimum: 30 })
  assert.equal(items.length, 1)
  assert.equal(free(items[0]), 42)
})
test('full stay fits opening hours, including overnight', () => {
  const includesPlaza = (arrival) => search({ arrival }).some((p) => p.id === 'l')
  assert.equal(includesPlaza('2026-12-23T20:00'), true)
  assert.equal(includesPlaza('2026-12-23T20:01'), false)
  assert.equal(search({ arrival: '2026-12-23T23:00' }).length, 5)
})
test('destination and priority change the order', () => {
  assert.equal(search({ priority: 'Lowest cost' })[0].rate, 25)
  assert.equal(search({ priority: 'Most spaces' })[0].id, 'm')
  assert.equal(search({ destination: 'MG Road', priority: 'Shortest walk' })[0].id, 'm')
  assert.equal(search({ destination: 'Unknown' }).length, 0)
})

import { areaLots, parking } from '../src/data/parking.ts'
test('local parking does not advertise distant lots as nearby', () => {
  const lots = [...parking, ...areaLots]
  const q = { ...initialQuery(), target: { lat: 12.972, lng: 77.75 }, destination: 'Whitefield' }
  assert.deepEqual(
    results(q, lots).map((p) => p.area),
    ['Whitefield', 'Whitefield'],
  )
  assert.equal(results({ ...q, target: { lat: 13.19, lng: 77.7 } }, lots).length, 0)
})
