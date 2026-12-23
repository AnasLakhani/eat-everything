import { pages, pageBody } from './legal.js'
import { makeWorld } from './world.js'
import { beginSteering, updateSteering, isTap } from './controls.js'
import { clamp, Run } from './island.js'
import { crushLevel } from './hazards.js'
import { maps, heroes, campaign } from './adventure.js'
import {
  restore,
  select,
  permitted,
  key,
  rankOf,
  bank,
  startReceipt,
  earnedBadges,
  badges,
  clearedMap,
  heroFor,
} from './progress.js'
import { allStars, available, challenges, crowned, objective } from './challenges.js'
import { levelLabel, choices, preview, results, timeout, achievements } from './choices.js'
import { letter } from './title.js'
import * as sound from './sound.js'
import { news, feedback } from './updates.js'
import { sendFeedback, counters, buttonName, gameActions, sharingAvailable } from './analytics.js'

const el = (id) => document.getElementById(id)
const app = el('app'),
  modal = el('overlay'),
  canvas = el('stage')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const icon = (name) => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>'
const num = (n) => n.toLocaleString('en-US')
const clockText = (seconds) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k))
  } catch {
    return null
  }
}
const phone = window.webkit?.messageHandlers?.eatEverything
const practice = typeof LOCAL_PREVIEW !== 'undefined' && LOCAL_PREVIEW && location.hash === '#practice'
const profile = phone
  ? restore(window.eatEverythingSave)
  : restore(read(key), read('eat-everything.island.1'))
// Local, opt-in frame counter. Only the player can see it.
const previewMeter = typeof LOCAL_PREVIEW !== 'undefined' && LOCAL_PREVIEW && /^#fps(-mobile)?$/.test(location.hash)
const meter = previewMeter || (phone && window.eatEverythingShowFPS === true)
  ? document.createElement('span') : null
let sampleTime = 0, sampleFrames = 0
if (meter) {
  meter.id = 'fps'
  meter.setAttribute('aria-live', 'off')
  app.append(meter)
}
function reportFrame(seconds) {
  sampleTime += seconds
  sampleFrames++
  if (sampleTime < 1) return
  const {calls, triangles} = world.stats
  meter.textContent = Math.round(sampleFrames / sampleTime) + ' FPS · ' + calls + ' draws · ' +
    Math.round(triangles / 1000) + 'k tris · ' + canvas.width + '×' + canvas.height
  sampleTime = sampleFrames = 0
}
const platform = typeof TEST_COUNTS !== 'undefined' && TEST_COUNTS ? 'test' : phone ? 'ios' : 'web'
const metrics = counters(platform)
if (!sharingAvailable) profile.shareCounts = false
metrics.enable(profile.shareCounts)
function track(group, action, amount) {
  metrics.count(group, action, run.stage.name, amount)
}
const actions = gameActions(track)
let adultAnswer
let audio = profile.audio,
  award = null,
  selection = 'map'
let pendingSave
function save() {
  if (practice) return
  clearTimeout(pendingSave)
  pendingSave = undefined
  profile.audio = audio
  if (phone) {
    phone.postMessage({ action: 'save', profile })
    return
  }
  try {
    localStorage.setItem(key, JSON.stringify(profile))
  } catch { track('system', 'save_failed') }
}
let mode = 'home',
  dialog = '',
  world,
  run = new Run(847, profile.map, profile.character, profile.stageId),
  seed = 747
let t = 0,
  pan = 0,
  previous = 0,
  messageTime = 0,
  lastPop = 0,
  hudBottom = 0,
  lastXP = -1,
  lastScore = -1,
  lastCombo = -1,
  lastCool = -1,
  noticeUntil = 0,
  lastSecond = -1
let stick = null,
  endingNoise = false
run.champ = crowned(profile)
const held = new Set(),
  look = { x: 0, y: 0 }
const keys = ['KeyA', 'KeyD', 'KeyS', 'KeyW', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']
const any = (a, b) => Number(held.has(a) || held.has(b))
function clear() {
  held.clear()
  stick = null
  run.destination = null
  el('destination').hidden = true
  el('stick').hidden = true
}
function buttons() {
  app.dataset.mode = mode
  el('game').hidden = mode !== 'play'
  el('meters').hidden = mode !== 'play'
  el('home').hidden = mode !== 'home'
  el('hud').hidden = mode === 'end'
  el('info').hidden = mode !== 'home'
  el('pause').hidden = mode !== 'play'
  el('rank').hidden = el('achievements').hidden = mode !== 'home'
  el('earnedXP').hidden = mode !== 'play'
  const { rank, earned, needed } = rankOf(profile.xp)
  el('rankLabel').textContent = 'Rank ' + rank
  el('rankFill').style.width = (100 * earned) / needed + '%'
  el('rank').setAttribute(
    'aria-label',
    'Rank ' + rank + ', ' + num(earned) + ' of ' + num(needed) + ' XP. Show achievements',
  )
  el('badgeCount').textContent = earnedBadges(profile).length + '/' + badges.length
  el('xp').textContent = num(award ? profile.xp - award.startXP : 0)
  el('tagline').textContent =
    levelLabel(run) + ' · ' +
    run.stage.name + ' · ' + run.stage.seconds + 's'
  el('islandPic').src = run.challenge ? world.stamps[run.challenge.art] : world.views[run.map]
  el('facePic').src = el('abilityPic').src = world.thumb[run.character]
  el('heroCount').textContent =
    heroes.filter((_, i) => permitted(profile, 'character', i)).length + '/' + heroes.length
  const openLevels = maps.filter((_, i) => permitted(profile, 'map', i)).length +
    challenges.filter(c => practice || available(allStars(profile), c.id)).length
  el('mapCount').textContent = openLevels + '/' + (maps.length + challenges.length)
  el('guideTip').textContent = run.stage.dodge ?? run.stage.tip
  el('steerHint').textContent = run.challenge ? run.stage.goal : 'Tap to move · Drag to steer'
  el('keyHint').hidden = !!run.challenge
  el('playerName').textContent = run.hero.name
  el('perk').textContent = run.hero.ability
  canvas.setAttribute('aria-label', run.hero.name + ' in ' + run.stage.name)
  app.dataset.map = run.map
  el('soundIcon').setAttribute('href', audio ? '#i-sound' : '#i-muted')
  el('sound').setAttribute('aria-label', audio ? 'Mute sound' : 'Enable sound')
}
function close() {
  if (dialog === 'pause' && mode === 'play') track('control', 'resumed')
  dialog = ''
  if (modal.open) modal.close()
  app.focus({ preventScroll: true })
  previous = performance.now()
}
function setLevel() {
  el('level').textContent = 'Size ' + (run.level + 1)
  el('target').textContent = run.challenge ? objective(run) : run.boss ? run.stage.goal : 'Next · ' + run.stage.targets[run.level]
}
function reset(home = false, challengeId = profile.stageId) {
  if (mode === 'play' && !award?.finished) track('round', run.started ? 'left' : 'cancelled')
  dialog = ''
  close()
  clear()
  world.reset()
  run = new Run(seed++, profile.map, profile.character, challengeId)
  run.champ = crowned(profile)
  mode = home ? 'home' : 'play'
  actions.reset()
  track('screen', mode)
  if (meter) sampleFrames = sampleTime = 0
  if (!home) track('round', 'opened')
  pan = home ? 0 : reduced ? 1 : 0
  award = home ? null : startReceipt(profile)
  el('milestone').hidden = true
  messageTime = lastPop = 0
  lastXP = lastCombo = lastCool = lastSecond = -1
  hudBottom = 0
  endingNoise = false
  el('floats').replaceChildren()
  el('message').hidden = true
  el('guide').hidden = false
  el('chain').hidden = true
  buttons()
  setLevel()
  el('arrow').setAttribute('hidden', '')
  if (!home) hud()
  if (!home) uiClick('play')
}
function show(name, i = 0) {
  track('screen', name)
  clear()
  dialog = name
  const stage = run.stage
  let body = ''
  if (name === 'map' || name === 'character') {
    selection = name
    body = choices(name, profile, world, practice)
  } else if (name === 'preview') {
    body = preview(selection, i, world)
  } else if (name === 'result') {
    body = results(run, profile, award, world)
  } else if (name === 'timeout') {
    body = timeout(run, profile, award, world)
  } else if (name === 'achievements' || name === 'newBadges') {
    body = achievements(profile, world, name === 'newBadges' ? award : null)
  } else if (name === 'news') {
    body = news(world)
  } else if (name === 'feedback') {
    const a = 11 + Math.floor(Math.random() * 7)
    const b = 5 + Math.floor(Math.random() * 5)
    adultAnswer = a * b
    body = feedback(stage.name, sharingAvailable, a, b)
  } else if (name === 'privacy') {
    const a = 11 + Math.floor(Math.random() * 7)
    const b = 5 + Math.floor(Math.random() * 5)
    adultAnswer = a * b
    body = `<h2 id="title">Privacy</h2>
      <p>Eat Everything plays offline. Your progress and settings stay on this device.</p>
      ${sharingAvailable ? `<p><strong>Share game counts · ${profile.shareCounts ? 'On' : 'Off'}</strong></p>
      <p>Optional counts of taps, play, rewards and errors help us improve the game. Our server on Vercel receives your network address and sends only game counts to PostHog. No player IDs, ads or recordings.</p>
      ${profile.shareCounts
        ? '<button class="underline privacy" data-act="privacy_off">Stop sharing</button>'
        : `<p>For adults only. To share counts, solve ${a} × ${b}. You can turn sharing off here anytime.</p>
          <input id="adultAnswer" type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Answer" size="4">
          <button class="underline privacy" data-act="privacy_on">Share counts</button>
          <p role="status" id="gateError"></p>`}` : '<p>Game counts are disabled in this build.</p>'}
      ${['privacy','terms','support'].map(key =>
        `<details class="policy"><summary>${pages[key][0]}</summary>${pageBody(key)}</details>`
      ).join('')}
      <div class="actions"><button class="action" data-act="close">Back</button></div>`
  } else {
    const isHelp = name === 'help'
    const steer = 'Tap a spot to walk there, or drag to steer.' + (phone ? '' : ' You can also use arrow keys or WASD.')
    const dash = phone
      ? 'Tap <strong>Dash</strong>'
      : 'Tap <strong>Dash</strong> or press Space'
    const reward = stage.bonus ? 'the ' + stage.badge + ' badge' :
      heroes[heroFor(run.map)]?.name ?? campaign[run.map + 1]?.name ?? 'the Space ace badge'
    const instruction = isHelp
      ? '<p>' +
        steer +
        ' Your first move or dash starts the <strong>' +
        stage.seconds +
        '-second clock.</strong></p><p>Get close to eat. ' +
        dash +
        ' for a boost. ' +
        stage.tip +
        (stage.dodge ? '. ' + stage.dodge + ' until size 4. Then smash through!' : '.') +
        (run.challenge ? '</p><p><strong>' : '</p><p>Reach size 6 and <strong>') +
        stage.goal.toLowerCase().replace('!', '') +
        '</strong> before time runs out' +
        (run.challenge || clearedMap(profile, run.map) ? '' : ' to unlock ' + reward) +
        '.</p><p>Each bite earns XP. Chain bites for up to 5× XP. Keep your XP even if time runs out. Tap the trophy to see badges.</p>'
      : '<p><strong>' +
        clockText(run.secondsLeft) +
        ' left</strong><br>' +
        num(profile.xp - award.startXP) +
        ' XP · ' +
        run.count +
        ' bites</p><p><strong>' +
        (run.challenge ? objective(run) : run.boss ? stage.goal : 'Next · ' + stage.targets[run.level]) +
        '</strong></p>'
    body =
      '<h2 id="title">' +
      (isHelp ? 'How to play' : 'Paused') +
      '</h2><p class="where">' +
      levelLabel(run) +
      ' · ' +
      stage.name +
      '</p>' +
      instruction +
      '<div class="unlocked" style="--tone:' +
      run.hero.bg +
      '"><img alt="" src="' +
      world.thumb[run.character] +
      '"><div><strong>' +
      run.hero.name +
      '</strong><p>' +
      run.hero.detail +
      '</p></div></div>' +
      '<div class="actions">' +
      (isHelp
        ? ''
        : '<button class="circle" aria-label="Home" data-act="home">' + icon('home') + '</button>') +
      '<button class="action" data-act="close">' +
      (isHelp ? 'Got it' : 'Resume') +
      '</button></div>' +
      (!isHelp ? '<button class="underline" data-act="levels">Levels</button>' : '') +
      (isHelp ? '<button class="underline privacy" data-act="feedback">Feedback</button><button class="underline privacy" data-act="privacy">Privacy</button>' : '')
  }
  modal.dataset.dialog = name
  el('inside').innerHTML = body
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  const focus = modal.querySelector('.action,[aria-pressed=true]')
  focus?.focus({ preventScroll: true })
  if (name === 'map') {
    const list = modal.querySelector('.levelList')
    const groups = [...list.querySelectorAll('.levelGroup')]
    const jumps = modal.querySelectorAll('.levelJumps button')
    const updateJump = () => {
      const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 2
      const current = atEnd ? groups.length - 1 : groups.filter(g => g.offsetTop <= list.scrollTop + 48).length - 1
      jumps.forEach((b, i) => b.setAttribute('aria-current', String(i === current)))
    }
    list.onscroll = updateJump
    const active = focus?.closest('.levelGroup')
    const target = i ? groups[i] : active
    if (target) list.scrollTop = target.offsetTop
    if (!i && focus && focus.getBoundingClientRect().bottom > list.getBoundingClientRect().bottom)
      focus.scrollIntoView({ block: 'nearest' })
    updateJump()
  }
}
function chooseStage(id) {
  if (!challenges[id]) return false
  if (practice) profile.stageId = id
  else if (!select(profile, 'stageId', id)) return false
  save()
  return true
}
function dismiss() {
  if (dialog === 'newBadges') return show(run.finish ? 'result' : 'timeout')
  if (dialog === 'privacy') return show('help')
  if (dialog === 'preview') return show(selection)
  if (dialog === 'result' || dialog === 'timeout') reset(true)
  else close()
}
function pause(automatic = false) {
  if (!modal.open && mode === 'play') {
    if (automatic) track('control', 'pause_auto')
    save()
    show('pause')
  }
}
function boost() {
  if (mode !== 'play' || modal.open) return
  const goal = run.destination
  const [dx, dz] = goal ? [goal.x - run.x, goal.z - run.z] : direction()
  if (Math.hypot(dx, dz) > 0.07) {
    run.hx = dx / Math.hypot(dx, dz)
    run.hz = dz / Math.hypot(dx, dz)
  }
  if (!run.dash()) track('control', 'dash_blocked')
  app.focus({ preventScroll: true })
}
function hint(text, small = false, duration = 1.33) {
  const o = el('message')
  o.textContent = text
  o.hidden = false
  o.classList.toggle('tip', small)
  messageTime = t + duration
  if (!reduced)
    o.animate(
      [
        { scale: '.75', opacity: 0 },
        { scale: '1.09', opacity: 1, offset: 0.61 },
        { scale: '1', opacity: 1 },
      ],
      { duration: 205 },
    )
}
function pop(ev) {
  const { it, xp } = ev
  if (reduced || t - lastPop < 0.079 || (t < messageTime && !el('message').classList.contains('tip')))
    return
  lastPop = t
  const [x, y] = world.project(it.x, it.h * 0.63, it.z)
  const o = document.createElement('b')
  o.className = 'float' + (it.tier > 1 ? ' rich' : '')
  o.textContent = '+' + xp + ' XP'
  o.style.left = clamp(x, 47, innerWidth - 47) + 'px'
  o.style.top = clamp(y, 95, innerHeight - 36) + 'px'
  el('floats').append(o)
  o.onanimationend = () => o.remove()
}
function collectXP() {
  if (!award || award.finished || (award.banked === run.xp && !run.expired && !run.finish)) return
  const count = award.badges.length
  const heroCount = award.heroes.length
  const earned = run.xp - award.banked
  const bonus = award.bonus
  const previousRank = rankOf(profile.xp).rank
  const milestone = bank(profile, run, award)
  if (practice && run.finish && run.challenge) {
    award.nextStage = (run.challenge.id + 1) % challenges.length
    profile.stageId = award.nextStage
  }
  if (earned) track('xp', 'earned', earned)
  if (award.bonus > bonus) track('xp', 'bonus', award.bonus - bonus)
  for (const badge of award.badges.slice(count)) track('badge', badge.name)
  for (const id of award.heroes.slice(heroCount)) track('unlocked', heroes[id].name)
  if (award.first) {
    track('round', 'first_clear')
    if (!run.challenge && award.next !== null) track('unlocked', maps[award.next].name)
  }
  const ranks = rankOf(profile.xp).rank - previousRank
  if (ranks > 0) track('gameplay', 'rank_up', ranks)
  if (milestone) save()
  else pendingSave ??= setTimeout(save, 900)
  if (!milestone || award.finished) return
  const rank = rankOf(profile.xp).rank
  const badge = award.badges[count]
  const notice = el('milestone')
  const rankUp = rank > previousRank
  const title = badge ? badge.name + '  +' + badge.xp + ' XP' : 'Rank ' + rank + ' reached!'
  notice.innerHTML =
    icon(badge ? 'trophy' : 'star') +
    '<span>' +
    title +
    (rankUp && badge ? ' · Rank ' + rank : '') +
    '</span>'
  notice.hidden = false
  noticeUntil = t + 1.8
  sound.badge()
  if (!reduced)
    notice.animate(
      [
        { opacity: 0, translate: '0 10px' },
        { opacity: 1, translate: '0 0' },
      ],
      { duration: 180 },
    )
}
function handle() {
  collectXP()
  if (profile.shareCounts) actions.update(run)
  let biggestBite = -1
  for (const ev of run.events) {
    if (
      phone &&
      audio &&
      !reduced &&
      (ev.type === 'dash' || ev.type === 'grow' || ev.type === 'island')
    ) {
      phone.postMessage({ action: ev.type })
    }
    world.effect(ev)
    if (ev.type === 'grab') pop(ev)
    if (ev.type === 'chomp') biggestBite = Math.max(biggestBite, ev.it.tier)
    if (ev.type === 'large' && t > messageTime) {
      hint('Need size ' + (ev.it.tier + 1) + '!', true, 1.06)
    }
    if (ev.type === 'bell') {
      sound.bell()
      hint('+2 seconds!', true, 0.85)
    }
    if (ev.type === 'dash') sound.dash()
    if (ev.type === 'horseshoe') {
      sound.bell()
      if (t > messageTime) hint('Dash ready!', true, 0.66)
    }
    if (ev.type === 'bump') sound.bump()
    if (ev.type === 'hazard') {
      sound.bump()
      if (t > messageTime) hint(run.stage.hit, true, 0.8)
    }
    if (ev.type === 'magnet') {
      sound.jump()
      if (t > messageTime) hint('Magnet!', true, 0.7)
    }
    if (ev.type === 'spring') {
      sound.jump()
      if (t > messageTime) hint('Boing!', true, 0.57)
    }
    if (ev.type === 'grow' && !run.finish) {
      setLevel()
      sound.up()
      el('floats').replaceChildren()
      const canSmash = run.hazards.length && ev.level === crushLevel
      if (run.challenge && run.challenge.id !== 5) {
        if (run.challenge.id === 3) hint(run.level === 2 ? 'Eat cars!' : 'Eat cones!')
      } else hint(run.boss ? 'Catch it!' : canSmash ? 'Smash through!' : run.stage.calls[ev.level])
      if (!reduced) el('flash').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 362 })
    }
    if (ev.type === 'timeout') {
      mode = 'end'
      buttons()
      el('floats').replaceChildren()
      sound.timeUp()
      show('timeout')
    }
    if (ev.type === 'island' || ev.type === 'goal') {
      mode = 'end'
      clear()
      buttons()
      sound.up(true)
    }
  }
  if (biggestBite >= 0) sound.bite(biggestBite, run.chain)
  if (run.events.length && mode === 'end') metrics.flush()
  run.events.length = 0
}
function tracker() {
  const marker = el('destination')
  marker.hidden = !run.destination
  if (run.destination) {
    const [x, y] = world.project(run.destination.x, 0, run.destination.z)
    marker.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%, -50%)'
  }
  const arrow = el('arrow')
  let b = run.boss
  if (!b && run.challenge && run.started) {
    let nearest = Infinity
    for (const item of run.items) {
      if (!item.marked || item.hidden || item.state || item.tier > run.level) continue
      const distance = (item.x - run.x) ** 2 + (item.z - run.z) ** 2
      if (distance < nearest) {
        nearest = distance
        b = item
      }
    }
  }
  if (!b || run.finish) {
    arrow.setAttribute('hidden', '')
    return
  }
  const [u, v] = world.project(b.x, run.challenge?.boss ? 3 : run.boss ? 5.31 : 0.6, b.z)
  const dx = u - innerWidth / 2,
    dz = v - innerHeight / 2
  const length = Math.hypot(dx, dz) || 1
  const radius = clamp(Math.min(innerWidth, innerHeight) * 0.075, 30, 64)
  // On narrow screens the size meter sits below the timer. Keep the chase arrow clear of both.
  if (!hudBottom) {
    hudBottom = Math.max(
      el('hud').getBoundingClientRect().bottom,
      el('progress').getBoundingClientRect().bottom,
    )
  }
  const top = hudBottom + radius * 0.82
  const outside =
    u < radius || u > innerWidth - radius || v < top + radius * 1.11 || v > innerHeight - radius * 1.75
  const range = Math.min(
    (innerWidth * 0.5 - radius) / Math.max(Math.abs(dx), 1),
    Math.max(0, innerHeight * 0.5 - (dz < 0 ? top : radius * 2.35)) / Math.max(Math.abs(dz), 1),
    1,
  )
  const x = outside ? innerWidth / 2 + dx * range : u
  const y = outside ? innerHeight / 2 + dz * range : v - radius * 1.11
  arrow.toggleAttribute('hidden', ((!run.boss || run.challenge?.boss) && !outside) || length < radius * 0.68)
  arrow.style.transform =
    'translate(-50%,-50%) translate(' +
    x +
    'px,' +
    y +
    'px) rotate(' +
    (outside ? Math.atan2(dz, dx) : Math.PI * 0.5) +
    'rad)'
}
function hud() {
  const seconds = run.secondsLeft
  if (seconds !== lastSecond) {
    const timer = el('timer')
    el('time').textContent = clockText(seconds)
    timer.classList.toggle('urgent', seconds <= 10)
    if (seconds <= 10 && !reduced) {
      timer.animate([{ scale: '1.09' }, { scale: '1' }], { duration: 215, easing: 'ease-out' })
    }
    if (seconds <= 5) sound.tick()
    lastSecond = seconds
  }
  const xp = profile.xp - award.startXP
  if (xp !== lastXP || run.score !== lastScore) {
    lastScore = run.score
    lastXP = xp
    el('xp').textContent = num(xp)
    if (run.challenge) setLevel()
    const fraction = run.challenge ? run.score / run.challenge.target : run.progress
    el('fill').style.transform = 'scaleX(' + fraction + ')'
  }
  if (run.started && !el('guide').hidden) el('guide').hidden = true
  if (lastCombo !== run.combo) {
    lastCombo = run.combo
    el('chain').hidden = run.combo <= 1
    el('mult').textContent = run.combo + '× combo'
  }
  if (run.combo > 1)
    el('chainFill').style.transform = 'scaleX(' + clamp(run.chainTime / run.hero.chain) + ')'
  const cooldown = Math.ceil(100 * run.cool / run.hero.cool)
  if (lastCool !== cooldown) {
    if (lastCool < 0 || !lastCool || !cooldown)
      el('dash').setAttribute('aria-disabled', cooldown ? 'true' : 'false')
    el('dash').style.setProperty('--cd', cooldown + '%')
    lastCool = cooldown
  }
  if (t >= noticeUntil) el('milestone').hidden = true
  const perk = run.sliding
    ? 'Ice boost!'
    : run.pull
      ? 'Magnet!'
      : run.onLava
        ? 'Fast recharge!'
        : run.map === 5 && run.spring
          ? 'Moon jump!'
          : run.hero.ability
  if (el('perk').textContent !== perk) el('perk').textContent = perk
  if (t >= messageTime) el('message').hidden = true
}

// Unlock Web Audio on the first user gesture, even if the player opens a menu first.
function uiClick(name) {
  sound.enable(audio)
  sound.click(name)
}
function openMenu(name) {
  uiClick()
  show(name)
}
// Capture before a click swaps the dialog or removes the pressed tile.
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b && profile.shareCounts) track('button', buttonName(b, dialog, selection === 'map' ? maps : heroes))
}, true)
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  track('control', 'dismiss')
  uiClick('back')
  dismiss()
})
modal.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const action = b.dataset.act
  // Round starts get their own confirmation in reset().
  if (!['next', 'retry', 'replay'].includes(action))
    uiClick(action === 'close' || action === 'home' ? 'back' : 'tap')
  if (b.dataset.pick !== undefined) {
    const i = Number(b.dataset.pick)
    const item = (selection === 'map' ? maps : heroes)[i]
    if (!permitted(profile, selection, i)) {
      track('locked', item.name)
      return show('preview', i)
    }
    track('selected', item.name)
    select(profile, selection, i)
    save()
    return reset(true)
  }
  switch (action) {
    case 'levelJump': {
      const list = modal.querySelector('.levelList')
      list.scrollTop = list.querySelectorAll('.levelGroup')[Number(b.dataset.index)].offsetTop
      return
    }
    case 'stage':
      if (dialog === 'map' && chooseStage(Number(b.dataset.index))) {
        track('selected', challenges[profile.stageId].name)
        reset(true)
      }
      return
    case 'levels':
      if (mode !== 'home') reset(true)
      return show('map', dialog === 'news' ? 1 : 0)
    case 'feedback':
      return show('feedback')
    case 'sendFeedback': {
      const status = el('gateError')
      const rating = modal.querySelector('input[name=rating]:checked')
      if (!rating) {
        status.textContent = 'Pick one choice first.'
        return
      }
      if (Number(el('adultAnswer').value) !== adultAnswer) {
        status.textContent = 'Please ask an adult to try again.'
        return
      }
      b.disabled = true
      const controls = modal.querySelectorAll('input')
      controls.forEach(input => input.disabled = true)
      status.textContent = 'Sending…'
      sendFeedback(platform, rating.value, run.stage.name).then(ok => {
        if (!b.isConnected) return
        status.textContent = ok ? 'Thanks for your feedback!' : 'Could not send. Please try again.'
        if (ok) b.hidden = true
        else {
          controls.forEach(input => input.disabled = false)
          b.disabled = false
        }
      })
      return
    }
    case 'privacy_on':
    case 'privacy_off':
      if (action === 'privacy_on' && Number(el('adultAnswer').value) !== adultAnswer) {
        el('gateError').textContent = 'Please ask an adult to try again.'
        return
      }
      profile.shareCounts = action === 'privacy_on'
      metrics.enable(profile.shareCounts)
      save()
      if (profile.shareCounts) track('button', 'privacy_on')
      return show('privacy')
    case 'newBadges':
      return show('newBadges')
    case 'characters':
      return show('character')
    case 'privacy':
      return show('privacy')
    case 'home':
      return reset(true)
    case 'retry':
      return reset(false, run.challenge?.id)
    case 'next':
      if (award.nextStage !== null) {
        if (chooseStage(award.nextStage)) reset()
        return
      }
      select(profile, 'map', award.next)
      save()
      return reset()
    case 'replay':
      select(profile, 'map', run.map)
      save()
      return reset()
    default:
      dismiss()
  }
})
el('achievements').onclick = el('rank').onclick = () => openMenu('achievements')
el('maps').onclick = () => openMenu('map')
el('heroes').onclick = () => openMenu('character')
el('play').onclick = () => reset()
el('pause').onclick = () => {
  uiClick()
  pause()
}
el('news').onclick = () => openMenu('news')
el('info').onclick = () => openMenu('help')
el('sound').onclick = () => {
  audio = !audio
  track('control', audio ? 'sound_on' : 'sound_off')
  uiClick()
  buttons()
  save()
  app.focus()
}
el('dash').onclick = boost
document.addEventListener('keydown', (e) => {
  if (!world || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.code === 'KeyP' && dialog === 'pause') {
    track('control', 'resume_keyboard')
    uiClick('back')
    close()
    return
  }
  if (modal.open) return
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (!e.repeat && mode === 'play') {
      track('control', 'pause_keyboard')
      uiClick()
      pause()
    }
    return
  }
  if (
    e.target instanceof HTMLButtonElement &&
    e.target.matches(':focus-visible') &&
    ['Space', 'Enter'].includes(e.code)
  )
    return
  if (![...keys, 'Space', 'Enter'].includes(e.code)) return
  e.preventDefault()
  if (e.repeat) return
  if (mode === 'home') {
    track('control', 'start_keyboard')
    reset()
    if (!keys.includes(e.code)) return
  }
  if (mode !== 'play') return
  if (e.code === 'Space') {
    track('control', 'dash_keyboard')
    boost()
  }
  if (keys.includes(e.code)) {
    track('control', 'steer_keyboard')
    run.destination = null
    if (stick) stick.point = null
    held.add(e.code)
  }
})
document.addEventListener('keyup', (e) => {
  if (held.delete(e.code) && !held.size) track('control', 'steer_stop')
})
function pointer(e) {
  updateSteering(stick, e)
  if (stick.mouse) {
    stick.dx = e.clientX - innerWidth / 2
    stick.dz = e.clientY - innerHeight / 2
  } else {
    el('stick').hidden = !stick.dragging
    stick.dx = e.clientX - stick.x
    stick.dz = e.clientY - stick.y
    const f = Math.min(1, 38 / (Math.hypot(stick.dx, stick.dz) || 1))
    el('thumb').style.transform = 'translate(' + stick.dx * f + 'px,' + stick.dz * f + 'px)'
  }
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || stick || modal.open) return
  const starting = mode === 'home'
  if (mode === 'home') {
    if (
      Math.abs(e.clientX - innerWidth * 0.5) < innerHeight * 0.219 &&
      Math.abs(e.clientY - innerHeight * 0.53) < innerHeight * 0.206
    ) {
      track('control', 'start_monster')
      reset()
    } else return
  }
  if (mode !== 'play') return
  run.destination = null
  stick = beginSteering(e)
  if (!starting && !held.size) stick.point = world.pick(stick.x, stick.y)
  track('control', stick.mouse ? 'steer_mouse' : 'steer_touch')
  canvas.setPointerCapture(stick.id)
  if (!stick.mouse) {
    el('stick').style.left = stick.x + 'px'
    el('stick').style.top = stick.y + 'px'
  }
  pointer(e)
})
canvas.addEventListener('pointermove', (e) => {
  if (stick?.id === e.pointerId) pointer(e)
  look.x = (e.clientX / innerWidth) * 2 - 1
  look.y = (e.clientY / innerHeight) * 2 - 1
})
for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(evt, (e) => {
    if (stick?.id === e.pointerId) {
      if (stick.point && isTap(stick, e)) run.moveTo(stick.point.x, stick.point.z)
      track('control', 'steer_stop')
      stick = null
      el('stick').hidden = true
    }
  })
function direction() {
  let x = any('KeyD', 'ArrowRight') - any('KeyA', 'ArrowLeft')
  let z = any('KeyS', 'ArrowDown') - any('KeyW', 'ArrowUp')
  if (!x && !z && stick && (stick.dragging || (stick.mouse && performance.now() >= stick.tapUntil))) {
    const d = Math.hypot(stick.dx, stick.dz)
    if (d > (stick.mouse ? 12 : 4)) {
      const f = 1 / Math.max(stick.mouse ? 67 : 37, d)
      x = stick.dx * f
      z = stick.dz * f
    }
  }
  return [x, z]
}
setInterval(metrics.flush, 20000)
window.addEventListener('error', () => track('system', 'runtime_error'))
window.addEventListener('unhandledrejection', () => track('system', 'runtime_error'))
window.addEventListener('pagehide', (e) => {
  if (!e.persisted && mode === 'play') track('round', run.started ? 'left' : 'cancelled')
  save()
  metrics.flush()
})
// On mobile browsers audio must start in response to a gesture.
let active = true
function unlockMusic() {
  active = true
  if (audio && mode === 'home') sound.enable(true)
}
document.addEventListener('pointerup', unlockMusic)
document.addEventListener('keydown', unlockMusic)
window.addEventListener('focus', () => { active = true })
window.addEventListener('blur', () => {
  active = false
  sound.menu(false)
  clear()
  pause(true)
  metrics.flush()
})
document.addEventListener('visibilitychange', () => {
  track('system', document.hidden ? 'background' : 'foreground')
  if (document.hidden) {
    sound.menu(false)
    pause(true)
    clear()
    metrics.flush()
  }
  previous = performance.now()
})
function frame(now) {
  // Cap physics on slow frames without giving extra time on slower devices.
  const elapsed = Math.max(0, (now - previous) / 1000)
  const dt = Math.min(elapsed, 0.089)
  previous = now
  sound.menu(active && audio && mode === 'home' && !document.hidden)
  if (!modal.open && !document.hidden) {
    t += dt
    if (mode !== 'home') {
      pan = clamp(pan + dt * 1.947)
      const [x, z] = direction()
      if (pan > 0.53) {
        // Keep the collision step small during low frame rates and fast dashes.
        const parts = Math.ceil(dt * 100)
        for (let i = 0; i < parts; i++) run.step(dt / parts, x, z, elapsed / parts)
        handle()
      }
      if (mode === 'play') hud()
      if (mode === 'end') {
        if (run.challenge && !run.boss) {
          if (run.finish > 0.65) show('result')
        } else if (run.finish > 3.08 && !endingNoise) {
          sound.gulp()
          endingNoise = true
        }
        if (run.finish > 4.29) {
          show('result')
          sound.up(true)
        }
      }
    }
    world.render(run, t, dt, pan, look)
    if (mode === 'play') tracker()
    if (meter) reportFrame(elapsed)
  }
  requestAnimationFrame(frame)
}
async function init() {
  if (window.eatEverythingRetry) track('button', 'startup_retry')
  try {
    await letter(el('logo'))
    const mobile = !!phone || matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 1 || (!!meter && location.hash === '#fps-mobile')
    world = makeWorld(canvas, reduced, mobile)
    world.render(run, 0.133, 0, 0, look)
  } catch (err) {
    track('system', 'startup_failed')
    metrics.flush()
    console.error(err)
    world = null
    if (phone) phone.postMessage({ action: 'failed' })
    else el('loading').textContent = 'Please open this game in a browser with WebGL 2 enabled.'
    return
  }
  if (audio) sound.enable(true)
  buttons()
  track('system', 'ready')
  track('screen', 'home')
  el('loading').hidden = true
  if (practice) show('map', 1)
  if (phone) requestAnimationFrame(() => phone.postMessage({ action: 'ready' }))
  window.addEventListener('resize', () => {
    clear()
    hudBottom = 0
    world.resize()
    if (dialog === 'map') {
      const jump = modal.querySelector('[aria-current=true]')
      const list = modal.querySelector('.levelList')
      if (jump) list.scrollTop = list.querySelectorAll('.levelGroup')[Number(jump.dataset.index)].offsetTop
    }
    world.render(run, t, 0, pan, look)
  })
  previous = performance.now()
  requestAnimationFrame(frame)
}
init()
