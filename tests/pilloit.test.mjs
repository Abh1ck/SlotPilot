import test from 'node:test'
import assert from 'node:assert/strict'
import { parseQuery, rankCards } from '../src/utils/pilloitNlu.ts'

test('parseQuery extracts Hinglish destination, duration, and budget', () => {
  const res = parseQuery('UB City jana hai, 2 hours ke liye parking chahiye under 100 rupees.')
  assert.equal(res.intent, 'search')
  assert.equal(res.destination, 'UB City, Bengaluru')
  assert.equal(res.duration, 2)
  assert.equal(res.budget, 100)
})

test('parseQuery recognizes confirmation and navigation intents', () => {
  assert.equal(parseQuery('Confirm').intent, 'confirm')
  assert.equal(parseQuery('Haan').intent, 'confirm')
  assert.equal(parseQuery('Navigate me there').intent, 'navigate')
  assert.equal(parseQuery('Book the best one').intent, 'book_best')
})

import { routeAnswer, shareRoute, assistantIntent } from '../src/services/driverAssistant.ts'
test('spoken parking queries and follow-ups retain their intended action', () => {
  const q = parseQuery('Parking near Cubbon Park for two hours under two hundred rupees.')
  assert.equal(q.destination, 'cubbon park')
  assert.equal(q.duration, 2)
  assert.equal(q.budget, 200)
  assert.equal(parseQuery('Book the second option').intent, 'book_best')
  assert.equal(parseQuery("Don't start navigation").intent, 'cancel')
  assert.notEqual(parseQuery('Yes but change the destination').intent, 'confirm')
  assert.equal(parseQuery('कितनी दूर है').intent, 'route')
})
test('spoken navigation reads the active journey and forgets it on exit', () => {
  const clear = shareRoute({
    demo: true,
    destination: 'UB City',
    remaining: 750,
    turn: 'Turn left',
    metres: 45,
    eta: '10:30',
    notice: '',
    arrived: false,
  })
  assert.match(routeAnswer(), /Demo route.*45 metres.*Turn left.*750 metres.*10:30/)
  clear()
  assert.doesNotMatch(routeAnswer(), /UB City/)
})
test('language model cannot trigger a booking or navigation', async () => {
  const original = globalThis.LanguageModel
  try {
    globalThis.LanguageModel = {
      availability: async () => 'available',
      create: async () => ({ prompt: async () => 'confirm', destroy() {} }),
    }
    assert.equal(await assistantIntent('something ambiguous'), 'help')
  } finally {
    globalThis.LanguageModel = original
  }
})

import { command, preferredVoice } from '../src/utils/copilotCommands.ts'
test('direct route requests are distinct from booked navigation and parking searches', () => {
  assert.equal(command('Pilot, guide me to UB City.').to, 'ub city')
  assert.deepEqual(command('Show the map and show me the routes till here to UB City'), {
    from: 'here',
    to: 'ub city',
    walk: false,
  })
  assert.deepEqual(command('Show walking directions from Whitefield to ITPL'), {
    from: 'whitefield',
    to: 'itpl',
    walk: true,
  })
  assert.equal(command('Open my vehicles section').page, 'settings/vehicles')
  assert.equal(command('go to 3D World').page, 'world')
  assert.equal(command('show me parking near HSR Layout'), undefined)
  assert.equal(command("Don't navigate to UB City"), undefined)
  assert.equal(command('Start navigation'), undefined)
})
test('prefer natural Indian English voices when present', () => {
  const voices = [
    { lang: 'en-US', name: 'Isha' },
    { lang: 'en-IN', name: 'Ravi' },
    { lang: 'en-IN', name: 'Heera' },
    { lang: 'en-IN', name: 'Microsoft Neerja Online (Natural)' },
  ]
  assert.equal(preferredVoice(voices), voices[3])
  assert.equal(preferredVoice([]), undefined)
})

test('conversation compares the last results without mutating the recommendation', () => {
  const original = [
    { total: 90, walkM: 200 },
    { total: 70, walkM: 450 },
  ]
  for (const question of ['Cheapest option', 'Show me the shortest walk']) {
    assert.equal(command(question), undefined)
    assert.equal(parseQuery(question).intent, 'options')
  }
  assert.equal(rankCards('Cheapest option', original)[0].total, 70)
  assert.equal(rankCards('Shortest walk', original)[0].total, 90)
  assert.equal(parseQuery('Book the cheapest').intent, 'book_best')
  assert.equal(original[0].total, 90)
})
