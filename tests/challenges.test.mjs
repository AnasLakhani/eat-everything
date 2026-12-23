import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/island.js'
import { available, challenges, city, cityCount, nextStage, plazaRadius } from '../src/challenges.js'
import { restore, startReceipt, bank, earnedBadges } from '../src/progress.js'
import { stages } from '../receiver/catalog.js'

function drive(run, dx, dz, ticks) {
  for (let i = 0; i < ticks && !run.finish && !run.expired; i++) run.step(0.01, dx, dz)
}
function walk(run, x, z) {
  run.moveTo(x, z)
  for (let i = 0; i < 420 && run.destination && !run.finish; i++) run.step(0.01)
}

test('new chapter starts with five choices, preserves all campaign and special wins, and gates the finale', () => {
  const p = restore({ xp: 4500, cleared: 3, map: 2, character: 1, west: 1, christmas: 1 })
  assert.deepEqual(challenges.map(c => c.name), stages)
  assert.equal(p.cityStars, 0)
  assert.equal(restore({ cityStars: -1 }).cityStars, 0)
  assert.equal(restore({ cityStars: 64 }).cityStars, 0)
  assert.equal(available(7, 5), false)
  assert.equal(available(29, 5), true)
  assert.equal(nextStage(31, 4), 5)
  assert.equal(nextStage(63, 5), 6)
  for (const id of [2, 4, 0, 1, 5, 3, 3]) {
    const r = new Run(747, p.map, p.character, id)
    assert.ok(available(p.cityStars, id))
    assert.equal(r.map, 0)
    assert.equal(r.character, p.character)
    r.finish = 0.01
    const a = startReceipt(p)
    bank(p, r, a)
    assert.equal(a.bonus, id === 3 && a.first ? 500 : 0)
    assert.equal(bank(p, r, a), false)
    Object.assign(p, restore(JSON.parse(JSON.stringify(p))))
    assert.deepEqual([p.map,p.character,p.cleared,p.west,p.christmas,p.spare,p.noDash], [2,1,3,1,1,0,0])
  }
  assert.equal(p.xp, 5000)
  assert.equal(cityCount(p.cityStars), 6)
  assert.ok(earnedBadges(p).some(b => b.name === 'City champ'))
})

test('the clock waits for input, a timeout saves no clear and retry starts clean', () => {
  for (const c of city) {
    const r = new Run(748, 0, 0, c.id)
    drive(r, 0, 0, 40)
    assert.equal(r.secondsLeft, c.seconds)
    r.step(0.01, 0, -1, c.seconds)
    assert.ok(r.expired)
    const p = restore()
    bank(p, r, startReceipt(p))
    assert.equal(p.cityStars, 0)
    assert.equal(new Run(749, 0, 0, c.id).score, 0)
  }
})

test('tap through Corner Café and around the solid Pizza Plaza fountain', () => {
  const cafe = new Run(741, 0, 0, 0)
  for (const item of cafe.items.filter(o => o.marked).slice(0, 8)) walk(cafe, item.x, item.z)
  assert.equal(cafe.score, 8)
  assert.ok(cafe.finish)
  const plaza = new Run(741, 0, 0, 2)
  walk(plaza, 0, 0)
  assert.ok(plaza.z > plazaRadius)
  for (const item of plaza.items.filter(o => o.marked)) walk(plaza, item.x, item.z)
  assert.equal(plaza.score, 12)
  assert.equal(plaza.events.filter(e => e.type === 'goal').length, 1)
})

test('Side Street has one moving taxi and size two ends the challenge', () => {
  const r = new Run(742, 0, 0, 1)
  assert.equal(r.items.filter(o => o.dx || o.dz).length, 1)
  drive(r, 0, -1, 700)
  assert.ok(r.events.some(e => e.type === 'bump'))
  assert.equal(r.level, 1)
  assert.ok(r.finish)
})

test('Double Dash ignores walking bites and refills missed rows for a second dash', () => {
  const r = new Run(747, 0, 0, 4)
  const item = r.items.find(o => o.marked && o.z < 0)
  drive(r, 0, -1, 160)
  assert.equal(r.score, 0)
  assert.ok(item.state)
  drive(r, 0, 0, 340)
  assert.equal(item.state, 0)
  r.dash()
  drive(r, 0, -1, 40)
  assert.equal(r.score, 3)
  drive(r, 0, 0, 230)
  drive(r, 0, -1, 50) // Approach the third group before boosting.
  r.dash()
  drive(r, 0, -1, 100)
  assert.equal(r.score, 5)
  assert.ok(r.finish)
})

for (const id of [3, 5]) {
  test(city[id].name + ' is winnable from a fresh save with steering and dash', () => {
    const r = new Run(747, 0, 0, id)
    for (let i = 0; !r.finish && !r.expired; i++) {
      const angle = Math.floor(i / 156) * 1.89 - 0.323
      if (i % 260 === 0) r.dash()
      r.step(0.01, r.boss ? r.boss.x - r.x : Math.sin(angle), r.boss ? r.boss.z - r.z : Math.cos(angle))
    }
    assert.ok(r.finish)
    assert.equal(r.score, city[id].target)
    assert.equal(!!r.boss, id === 5)
    assert.equal(r.events.filter(e => ['island','goal'].includes(e.type)).length, 1)
  })
}
