import test from 'node:test'
import assert from 'node:assert/strict'
import { events } from '../api/counts.js'

const row = ['button', 'play', 'Snack City', 5]
test('rejects unexpected data, duplicate counters, free text, oversized and invalid counts', () => {
  for (const invalid of [null, ['web', [row], 'extra'], ['web', [row, row]], ['unknown', [row]],
    ['web', [[...row, 'extra']]], ['ios', [['button', 'free text', 'Snack City', 1]]],
    ...[0, -1, 1.2, '5', 10000000].map(n => ['web', [[...row.slice(0, 3), n]]])])
    assert.equal(events(invalid), undefined)
})
test('only aggregate labels reach the SDK, with independent IDs per counter', () => {
  const [a, b] = events(['ios', [row, ['round', 'started', 'Snack City', 1]]])
  assert.notEqual(a.distinctId, b.distinctId)
  assert.equal(a.event, 'eat_everything_button')
  assert.deepEqual(a.properties, { action: 'play', level: 'Snack City', action_count: 5,
    source: 'ios', $geoip_disable: true, $process_person_profile: false })
})

test('feedback accepts a fixed choice and rejects free text, bulk votes and unknown maps', () => {
  const vote = (choice, count = 1, level = 'Wild West') =>
    events(['web', [['feedback', choice, level, count]]])
  assert.equal(vote('Controls')[0].event, 'eat_everything_feedback')
  assert.equal(vote('Fun', 5), undefined)
  assert.equal(vote('free text'), undefined)
  assert.equal(vote('Bug', 1, 'other'), undefined)
})
