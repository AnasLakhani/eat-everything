import { available, challenges, chapters, chapterCount, allStars, crowned, objective } from './challenges.js'
import { heroes, maps, campaign } from './adventure.js'
import { badges, progress, unlocked, earnedBadges, rankOf, permitted, requirement, clearedMap } from './progress.js'

const icon = (id) => '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>'
const image = (src) => '<img alt="" src="' + src + '">'
const num = (n) => n.toLocaleString('en-US')
const heading = (word) => '<h2 id="title">' + word + '</h2>'
const x = '<button class="circle exit" aria-label="Close" data-act="close">' + icon('back') + '</button>'

export function choices(type, profile, world, practice = false) {
  if (type === 'map') return levelList(profile, world, practice)
  const rows = heroes.map((item, i) => {
    const open = permitted(profile, type, i)
    const active = profile.character === i
    const status = open ? active ? 'Selected' : 'Choose' : requirement(type, i)
    return `<button data-pick="${i}" aria-label="${item.name}. ${item.ability}. ${status}" aria-pressed="${active}"
      class="tile ${open ? '' : 'locked'}" style="--tone:${item.bg}">
      <span class="art">${image(world.thumb[i])}</span>
      <span class="details"><b>${item.name}</b><small>${item.ability}</small><em>${status}</em></span>
      <i>${icon(active ? 'check' : open ? 'start' : 'lock')}</i></button>`
  }).join('')
  return heading('Characters') + x + '<div class="shelf character">' + rows + '</div>'
}

// Both existing island saves and the 30 new clears have stable, separate IDs.
// Only the player-facing level numbers form one continuous sequence.
export const levelNumber = id => campaign.length + id + 1
export function levelLabel(run) {
  if (run.stage.bonus) return 'Special'
  return 'Level ' + (run.challenge ? levelNumber(run.challenge.id) : run.map + 1)
}
function levelList(profile, world, practice) {
  const mask = allStars(profile)
  const groups = [
    { name: 'Islands', levels: campaign, tone: '#99e3ff' },
    ...chapters.map((c,i) => ({ ...c, levels: challenges.slice(i*6,i*6+6) })),
    { name: 'Specials', levels: maps.filter(m => m.bonus), tone: '#ffcb67' },
  ]
  const jumps = groups.map((g,i) => {
    const range = i === groups.length - 1 ? 'Specials' : (i*6+1) + '–' + (i*6+6)
    return `<button data-act="levelJump" data-index="${i}" aria-label="${range} · ${g.name}" style="--tone:${g.tone}">
      ${range === 'Specials' ? icon('star') : range}</button>`
  }).join('')
  const sections = groups.map(({name,levels},i) => {
    const ch = i-1
    const count = levels.filter(l => l.id === undefined ? clearedMap(profile, maps.indexOf(l)) : mask & (1 << l.id)).length
    const lockedGroup = ch > 0 && ch < chapters.length && !practice && !available(mask, ch*6)
    const note = lockedGroup ? 'Clear 4 in ' + chapters[ch-1].name : count + '/' + levels.length + ' cleared'
    const cards = levels.map(l => {
      const island = l.id === undefined
      const id = island ? maps.indexOf(l) : l.id
      const number = l.bonus ? '★' : island ? id+1 : levelNumber(id)
      const active = island ? profile.stageId === null && id === profile.map : profile.stageId === id
      const open = island ? permitted(profile,'map',id) : practice || available(mask,id)
      const done = island ? clearedMap(profile,id) : !!(mask & (1 << id))
      const status = !open ? island ? requirement('map',id) : lockedGroup ? note : 'Clear 4 in ' + name
        : (done ? 'Cleared · ' : active ? 'Selected · ' : '') + l.seconds + 's'
      const art = island ? world.views[id] : world.stamps[l.art]
      const action = island ? `data-pick="${id}"` : `data-act="stage" data-index="${id}"`
      return `<button class="stageCard" style="--tone:${l.bg ?? l.color}" ${action} aria-pressed="${active}"
        aria-label="${l.bonus ? 'Special' : 'Level ' + number}. ${l.name}. ${l.goal}. ${status}" ${!open && !island ? 'disabled' : ''}>
        <span class="stageArt"><b>${number}</b>${image(art)}
        <i>${icon(!open ? 'lock' : done || active ? 'check' : 'start')}</i></span>
        <strong>${l.name}</strong><small>${l.goal}</small><em>${status}</em></button>`
    }).join('')
    return `<section class="levelGroup"><h3>${name}<small>${note}</small></h3><div class="stages">${cards}</div></section>`
  }).join('')
  return `${heading('Levels')}${x}<p class="levelHint">${practice ? 'Practice · No saves' : '36 levels + 2 specials'}</p>
    <div class="levelJumps">${jumps}</div><div class="levelList">${sections}</div>`
}

export function preview(type, i, world) {
  const isMap = type === 'map',
    obj = (isMap ? maps : heroes)[i]
  return (
    heading(obj.name) +
    x +
    '<div class="sample" style="--tone:' +
    obj.bg +
    '">' +
    image(isMap ? world.views[i] : world.thumb[i]) +
    '</div>' +
    '<p>' +
    (isMap ? obj.tip + '. ' + obj.goal + ' You have ' + obj.seconds + ' seconds.' : obj.detail) +
    '</p><p class="lockedText">' +
    icon('lock') +
    requirement(type, i) +
    ' to unlock</p>' +
    '<button class="action" data-act="close">Back</button>'
  )
}
function stamp(b, world) {
  return b.art === 'clock' ? icon('clock') : image(world.stamps[b.art])
}
function xpTrack(profile, receipt = null) {
  const { rank, earned, needed } = rankOf(profile.xp)
  const up = receipt && rankOf(receipt.startXP).rank < rank
  return `<div class="xpTrack${up ? ' ranked' : ''}">
    <div><b>${up ? 'Rank up! ' : ''}Rank ${rank}</b><span>${num(earned)} / ${num(needed)} XP</span></div>
    <div class="rail" role="progressbar" aria-label="XP toward rank ${rank + 1}" aria-valuemin="0" aria-valuenow="${earned}" aria-valuemax="${needed}"><i style="width:${(100 * earned) / needed}%"></i></div>
  </div>`
}
export function achievements(profile, world, receipt) {
  const owned = earnedBadges(profile)
  const next = heroes.filter((h) => h.rank > rankOf(profile.xp).rank).sort((a, b) => a.rank - b.rank)[0]
  const list = receipt ? receipt.badges : badges
  const rows = list
    .map((b) => {
      const done = unlocked(profile, b),
        amount = progress(profile, b)
      return `<li class="milestone ${done ? 'earned' : ''}">
      <div class="seal">${stamp(b, world)}${done ? '<i>' + icon('check') + '</i>' : ''}</div>
      <div class="milestoneText"><b>${b.name}</b><small>${b.goal}</small>
        ${!done && b.target > 1 ? `<div class="counter"><div class="rail"><i style="width:${(100 * amount) / b.target}%"></i></div>${num(amount)} / ${num(b.target)}</div>` : ''}
      </div>
      <span class="prize">+${b.xp} XP</span>
    </li>`
    })
    .join('')
  return (
    heading(receipt ? 'New badges' : 'Achievements') +
    x +
    `<div class="passport">${xpTrack(profile)}
    <p>${num(profile.xp)} total XP <span>·</span> ${owned.length} of ${badges.length} badges</p>
    ${receipt ? '' : next ? `<button class="nextHero" data-act="characters">${image(world.thumb[heroes.indexOf(next)])} ${next.name} unlocks at rank ${next.rank} <span>›</span></button>` : ''}</div>
    <ul class="collection">${rows}</ul>` +
    (receipt ? '<button class="action" data-act="close">Back</button>' : '')
  )
}
function rewards(run, profile, award, world) {
  const gained = profile.xp - award.startXP
  const n = award.badges.length
  const badgesLine = n
    ? `<button class="newBadges" data-act="newBadges" aria-label="View new badges">
    <span class="stampRow">${award.badges
      .slice(0, 3)
      .map((b) => stamp(b, world))
      .join('')}</span>
    <span>${n === 1 ? award.badges[0].name : n + ' new badges'}<small>+${num(award.bonus)} XP included</small></span>
    <span>›</span></button>`
    : ''
  const heroesLine = award.heroes
    .map(
      (i) => `<div class="unlocked" style="--tone:${heroes[i].bg}">
    ${image(world.thumb[i])}
    <div><strong>${heroes[i].name} unlocked!</strong><p>${heroes[i].detail}</p></div>
  </div>`,
    )
    .join('')
  return `<p class="won">+${num(gained)} XP</p>${xpTrack(profile, award)}${badgesLine}${heroesLine}`
}
function home() {
  return '<button class="circle" aria-label="Home" data-act="home">' + icon('home') + '</button>'
}
export function timeout(run, profile, award, world) {
  if (run.challenge) return stageResult(run, profile, award, world)
  const tip = run.boss ? run.stage.chaseTip : run.stage.tip + '.'
  return `${heading("Time's up!")}
    <p class="where">${levelLabel(run)} · ${run.stage.name} · Size ${run.level + 1} of 6 · ${run.count} ${run.count === 1 ? 'bite' : 'bites'}</p>
    ${rewards(run, profile, award, world)}
    <p class="stats"><strong>XP saved!</strong> ${tip}</p>
    <div class="actions">${home()}<button class="action" data-act="retry">Try again</button></div>
    <button class="underline" data-act="levels">Levels</button>`
}
export function results(run, profile, award, world) {
  if (run.challenge) return stageResult(run, profile, award, world)
  const next = award.next !== null || award.nextStage !== null
  const caption = award.nextStage !== null ? 'Next · Level ' + levelNumber(award.nextStage) + ' · ' + challenges[award.nextStage].name : next
    ? award.first
      ? maps[award.next].name + ' unlocked!'
      : 'Next · ' + maps[award.next].name
    : run.stage.bonus
      ? run.stage.clearText
      : 'All ' + campaign.length + ' islands cleared!'
  return `${heading(run.stage.name + ' eaten!')}
    <p class="stats">${run.count} bites · ${run.longest} in a row · ${(Math.floor(run.t * 10) / 10).toFixed(1)}s</p>
    ${rewards(run, profile, award, world)}
    <p class="new-map">${caption}</p>
    <div class="actions">${home()}<button class="action" data-act="${next ? 'next' : 'replay'}">${next ? 'Next level' : 'Play again'}</button></div>
    <button class="underline" data-act="levels">Levels</button>
    ${next ? '<button class="underline" data-act="replay">Replay ' + run.stage.name + '</button>' : ''}`
}

function stageResult(run, profile, award, world) {
  const won = !!run.finish
  const next = won && award.nextStage !== null
  const index = Math.floor(run.challenge.id / 6)
  const count = chapterCount(allStars(profile), index)
  let caption = count + ' of 6 cleared'
  if (!won) caption = run.stage.tip
  else if (crowned(profile)) caption = '30/30 · Crown unlocked!'
  else if (count === 6) caption = 'Chapter complete!'
  else if (count === 4 && award.first) caption = (chapters[index + 1]?.name ?? 'Finale') + ' unlocked!'
  return `${heading(won ? 'You did it!' : "Time's up!")}
    <p class="where">${levelLabel(run)} · ${run.stage.name} · ${won ? run.t.toFixed(1) + 's' : objective(run)}</p>
    ${rewards(run, profile, award, world)}
    <p class="new-map">${caption}</p>
    <div class="actions">${home()}<button class="action" data-act="${next ? 'next' : 'retry'}">${next ? 'Next level' : won ? 'Replay' : 'Try again'}</button></div>
    <div class="stageLinks"><button class="underline" data-act="levels">Levels</button>
    ${next ? '<button class="underline" data-act="retry">Replay</button>' : ''}</div>`
}
