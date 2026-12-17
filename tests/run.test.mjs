import assert from 'node:assert/strict'
import test from 'node:test'
import { Run, dashTime, levels } from '../src/island.js'

const drive = (r, x, z, seconds) => {
  for (let i = 0; i < Math.round(seconds * 100); i++) r.step(0.01, x, z)
}
test('the idle player stays put until input and cannot eat bigger targets', () => {
  const run = new Run(5)
  drive(run, 0, 0, 4)
  assert.equal(run.xp, 0)
  assert.equal(run.t, 0)
  const car = run.items.find((o) => o.kind === 'cab')
  run.grab(car)
  assert.equal(car.state, 0)
  assert.equal(run.xp, 0)
})
test('the first snacks fill the meter, then unlock bigger bites without double-counting', () => {
  const run = new Run(27)
  const snacks = run.items.filter((x) => x.tier === 0)
  for (let i = 0; i < levels[1].mass; i++) {
    run.grab(snacks[i])
    run.grab(snacks[i])
  }
  assert.equal(run.count, 7)
  assert.equal(run.xp, 11)
  assert.equal(run.progress, 0)
  assert.equal(run.level, 1)
  const cone = run.items.find((o) => o.kind === 'cone')
  run.grab(cone)
  assert.equal(run.mass, 10)
  assert.equal(run.xp, 17)
  drive(run, 0, 0, 0.28)
  assert.equal(cone.state, 2)
})
test('dash respects steering, cooldown and the island boundary', () => {
  const run = new Run(23)
  drive(run, 0.7, -0.7, 0.1)
  assert.ok(run.dash())
  assert.equal(run.dash(), false)
  drive(run, 0, 0, 0.22)
  assert.ok(run.x > 2 && run.z < -2)
  drive(run, 1, 0, dashTime)
  assert.ok(run.dash())
  drive(run, -1, 0, 8)
  assert.ok(Math.abs(run.x) <= 33.8 && Math.abs(run.z) <= 33.8)
})
test('the combo caps at five and clears during a gap', () => {
  const run = new Run()
  run.started = true
  // Isolate a true gap. A growing player at spawn can reach additional food during the test.
  run.items = run.items.filter((x) => x.tier === 0).slice(0, 20)
  for (const o of run.items) run.grab(o)
  assert.equal(run.combo, 5)
  drive(run, 0, 0, 3)
  assert.equal(run.combo, 1)
  assert.ok(run.longest >= 20)
})
test('an unassisted route through the city can reach and win both directions of the burger chase', () => {
  for (let seed = 747; seed < 759; seed++) {
    const run = new Run(seed)
    const route = [
      [0, -21],
      [21, -21],
      [21, 21],
      [-21, 21],
      [-21, -21],
      [21, -21],
      [21, 21],
      [-21, 21],
      [-21, -21],
    ]
    for (const [tx, tz] of route) {
      for (let i = 0; i < 600 && !run.boss; i++) {
        const x = tx - run.x,
          z = tz - run.z
        if (Math.hypot(x, z) < 0.23) break
        run.step(0.01, x, z)
      }
      if (run.boss) break
    }
    assert.ok(run.boss, 'chase available for seed ' + seed)
    assert.equal(run.finish, 0)
    for (let i = 0; i < 2000 && !run.finish; i++) {
      const { x, z } = run.boss
      assert.ok(Math.abs(x) <= 21 && Math.abs(z) <= 21)
      run.step(0.01, x - run.x, z - run.z)
    }
    assert.ok(run.finish > 0)
    assert.deepEqual(
      run.events.filter((e) => e.type === 'grow').map((e) => e.level),
      [1, 2, 3, 4, 5],
    )
    const xp = run.xp
    drive(run, 1, 0, 5)
    assert.equal(run.xp, xp)
    assert.equal(run.events.filter((e) => e.type === 'island').length, 1)
  }
})
test('traffic stays in its lanes, with intersections clear of crossing cars', () => {
  const r = new Run(7)
  const vertical = r.items.filter((o) => o.dz),
    horizontal = r.items.filter((o) => o.dx)
  for (let i = 0; i < 1850; i++) {
    r.step(0.01)
    for (const v of vertical)
      for (const h of horizontal) {
        assert.ok(Math.abs(v.x - h.x) > 2.4 || Math.abs(v.z - h.z) > 2.4)
      }
  }
})
