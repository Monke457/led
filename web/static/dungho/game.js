import * as G from './sim.js'
import { cow, bug, vacuum, pile, icon } from './art.js'
import * as sound from './audio.js'

const $ = (id) => document.getElementById(id),
  dialog = document.querySelector('dialog')
const canvas = $('canvas'),
  ctx = canvas.getContext('2d')
const regular = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })
const compactMoney = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const money = (n) => (n >= 10000 ? compactMoney : regular).format(n)
const price = (n, c = 'coin') => `<span class="prices"><i>${icon(c)}</i>${money(n)}</span>`
const btn = (action, txt, style = '', off = false) =>
  `<button data-do="${action}" class="${style}" ${off ? 'disabled' : ''}>${txt}</button>`
let s,
  revision,
  paused = false,
  stopped = false,
  saving = false,
  dirty = false,
  chosen,
  view = 'help'
let lastHerd,
  lastDung,
  lastVac,
  lastWarning = 0,
  attack = 0
let aspect = 1
const measure = () => {
  aspect = canvas.clientWidth / (canvas.clientHeight || 1) / 1.5
}
new ResizeObserver(measure).observe(canvas)
const nozzle = { x: 602, y: 409, on: false, speed: 0 }
let target = null,
  particles = [],
  beam
function sprite(svg) {
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  return img
}
const swarm = G.flies.map((f) => [sprite(bug(f.id)), sprite(bug(f.id, false, 19)), sprite(bug(f.id, true))])
const tools = G.vacs.map((v) => sprite(vacuum(v.id)))
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
$('flyIcon').innerHTML = bug(1)
$('mascot').innerHTML = bug(1)
function stop(message) {
  stopped = true
  release()
  popup('Farm offline', `<p>${message}</p><button onclick="location.reload()">Reload farm</button>`)
}
// Only one snapshot is in flight. Coalesce bursts of shop actions into the
// latest state and use the new revision for the next write.
async function save() {
  if (!s || stopped) return
  dirty = true
  if (saving) return
  saving = true
  try {
    while (dirty) {
      dirty = false
      const res = await fetch('/farm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, state: s }),
        keepalive: true,
      })
      if (res.status === 409)
        return stop('This save changed in another tab. Reload to pick up the latest run.')
      if (!res.ok) throw Error()
      revision = (await res.json()).revision
    }
  } catch {
    stop('Could not save. Reload to return to your last checkpoint.')
  } finally {
    saving = false
  }
}
async function load() {
  try {
    const res = await fetch('/farm')
    if (!res.ok) throw Error()
    const data = await res.json()
    revision = data.revision
    s = data.state || G.fresh()
    refresh()
    if (s.phase === 'live') {
      pause()
    } else if (s.phase === 'shop') shop()
    else if (s.phase === 'dead') dead()
    if (paused)
      tools[s.vac]
        .decode()
        .then(() => draw(0, 0))
        .catch(() => {})
    $('go').disabled = false
    requestAnimationFrame(frame)
  } catch (err) {
    console.error(err)
    stop('Could not open your farm. Check the Breadlab server.')
  }
}
function update(id, text) {
  if ($(id).textContent !== String(text)) $(id).textContent = text
}
function refresh() {
  const a = G.stats(s),
    live = s.phase === 'live',
    count = s.bugs.filter((b) => !b.dead).length
  document.body.classList.toggle('live', live && !paused)
  $('start').hidden = s.phase !== 'ready'
  $('pause').disabled = !live
  $('scoop').disabled = !live || s.piles === 0
  $('zapper').hidden = !a.zap
  update('dayNo', 'Day ' + s.day)
  update('clock', '0:' + String(Math.ceil(s.time)).padStart(2, '0'))
  update('coins', money(s.coins))
  update('buzz', money(s.meta.buzz))
  update('bank', money(Math.floor(s.bank)))
  update('dung', s.piles)
  update('rate', '+' + money(a.rate) + '/s')
  update('herdSize', s.herd.length + '/6')
  update('count', count + ' / ' + a.cap)
  const pct = count / a.cap
  $('meter').style.width = Math.min(100, pct * 100) + '%'
  $('meter').style.background = pct >= 0.8 ? '#ff493a' : pct >= 0.6 ? '#ffbf29' : '#96df49'
  $('room').classList.toggle('danger', live && pct >= 0.8)
  update(
    'alarm',
    !live
      ? ''
      : s.panic
        ? 'Swarm! ' + Math.ceil(a.grace - s.panic) + 's'
        : pct >= 0.8
          ? 'Swarm incoming!'
          : '',
  )
  if (s.panic && Math.ceil(a.grace - s.panic) !== lastWarning) {
    lastWarning = Math.ceil(a.grace - s.panic)
    sound.play('warning')
  }
  if (!s.panic) lastWarning = 0
  if (live)
    update(
      'hint',
      !s.time
        ? 'Sunset! Vacuum every last fly, including the ones on the rug.'
        : `Hold & glide slowly to catch flies.   •   ${a.spawn.toFixed(1)} flies/s   •   Scoop to slow the swarm.`,
    )
  if (s.herd.join() !== lastHerd) {
    lastHerd = s.herd.join()
    const n = s.herd.length,
      cols = n === 1 ? 1 : n < 5 ? 2 : 3,
      rows = Math.ceil(n / cols)
    const compact = matchMedia('(max-width:760px) and (orientation:portrait), (max-width:650px)').matches
    const width = compact ? [0, 42, 34, 26, 25, 23, 23][n] : [0, 64, 45, 42, 40, 32, 32][n]
    $('cows').innerHTML = s.herd
      .map((id, j) => {
        const x = n === 1 ? 47 : (100 * ((j % cols) + 0.5)) / cols
        const y = rows === 1 ? 51 : 41 + Math.floor(j / cols) * 18
        return `<div class="animal" style="width:${width}%;left:${x}%;top:${y}%;${j % 2 ? 'transform:translate(-50%,-50%) scaleX(-1)' : ''}">${cow(id)}</div>`
      })
      .join('')
  }
  if (lastDung !== s.piles) {
    lastDung = s.piles
    $('poop').innerHTML = Array.from(
      { length: Math.min(8, s.piles) },
      (_, i) =>
        `<div class="pat" style="left:${[80, 20, 50, 34, 66, 9, 91, 48][i]}%;top:${[75, 75, 76, 72, 71, 84, 84, 69][i]}%;width:${s.piles > 8 ? 18 : 15}%">${pile}</div>`,
    ).join('')
  }
  if (lastVac !== s.vac) {
    lastVac = s.vac
    update('tier', 'Vacuum • ' + String(s.vac + 1).padStart(2, '0'))
    update('vacName', G.vacs[s.vac].name)
    $('vacArt').innerHTML = vacuum(s.vac)
  }
}
function release() {
  target = null
  nozzle.on = false
  nozzle.speed = 0
  sound.hum(false)
}
function aim(ev) {
  const r = canvas.getBoundingClientRect()
  target = {
    x: G.clamp(((ev.clientX - r.left) * 900) / r.width, 0, 900),
    y: G.clamp(((ev.clientY - r.top) * 600) / r.height, 0, 600),
    id: ev.pointerId,
  }
}
canvas.onpointerdown = (ev) => {
  if (stopped || !s || s.phase !== 'live' || paused || target || ev.button !== 0) return
  canvas.setPointerCapture(ev.pointerId)
  aim(ev)
  nozzle.x = target.x
  nozzle.y = target.y
  nozzle.on = true
  sound.hum(true)
}
canvas.onpointermove = (ev) => {
  if (target?.id === ev.pointerId) aim(ev)
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    (ev) => {
      if (target?.id === ev.pointerId) release()
    }
canvas.oncontextmenu = (e) => e.preventDefault()
function steer(dt) {
  if (!target) return
  const dx = target.x - nozzle.x,
    dy = target.y - nozzle.y
  const k = Math.min(1, dt * 26, (dt * 1500) / (Math.hypot(dx, dy) || 1))
  nozzle.x += dx * k
  nozzle.y += dy * k
  nozzle.speed = (k * Math.hypot(dx, dy)) / dt
}
function effect(kind, b, pay) {
  sound.play(kind)
  if (kind === 'catch' || kind === 'flee')
    particles.push({
      x: b.x,
      y: b.y,
      ttl: 0.6,
      text: pay ? (b.id >= 3 ? G.flies[b.id].name + ' +' + pay : '+' + pay) : '!',
      colour: pay ? '#ffdf59' : '#ff705b',
    })
  if (kind === 'zap') beam = { x: b.x, y: b.y, ttl: 0.13 }
  if (kind === 'death' || kind === 'cash') {
    release()
    save()
    if (kind === 'death') {
      // Rush the camera for a moment before handing over to the upgrade screen.
      attack = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 0.78
      if (!attack) dead()
    } else shop()
  }
}
function draw(t, dt) {
  ctx.clearRect(0, 0, 900, 600)
  const a = G.stats(s),
    { x, y, on } = nozzle
  if (on) {
    ctx.beginPath()
    ctx.arc(x, y, a.reach, 0, Math.PI * 2)
    ctx.fillStyle = '#d5ffff42'
    ctx.fill()
    ctx.strokeStyle = '#fffce0'
    ctx.lineWidth = 3
    ctx.setLineDash([8, 8])
    ctx.lineDashOffset = -t * 55
    ctx.stroke()
    ctx.setLineDash([])
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      ctx.arc(x, y, a.reach * ((i / 7 - ((t * 1.8) % 1) + 1) % 1), i * 2 + t * 6, i * 2 + t * 6 + 1.35)
      ctx.stroke()
    }
  }
  for (let i = 0; i < s.bugs.length; i++) {
    const b = s.bugs[i],
      f = G.flies[b.id]
    const size = (b.dead ? 36 : 46 + f.hp * 12) * (b.hp < f.hp && !b.dead ? Math.max(0.5, b.hp / f.hp) : 1)
    ctx.save()
    const rush = attack && !b.dead ? (1 - attack / 0.78) ** 2 : 0
    ctx.translate(
      b.x + (450 - b.x) * rush * 0.6,
      b.y + (300 - b.y) * rush * 0.6 + (b.dead ? 0 : Math.sin(t * 5 + i * 31) * 4),
    )
    const zoom = (1 + 7 * rush) * Math.max(1, aspect ** -0.4)
    ctx.scale(zoom / Math.sqrt(aspect), zoom * Math.sqrt(aspect))
    if (b.dead) ctx.rotate(Math.PI)
    else if (Math.cos(b.a) > 0) ctx.scale(-1, 1)
    if (b.id === 6 && !b.dead) ctx.globalAlpha = 0.6 + 0.35 * Math.cos(4 * t)
    ctx.rotate(b.fear ? 0.3 : Math.sin(t * 3 + i) * 0.1)
    ctx.shadowColor = '#291b2677'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 4
    ctx.drawImage(swarm[b.id][b.dead ? 2 : Math.floor(t * 19 + i) % 2], -size / 2, -size / 2, size, size)
    ctx.restore()
  }
  if (beam?.ttl > 0) {
    beam.ttl -= dt
    ctx.beginPath()
    ctx.moveTo(837, 55)
    ctx.lineTo(beam.x + 20, beam.y * 0.5)
    ctx.lineTo(beam.x + 60, beam.y * 0.5)
    ctx.lineTo(beam.x, beam.y)
    ctx.lineWidth = 9
    ctx.strokeStyle = '#42e5ff'
    ctx.stroke()
    ctx.lineWidth = 4
    ctx.strokeStyle = 'white'
    ctx.stroke()
  }
  if (s.phase === 'live' || s.phase === 'ready') {
    ctx.save()
    ctx.translate(x, y + (on ? 0 : 4 * Math.sin(t * 2)))
    if (x > 740) ctx.scale(-1, 1)
    ctx.scale(1 / Math.sqrt(aspect), Math.sqrt(aspect))
    ctx.rotate(y > 462 ? -0.43 : 0.42)
    ctx.shadowColor = '#2e152c88'
    ctx.shadowBlur = 4
    ctx.shadowOffsetY = 6
    const w = on ? 149 : 195
    ctx.drawImage(tools[s.vac], -w * 0.06, -w * 0.345, w, w * 0.577)
    ctx.restore()
  }
  ctx.textAlign = 'center'
  ctx.font = '36px Lilita'
  ctx.lineWidth = 7
  ctx.strokeStyle = '#271926'
  particles = particles.filter((p) => (p.ttl -= dt) > 0)
  for (const p of particles) {
    p.y -= dt * 96
    ctx.fillStyle = p.colour
    const half = ctx.measureText(p.text).width / 2
    const x = G.clamp(p.x, half + 5, 895 - half),
      y = Math.max(40, p.y)
    ctx.strokeText(p.text, x, y)
    ctx.fillText(p.text, x, y)
  }
}
let last = 0,
  ui = 0
function frame(ms) {
  const dt = Math.min(0.12, (ms - last) / 1000)
  last = ms
  if (attack > 0 && !stopped) {
    attack = Math.max(0, attack - dt)
    draw(ms / 1000, dt)
    if (!attack) dead()
  } else if (!paused && !stopped) {
    if (s.phase === 'live') {
      for (let left = dt; left > 0 && s.phase === 'live'; left -= 1 / 60) {
        const tick = Math.min(1 / 60, left)
        steer(tick)
        G.step(s, tick, nozzle, effect)
      }
      if (ms > ui || s.phase !== 'live') {
        refresh()
        ui = ms + 65
      }
    }
    draw(ms / 1000, dt)
  }
  requestAnimationFrame(frame)
}
function popup(title, content, close = false) {
  $('sheet').innerHTML =
    `<div class="row"><h3 id="heading">${title}</h3>${close ? `<button class="close" aria-label="Close" data-do="close">${icon('close')}</button>` : ''}</div>${content}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function line(art, title, desc, action = '') {
  return `<div class="line"><i>${art}</i><div class="info">${title}<div class="desc">${desc}</div></div>${action}</div>`
}
function trait(b) {
  return `<small>${G.tiers[b.tier]}</small>${b.name}<div class="desc">${b.rate} base/s · ${(b.dung * (b.perk === 'light' ? 0.5 : 1)).toFixed(1)} piles/8s<br>${G.perks[b.perk]}</div>`
}
function guide() {
  paused = true
  release()
  const m = s.meta
  const tabs = ['help', 'herd', 'flies']
    .map((tab, i) => btn(tab, ['How to play', 'Cows', 'Flies'][i], view === tab ? 'yellow' : ''))
    .join('')
  const content =
    view === 'help'
      ? `<p>Keep your living room fly-free for ${G.duration} seconds, then vacuum up the stragglers to bank your milk money.</p>
 ${line(vacuum(s.vac), 'Hold to vacuum', 'Press near a fly, then glide slowly. Fast sweeps spook flies. Keep big ones at the nozzle until they pop.')}
 ${line(pile, 'The poop dilemma', 'More manure hatches more flies. Scoop to reduce the pressure or leave it for extra Buzzbucks. Manure carries over.')}
 ${line(bug(1), 'Watch the meter', `At ${G.stats(s).cap} live flies you have ${G.stats(s).grace}s to get below the limit. Dead flies on the rug are safe.`)}
 ${line(icon('coin'), 'Milk money', 'Each cow pays every second. Milk prices climb daily. Buy vacuums or draw three cows and pick one. At six, swap one out.')}
 ${line(icon('buzz'), 'Buzzbucks', 'Catch flies for purple tokens. After a wipeout, spend them on permanent gear. Keep your breed unlocks and unspent tokens.')}
 ${line(bug(9), 'Royal visit', 'Keep three different rarities in one herd to summon a Gilded Flyking at dawn.')}
 <p>Best day ${m.best} · ${m.runs} wipeouts · Autosaves in this browser’s farm on the server.</p>`
      : view === 'herd'
        ? `<h4>Your herd</h4>${s.herd.map((id) => line(cow(id), G.breeds[id].name, G.perks[G.breeds[id].perk])).join('')}
 <h4>Breed book · ${m.seen.length}/30 raised</h4><p>Reach the listed day once to add a breed to all future cattle draws.</p><div class="cards">${G.breeds.map((b) => `<div class="card" style="background:${b.day <= m.best ? G.colours[b.tier] : '#e2d0b3'}">${b.day <= m.best ? cow(b.id) + trait(b) : `Day ${b.day}<small>${G.tiers[b.tier]}</small>${b.name}`}</div>`).join('')}</div>`
        : `<p>${m.caught.length} of 10 species caught. Larger flies resist suction but pay more.</p>` +
          G.flies
            .map((f) => line(bug(f.id), f.name, `Day ${f.day} · ${f.note}`, price(f.pay, 'buzz')))
            .join('')
  popup('Field guide', `<div class="tabs">${tabs}</div>${content}`, true)
}
function shop() {
  if (s.offer) return offer()
  const a = G.stats(s),
    v = G.vacs[s.vac + 1]
  const extra = G.breeds.filter((b) => b.day === s.day + 1 && b.day > s.meta.best)
  popup(
    `Day ${s.day} cleared!`,
    `<p>${s.catch} flies · +${money(s.earned)} Buzzbucks · +${money(Math.floor(s.bank))} coins banked</p>
 <div class="row"><h4>Farm shop</h4>${price(s.coins)}</div>
 ${
   v
     ? line(
         vacuum(v.id),
         v.name,
         `${v.feature} · ${v.power.toFixed(1)}× power · ${v.reach} reach`,
         btn('vac', price(v.price), 'yellow', s.coins < v.price),
       )
     : line(vacuum(19), 'Gravity Well', 'Fully upgraded. Mind the furniture.')
 }
 ${line(cow(0), 'Cattle draw', `Pick one of three. ${s.herd.length}/6 stalls full. ${s.herd.length === 6 ? 'Swap an existing cow.' : 'More cows, more poop.'}`, btn('draw', price(a.roll), 'yellow', s.coins < a.roll))}
 <div class="line"><div class="info">${G.vacs[s.vac].name}<div class="desc">+${money(a.rate)}/s today · ${s.piles} piles · ${new Set(s.herd.map((id) => G.breeds[id].tier)).size >= 3 ? 'Flyking summoned!' : '3 herd rarities summon a Flyking.'}</div></div>${btn('herd', 'Herd')}</div>
 ${extra.length ? `<p>New in tomorrow’s draws: ${extra.map((b) => b.name).join(', ')}</p>` : ''}
 ${btn('next', 'Start day ' + (s.day + 1), 'wide green')}`,
  )
}
function offer() {
  const replace = chosen !== undefined
  const choices = replace ? s.herd : s.offer
  popup(
    replace ? 'Free up a stall' : 'Pick a cow',
    `
 <p>${replace ? 'Choose a cow to replace with ' + G.breeds[chosen].name + '.' : 'Keep one. Its trait applies to your whole herd unless it affects its own manure.'}</p>
 <div class="cards">${choices.map((id, i) => `<button style="background:${G.colours[G.breeds[id].tier]}" data-do="${replace ? 'swap' : 'pick'}-${i}">${cow(id)}${trait(G.breeds[id])}</button>`).join('')}</div>
 ${replace ? btn('back', 'Back') : btn('pass', 'Pass on all three')}`,
  )
}
function dead() {
  const m = s.meta
  popup(
    'Swarmed!',
    `<div class="row"><div>Day ${s.day} · Best ${m.best}</div>${price(m.buzz, 'buzz')}</div>
 <p>The flies own the house now. Your herd, coins and vacuum reset. Keep your unlocks and spend Buzzbucks below.</p>
 <h4>Permanent upgrades</h4>
 ${G.skills
   .map(([name, desc, costs], i) => {
     const n = m.skills[i],
       cost = costs[n]
     return line(
       [icon('zap'), bug(1), vacuum(2), cow(0), vacuum(8), icon('shovel'), icon('buzz')][i],
       name + ' · ' + n + '/' + costs.length,
       desc,
       cost ? btn('skill-' + i, price(cost, 'buzz'), 'yellow', m.buzz < cost) : 'Max',
     )
   })
   .join('')}
 ${btn('restart', 'New run', 'wide green')}`,
  )
}
function pause() {
  paused = true
  release()
  popup(
    'Taking five',
    `<p>Day ${s.day} · ${s.catch} caught · ${money(s.earned)} Buzzbucks earned today</p>
 ${btn('close', 'Resume', 'wide green')}${btn('help', 'Field guide', 'wide')}${btn('retire', 'End run', 'wide')}`,
  )
}
function close() {
  if (stopped) return
  if (s.phase === 'shop') return shop()
  if (s.phase === 'dead') return dead()
  paused = false
  dialog.close()
  refresh()
}
dialog.oncancel = (e) => {
  e.preventDefault()
  close()
}
dialog.onclick = (ev) => {
  const button = ev.target.closest('[data-do]')
  if (!button || stopped) return
  const [action, idx] = button.dataset.do.split('-'),
    i = Number(idx)
  sound.play('click')
  if (['help', 'herd', 'flies'].includes(action)) {
    view = action
    return guide()
  }
  if (action === 'close') return close()
  if (action === 'retire')
    return popup(
      'End this run?',
      `<p>Keep your Buzzbucks and breed unlocks. Lose your coins, cows and vacuum.</p>${btn('end', 'End run', 'wide yellow')}${btn('close', 'Resume', 'wide')}`,
    )
  const scroll = dialog.scrollTop
  switch (action) {
    case 'end':
      s.phase = 'dead'
      s.meta.runs++
      break
    case 'skill':
      G.buySkill(s, i)
      sound.play('buy')
      break
    case 'restart':
      s = G.fresh(s.meta)
      s.phase = 'live'
      break
    case 'vac':
      G.buyVac(s)
      sound.play('buy')
      break
    case 'draw':
      G.draw(s)
      sound.play('cow')
      break
    case 'pick': {
      const id = s.offer[i]
      if (s.herd.length === 6) {
        chosen = id
        return offer()
      }
      G.adopt(s, id)
      sound.play('cow')
      break
    }
    case 'swap':
      G.adopt(s, chosen, i)
      chosen = undefined
      sound.play('cow')
      break
    case 'back':
      chosen = undefined
      return offer()
    case 'pass':
      s.offer = null
      break
    case 'next':
      G.nextDay(s)
      break
    default:
      return
  }
  save()
  refresh()
  close()
  if (action === 'skill') dialog.scrollTop = scroll
}
$('go').onclick = () => {
  s.phase = 'live'
  refresh()
  save()
  sound.play('click')
}
$('guide').onclick = () => {
  if (s && !attack && !stopped) {
    view = 'help'
    guide()
  }
}
$('pause').onclick = () => {
  pause()
  save()
}
$('audio').onclick = () => {
  const off = sound.toggle()
  $('audio').innerHTML = icon(off ? 'mute' : 'sound')
  $('audio').setAttribute('aria-label', off ? 'Enable audio' : 'Mute audio')
}
$('scoop').onclick = $('poop').onclick = () => {
  if (!stopped && s?.phase === 'live' && !paused && s.piles) {
    G.scoop(s)
    sound.play('scoop')
    refresh()
  }
}
window.addEventListener('pointerdown', sound.wake, { capture: true })
window.addEventListener('keydown', (e) => {
  sound.wake()
  if (e.key === 'Escape' && !dialog.open && s?.phase === 'live') {
    e.preventDefault()
    pause()
  }
})
window.addEventListener('resize', () => {
  lastHerd = null
  if (s) refresh()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && s?.phase === 'live' && !stopped && !paused) {
    pause()
    save()
  }
  sound.background(document.hidden)
})
window.addEventListener('pagehide', () => {
  if (s?.phase === 'live' && !paused) save()
})
setInterval(() => {
  if (s?.phase === 'live' && !paused) save()
}, 4000)
load()
