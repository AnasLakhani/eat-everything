import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { christmas, west } from '../../src/adventure.js'
import { Run } from '../../src/island.js'
import { bank, restore, select, startReceipt } from '../../src/progress.js'

const simulator = process.env.SIMULATOR_UDID || 'booted'
const dir = mkdtempSync(join(tmpdir(), 'eat-save-'))
const executable = join(dir, 'SaveTests')
const xcrun = (...args) => execFileSync('xcrun', args, { cwd: import.meta.dirname, encoding: 'utf8' }).trim()

before(() => {
  const sdk = xcrun('--sdk', 'iphonesimulator', '--show-sdk-path')
  const arch = process.arch === 'arm64' ? 'arm64' : 'x86_64'
  xcrun('--sdk', 'iphonesimulator', 'swiftc', '-sdk', sdk, '-target', arch + '-apple-ios16.4-simulator',
    '-module-cache-path', join(dir, 'modules'), '../EatEverything/GameBridge.swift', 'main.swift', '-o', executable)
})
after(() => rmSync(dir, { recursive: true, force: true }))

function relaunch(profile) {
  const id = randomUUID()
  const run = input => xcrun('simctl', 'spawn', simulator, executable, id, input)
  run(JSON.stringify(profile))
  return JSON.parse(run('read'))
}

test('the native bridge preserves the full web profile and pays Gold rush only once across launches', () => {
  const p = restore({ xp: 300, cleared: 3, christmas: 1, audio: false, shareCounts: true })
  assert.ok(select(p, 'map', west))
  const run = new Run(748, west)
  Object.assign(run, { finish: 0.01, t: 30, dashes: 2, xp: 80 })
  const first = startReceipt(p)
  bank(p, run, first)
  assert.equal(first.bonus, 500)
  const saved = relaunch(p)
  // Swift omits nil optional fields. A missing stageId means an island was selected.
  assert.deepEqual({ stageId: null, ...saved }, p)
  const resumed = restore(saved)
  assert.equal(resumed.west, 1)
  const replay = startReceipt(resumed)
  bank(resumed, run, replay)
  assert.equal(replay.bonus, 0)
  assert.equal(resumed.xp, 300 + 500 + 80 * 2)
})

test('older iOS saves still load without a Wild West field', () => {
  const old = { xp: 700, cleared: 2, christmas: 1, character: 1, map: christmas, audio: false }
  const profile = restore(relaunch(old))
  assert.deepEqual(profile, restore(old))
  assert.equal(profile.west, 0)
  const legacy = { scores: [150, 0, 0], map: 0, character: 0, audio: true }
  assert.deepEqual(restore(relaunch(legacy)), restore(legacy))
})

test('chapter progress survives relaunch independently from islands', () => {
  const source = restore({ xp: 1200, map: 1, cleared: 1, character: 1, cityStars: 29, trailStars: 0x8abcde, stageId: 7 })
  assert.deepEqual(restore(relaunch(source)), source)
})
