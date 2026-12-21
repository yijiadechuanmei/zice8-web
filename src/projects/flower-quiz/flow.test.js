import test from 'node:test'
import assert from 'node:assert/strict'
import { drawProgress } from './flow.js'

test('uses the current draw counters', () => {
  assert.deepEqual(drawProgress({ used: 2, remaining: 1, earned: 3 }), {
    used: 2,
    remaining: 1,
  })
  assert.deepEqual(drawProgress({ used: 3, remaining: 0 }), {
    used: 3,
    remaining: 0,
  })
})

test('recovers missing used from earned or bonus', () => {
  assert.deepEqual(drawProgress({ earned: 1, remaining: 0 }), {
    used: 1,
    remaining: 0,
  })
  assert.deepEqual(drawProgress({ bonus: 1, remaining: 0 }), {
    used: 2,
    remaining: 0,
  })
  assert.deepEqual(drawProgress({ earned: '3', remaining: '0' }), {
    used: 3,
    remaining: 0,
  })
})

test('keeps the last known count when counters are absent', () => {
  assert.deepEqual(drawProgress({ remaining: 0 }, 3), {
    used: 3,
    remaining: 0,
  })
  assert.deepEqual(drawProgress({ used: 1, earned: 2 }), {
    used: 1,
    remaining: 1,
  })
})
