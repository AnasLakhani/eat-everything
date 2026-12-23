import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/island.js'
import { challenges, available, allStars, crowned, chapters, chapterCount } from '../src/challenges.js'
import { bank, startReceipt, restore, earnedBadges, select } from '../src/progress.js'
import { allowed } from '../receiver/catalog.js'

import { bake } from '../src/mesh.js'
import { trailModels } from '../src/trail-models.js'
import { scenery } from '../src/trail-art.js'
import { updateTrail } from '../src/trails.js'
import { choices, levelLabel } from '../src/choices.js'

test('separate chapter masks, gates, 500 XP per badge and all-stage crown survive reload', () => {
  let p = restore({ cleared: 2, cityStars: 63, trailStars: 0x1000000 })
  assert.equal(allStars(p), 63)
  p = restore({ xp: 0, cleared: 2 })
  for (let i = 0; i < 30; i++) {
    const ch = Math.floor(i/6)
    assert.equal(available(allStars(p), i), true)
    assert.equal(available(allStars(p), ch*6+5), i%6 >= 4)
    if (ch < 4) assert.equal(available(allStars(p), ch*6+6), i%6 >= 4)
    assert.equal(crowned(p), false)
    for (let replay = 0; replay < 2; replay++) {
      const r = new Run(123,0,0,i)
      r.finish = 1
      const receipt = startReceipt(p)
      bank(p,r,receipt)
      assert.equal(receipt.bonus, i%6 === 5 && !replay ? 500 : 0)
      p = restore(JSON.parse(JSON.stringify(p)))
      assert.equal(chapterCount(allStars(p), ch), i%6+1)
    }
  }
  assert.equal(crowned(p),true)
  assert.equal(p.cleared,2)
  assert.equal(p.xp,2500)
  assert.deepEqual(earnedBadges(p).slice(-5).map(b=>b.name),chapters.map(c=>c.badge))
})

const distance = (r,o) => Math.hypot(r.x-o.x, r.z-o.z)
function play(id, hero, mode) {
  const r = new Run(187 + hero, 0, hero, id)
  const dt = 1/40
  for (let frame=0; frame < r.timeLimit*40 && !r.finish; frame++) {
    const aim = r.boss ?? r.items.filter(o=>o.marked && !o.hidden && !o.used && !o.state && o.tier <= r.level)
      .sort((a,b)=>distance(r,a)-distance(r,b))[0]
    if (aim && (mode === 'steer' || (mode === 'mixed' && frame%80 < 40))) {
      const d = Math.max(distance(r,aim),0.001)
      r.step(dt,(aim.x-r.x)/d,(aim.z-r.z)/d)
    } else {
      if (aim && !(frame%12)) r.moveTo(aim.x,aim.z)
      if (!r.started && !aim) r.moveTo(0,3)
      r.step(dt)
    }
    assert.ok(Math.max(Math.abs(r.x),Math.abs(r.z)) <= 17)
  }
  assert.ok(r.finish, [id+1,hero,mode,r.t,r.score,r.mass].join(' / '))
  assert.equal(r.score,r.challenge.target)
}
for (const c of challenges.slice(6)) {
  test(c.name + ' is winnable with taps, steering and mixed controls', () => {
    for (const hero of [0,6]) for (const mode of ['tap','steer','mixed']) play(c.id,hero,mode)
  })
  test(c.name + ' layout, countdown and analytics labels', () => {
    for (const seed of [1,12,94,308]) {
      const r = new Run(seed,0,0,c.id)
      assert.ok(allowed('round','started',r.stage.name,1))
      assert.ok(allowed('selected',r.stage.name,'Snack City',1))
      for (const o of r.items) {
        assert.ok(allowed('item',o.kind,r.stage.name,1))
        assert.ok(Math.max(Math.abs(o.x),Math.abs(o.z))<=17)
      }
      if (!c.grow && !c.pads && !c.boss) assert.ok(r.items.filter(o=>o.kind===c.art).length>=1.5*c.target)
      const before = JSON.stringify([r.items,r.boss,r.obstacles])
      r.step(0.02,0,0,10)
      assert.equal(r.t,0)
      assert.equal(JSON.stringify([r.items,r.boss,r.obstacles]),before)
      r.step(0.02,0,1,c.seconds)
      assert.ok(r.expired && !r.finish)
    }
  })
}

test('all new models and props have finite geometry', () => {
  const models = trailModels()
  for (const [name,build] of Object.entries(scenery)) models[name] = bake(build)
  for (const [name,geometry] of Object.entries(models)) {
    for (const attribute of Object.values(geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite),name)
    geometry.computeBoundingSphere()
    assert.ok(geometry.boundingSphere.radius > 0,name)
  }
})

test('Levels lists 36 numbered levels together with both specials and preserves locks', () => {
  const p = restore()
  const menu = practice => choices('map',p,{stamps:{}, views:[]},practice)
  const html = menu(false)
  assert.deepEqual([...html.matchAll(/aria-label="Level (\d+)\./g)].map(m=>Number(m[1])),Array.from({length:36},(_,i)=>i+1))
  assert.equal((html.match(/aria-label="Special\./g) || []).length,2)
  assert.equal((html.match(/disabled/g) || []).length,25)
  assert.doesNotMatch(html,/Challenges/)
  assert.doesNotMatch(menu(true),/disabled/)
  assert.equal(allStars(p),0)
})

test('the home level survives hero changes and reloads and advances through the new levels', () => {
  const p = restore({xp:0,cleared:5,map:5})
  assert.equal(select(p,'stageId',29),false)
  assert.equal(restore({...p,stageId:29}).stageId,null)
  const clear = r => {
    r.finish = 0.01
    const award = startReceipt(p)
    bank(p,r,award)
    Object.assign(p,restore(JSON.parse(JSON.stringify(p))))
    return award
  }
  assert.equal(clear(new Run(2,5)).nextStage,0)
  assert.equal(p.stageId,0)
  assert.ok(select(p,'character',6))
  for (let i=0;i<30;i++) {
    assert.equal(p.stageId,i)
    const r = new Run(3,p.map,p.character,p.stageId)
    assert.equal(levelLabel(r),'Level '+(7+i))
    assert.equal(clear(r).nextStage,i===29 ? null : i+1)
  }
  assert.equal(p.cleared,6)
  assert.equal(p.character,6)
  assert.ok(select(p,'map',6))
  assert.equal(p.stageId,null)
  assert.equal(levelLabel(new Run(1,p.map,p.character,p.stageId)),'Special')
  assert.ok(crowned(p))
})

test('wave recoil, spring immunity, syrup escape, train gates and moving lava', () => {
  const at = (id,x,z,t,spring=0) => {
    const r = new Run(1,0,0,id)
    Object.assign(r,{started:true,x,z,t,spring})
    updateTrail(r,0.01)
    return r
  }
  assert.equal(at(6,-14,0,0.7).bumpAge,1)
  assert.ok(at(6,0,0,2.83).vx>0)
  assert.equal(at(6,0,0,2.83,0.4).vx,0)
  const sticky = at(19,-5,-4,1)
  assert.ok(sticky.sticky>0)
  sticky.dash()
  assert.equal(sticky.sticky,0)
  assert.ok(at(15,0,-7.5,1).obstacles.some(o=>o.kind==='gate' && o.warning))
  assert.equal(at(15,0,-7.5,3.19).bumpAge,0)
  assert.equal(at(26,5,0,0).bumpAge,0)
  assert.equal(at(26,9,0,0).bumpAge,1)
  assert.equal(at(26,5,0,2).bumpAge,1)
})

test('stomps open fossil pairs and spring awards require a distinct landing', () => {
  const r = new Run(1,0,0,25)
  assert.equal(r.items.filter(o=>!o.hidden).length,0)
  r.step(0.01,1,0,1.41)
  assert.equal(r.items.filter(o=>!o.hidden).length,2)
  r.step(0.01,1,0,0.1)
  assert.equal(r.items.filter(o=>!o.hidden).length,2)
  for (const id of [14,20]) {
    const j = new Run(1,0,0,id)
    const pad = j.items[0]
    Object.assign(j,{started:true,x:pad.x,z:pad.z})
    j.step(0.01)
    assert.equal(j.score,0)
    assert.ok(j.spring)
    for (let i=0;i<200;i++) j.step(0.01)
    assert.equal(j.score,1)
    assert.equal(j.xp,15)
    assert.ok(j.items[1].marked)
  }
})

test('breaking a combo resets its score and restores missed snacks', () => {
  for (const id of [10,22]) {
    const r = new Run(1,0,0,id)
    const item = r.items.find(o=>!o.hidden && distance(r,o)>6)
    r.grab(item)
    assert.equal(r.score,1)
    Object.assign(r,{started:true,x:17,z:17})
    for (let i=0;i<450;i++) r.step(0.01)
    assert.equal(r.score,0)
    assert.equal(item.state,0)
  }
})
