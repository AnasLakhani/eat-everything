import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { beginSteering, updateSteering, isTap, groundPoint } from '../src/controls.js'
import { Run } from '../src/island.js'

const down = { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 80, timeStamp: 1000 }
const up = { ...down, type: 'pointerup', timeStamp: 1100 }

test('a slightly shaky tap or a mouse click counts, but holds and interrupted gestures do not', () => {
  assert.ok(isTap(beginSteering(down), { ...up, clientX: 106, clientY: 82 }))
  assert.ok(isTap(beginSteering({ ...down, pointerType: 'mouse' }), up))
  for (const change of [
    { type: 'pointercancel' }, { type: 'lostpointercapture' }, { pointerId: 2 },
    { timeStamp: 1500 }, { clientY: 140 },
  ]) assert.equal(isTap(beginSteering(down), { ...up, ...change }), false)
  const stick = beginSteering(down)
  updateSteering(stick, { ...down, clientX: 120 })
  assert.equal(isTap(stick, up), false, 'returning to center cannot turn a drag into a tap')
})

test('taps resolve to fixed island locations in portrait and landscape as the camera moves', () => {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const camera = new PerspectiveCamera(39, width / height, 0.05, 420)
    camera.position.set(10, 24, 18)
    camera.lookAt(10, 1, 5)
    camera.updateMatrixWorld()
    const spot = new Vector3(8, 0, 9)
    const screen = spot.clone().project(camera)
    const bounds = { left: 10, top: 25, width, height }
    const picked = groundPoint(camera, bounds,
      bounds.left + (1 + screen.x) * width / 2, bounds.top + (1 - screen.y) * height / 2)
    camera.position.set(8, 14, 10)
    camera.updateMatrixWorld()
    assert.ok(picked.distanceTo(spot) < 1e-8)
  }
})

function advance(run, steps) {
  for (let i = 0; i < steps; i++) run.step(0.01)
}

test('a single tap starts the clock, collects snacks, then stops without further input', () => {
  const r = new Run(747, 1)
  r.moveTo(4, -1)
  advance(r, 90)
  assert.ok(r.started && r.t > 0 && r.count > 0)
  assert.ok(Math.hypot(4 - r.x, -1 - r.z) < 0.1)
  assert.equal(r.destination, null)
  assert.equal(Math.hypot(r.vx, r.vz), 0)
})

test('a new tap redirects a walk and manual steering cancels it', () => {
  const r = new Run()
  r.items = []
  r.moveTo(8, 0)
  advance(r, 30)
  assert.ok(r.x > 1)
  r.moveTo(-3, 4)
  advance(r, 150)
  assert.ok(Math.hypot(r.x + 3, r.z - 4) < 0.1)
  r.moveTo(-12, 0)
  r.step(0.01, 1, 0)
  assert.equal(r.destination, null)
  assert.ok(r.vx > 0)
})

test('dash and spring momentum do not cause circling around a close tap', () => {
  for (const action of ['dash', 'spring']) {
    const r = new Run()
    r.items = []
    if (action === 'dash') r.dash()
    else r.spring = 0.6
    r.moveTo(1, 0)
    advance(r, 140)
    assert.equal(r.destination, null)
    assert.ok(Math.abs(r.x - 1) < 0.1)
    assert.equal(r.vx, 0)
  }
})

test('the shore limits destinations and a blocking shop ends the walk', () => {
  const jungle = new Run(1, 1)
  jungle.moveTo(200, -300)
  assert.ok(Math.hypot(jungle.destination.x, jungle.destination.z) <= 33.8)
  const r = new Run()
  r.items = [{ state: 0, tier: 3, x: 4, z: 0, r: 1 }]
  r.moveTo(9, 0)
  advance(r, 180)
  assert.equal(r.destination, null)
  assert.ok(r.x > 1 && r.x < 3)
})
