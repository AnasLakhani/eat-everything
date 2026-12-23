import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, MeshBasicMaterial } from 'three'
import { batch, buildProps, instance, flushBatch } from '../src/mesh.js'
import { renderRatio, frameBudget } from '../src/render-budget.js'
import { makeModels } from '../src/models.js'
import { makeExpansionModels } from '../src/expansion-models.js'
import { makeWildModels } from '../src/wild-models.js'
import { trailModels } from '../src/trail-models.js'
import { Run } from '../src/island.js'

test('mobile pixel budget respects device density, rotation and tablet area', () => {
  for (const [w,h] of [[390,844],[844,390],[1024,1366]]) {
    let previous = 1.8
    for (let step=0;step<4;step++) {
      const ratio = renderRatio(w,h,3,true,false,step)
      assert.ok(ratio < previous && ratio*ratio*w*h <= 850001)
      assert.ok(renderRatio(w,h,1,true,false,step) <= 1)
      previous = ratio
    }
  }
  assert.equal(renderRatio(390,844,3,false,false),1.8)
})

test('isolated stalls are ignored and recovery is slower than a quality drop', () => {
  const b = frameBudget()
  function frames(n,fps) {
    let changes = 0
    for(let i=0;i<n;i++) changes += Number(b.sample(1/fps))
    return changes
  }
  frames(24,60)
  b.sample(0.8)
  assert.equal(frames(30,30),0)
  assert.equal(frames(10,30),1)
  assert.equal(b.quality,1)
  assert.equal(frames(240,60),0)
  assert.equal(frames(160,60),1)
  assert.equal(b.quality,0)
  assert.equal(frames(250,24),3)
  assert.equal(b.quality,3)
  b.reset()
  assert.equal(frames(120,50),0)
})

test('empty batches skip uploads and only populated matrix ranges return to the GPU', () => {
  const objects = batch(new Group(),new BoxGeometry(),new MeshBasicMaterial(),256)
  function draw(n) {
    objects.count = 0
    for (let i=0;i<n;i++) instance(objects,i,0,0,1)
    flushBatch(objects)
    assert.equal(objects.visible, n>0)
    if (n) assert.deepEqual(objects.instanceMatrix.updateRanges,[{start:0,count:n*16}])
  }
  draw(0)
  draw(12)
  const before = objects.instanceMatrix.version
  draw(0)
  assert.equal(objects.instanceMatrix.version,before)
  draw(2)
  assert.equal(objects.instanceMatrix.version,before+1)
})

test('mobile props reduce triangles while preserving decals and swallow layers', () => {
  const make = () => ({...makeModels(), ...makeExpansionModels(), ...makeWildModels(), ...trailModels()})
  const low = buildProps(true,make), high = make()
  for (const [name,g] of Object.entries(low)) {
    assert.equal(g.hasAttribute('uv'),high[name].hasAttribute('uv'),name)
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite),name)
    assert.equal(g.userData.biteCuts?.length,high[name].userData.biteCuts?.length,name)
    if (g.userData.biteCuts) assert.equal(g.userData.biteCuts.at(-1),g.index.count)
  }
  for (let map=0;map<8;map++) {
    const r = new Run(747,map)
    const cost = models => r.items.reduce((sum,o)=>sum+models[o.kind].index.count/3,0)
    assert.ok(cost(low) < cost(high)*0.82,r.stage.name)
  }
})
