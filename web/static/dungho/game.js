import { setupProfile } from './profile.js'
import * as G from './sim.js'
import { cow, bug, vacuum, pile, icon } from './art.js'
import * as sound from './audio.js'

const $ = (id) => document.getElementById(id),
  dialog = $('sheet').closest('dialog')
const canvas = $('canvas'),
  ctx = canvas.getContext('2d')
const regular = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })
const compactMoney = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const money = (n) => (n >= 10000 ? compactMoney : regular).format(n)
const price = (n, c = 'coin') => `<span class="prices"><i>${icon(c)}</i>${money(n)}</span>`
const squidText = (n) => money(n) + ' ' + G.squidLabel(n)
const btn = (action, txt, style = '', off = false) =>
  `<button data-do="${action}" class="${style}" ${off ? 'disabled' : ''}>${txt}</button>`
let s,
  revision,
  paused = false,
  stopped = false,
  saving,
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
  if (canvas.clientWidth && canvas.clientHeight) aspect = canvas.clientWidth / canvas.clientHeight / 1.5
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
  $('profileDialog').close()
  release()
  popup('Farm offline', `<p>${message}</p><button onclick="location.reload()">Reload farm</button>`)
}
// Only one snapshot is in flight. Coalesce bursts of shop actions into the
// latest state and use the new revision for the next write.
function save() {
  if (!s || stopped) return
  dirty = true
  if (!saving) saving = flushSaves()
  return saving
}
async function flushSaves() {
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
        return stop('This save changed in another tab or device. Reload to pick up the latest run.')
      if (!res.ok) throw Error()
      revision = (await res.json()).revision
    }
  } catch {
    stop('Could not save. Reload to return to your last checkpoint.')
  } finally {
    saving = undefined
  }
}
async function load() {
  try {
    const res = await fetch('/farm')
    if (!res.ok) throw Error()
    const data = await res.json()
    revision = data.revision
    s = G.restore(data.state)
    setupProfile(data, async () => {
      await saving
      return stopped ? null : revision
    })
    refresh()
    if (s.phase === 'live') {
      pause()
    } else if (s.phase === 'shop') shop()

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
  const atHome = s.phase === 'ready' || (s.phase === 'dead' && !attack)
  document.body.classList.toggle('at-home', atHome)
  if (atHome) home()

  $('pause').disabled = !live
  $('scoop').disabled = !live || s.piles === 0
  $('zapper').hidden = !a.zap
  update('dayNo', 'Day ' + s.day)
  update('clock', '0:' + String(Math.ceil(s.time)).padStart(2, '0'))
  update('coins', money(s.coins))
  update('squidlies', money(s.meta.squidlies))
  update('unit', G.squidLabel(s.meta.squidlies))
  $('squidlies').parentElement.title = squidText(s.meta.squidlies)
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
  $('day').classList.toggle('rush', live && a.rush)
  if (live) {
    let tip =
      navigator.maxTouchPoints > 0
        ? 'Hold below flies. Drag here to reach the rug.'
        : 'Hold & glide slowly to catch flies.'
    if (s.day > 1)
      tip =
        s.piles > 0 ? 'Scoop manure to slow new arrivals.' : 'Keep moving. Flies dodge the nozzle on entry.'
    if (s.day >= 3 && s.time <= 12)
      tip = a.rush ? 'Sunset rush! 50% more flies.' : 'Sunset rush at 0:08. Scoop now!'
    update(
      'hint',
      !s.time
        ? 'Sunset! Vacuum every last fly, including the ones on the rug.'
        : `${tip} • ${a.spawn.toFixed(1)} flies/s`,
    )
  }
  if (s.herd.join() !== lastHerd) {
    lastHerd = s.herd.join()
    const n = s.herd.length,
      cols = n === 1 ? 1 : n < 5 ? 2 : 3,
      rows = Math.ceil(n / cols)
    const compact = matchMedia(
      '(max-width:760px) and (orientation:portrait), (max-width:650px) and (min-height:561px)',
    ).matches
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
// Work in CSS pixels first, so touch separation stays consistent across
// device densities. The hint strip below the room also accepts touches so
// players can start a drag under a fly on the rug.
const grip = $('boards')
function aim(ev) {
  const r = canvas.getBoundingClientRect()
  // On short landscape screens, allow the nozzle to reach the lowest
  // fly (552 of 600) before the finger reaches the bottom of the hint.
  const offset =
    ev.pointerType === 'touch'
      ? Math.min(62, r.height * 0.27, $('hint').clientHeight + r.height * 0.08 - 4)
      : 0
  target = {
    offset,
    scaleX: 900 / r.width,
    scaleY: 600 / r.height,
    x: G.clamp(((ev.clientX - r.left) * 900) / r.width, 0, 900),
    y: G.clamp(((ev.clientY - r.top - offset) * 600) / r.height, 0, 600),
    id: ev.pointerId,
  }
}
grip.onpointerdown = (ev) => {
  if (stopped || !s || s.phase !== 'live' || paused || target || ev.button !== 0) return
  const belowRoom = ev.target === $('hint') || ev.target === $('room')
  if (ev.target !== canvas && !(ev.pointerType === 'touch' && belowRoom)) return
  grip.setPointerCapture(ev.pointerId)
  aim(ev)
  nozzle.x = target.x
  nozzle.y = target.y
  nozzle.on = true
  sound.hum(true)
}
grip.onpointermove = (ev) => {
  if (target?.id === ev.pointerId) aim(ev)
}
grip.onpointerup =
  grip.onpointercancel =
  grip.onlostpointercapture =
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
      y: b.y - 12,
      ttl: 0.6,
      text: pay ? (b.id >= 3 ? G.flies[b.id].name + ' +' + pay : '+' + pay) : '!',
      colour: pay ? '#ffdf59' : '#ff705b',
    })
  if (kind === 'zap') beam = { x: b.x, y: b.y, ttl: 0.13 }
  if (kind === 'death' || kind === 'cash') {
    release()
    save()
    if (kind === 'death') {
      // Rush the camera for a moment before returning to Farm HQ.
      attack = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 0.78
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
    if (b.entry) {
      ctx.save()
      ctx.rotate(b.a)
      ctx.beginPath()
      for (const offset of [-9, 0, 9]) {
        ctx.moveTo(-size * 0.4, offset)
        ctx.lineTo(-size * 0.4 - (offset ? 22 : 36), offset)
      }
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#38233c88'
      ctx.lineWidth = 7
      ctx.stroke()
      ctx.strokeStyle = '#fff8bd'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()
    }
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
  if (s.phase === 'live') {
    ctx.save()
    ctx.translate(x, y + (on ? 0 : 4 * Math.sin(t * 2)))
    if (target?.offset) {
      ctx.scale(target.scaleX, target.scaleY)
      ctx.rotate(Math.PI / 2)
    } else {
      if (x > 740) ctx.scale(-1, 1)
      ctx.scale(1 / Math.sqrt(aspect), Math.sqrt(aspect))
      ctx.rotate(y > 462 ? -0.43 : 0.42)
    }
    ctx.shadowColor = '#2e152c88'
    ctx.shadowBlur = 4
    ctx.shadowOffsetY = 6
    const w = target?.offset ? target.offset * 1.28 : on ? 149 : 195
    ctx.drawImage(tools[s.vac], target?.offset ? 3 : -w * 0.06, -w * 0.345, w, w * 0.577)
    ctx.restore()
  }
  if (target?.offset) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(target.scaleX, target.scaleY)
    ctx.beginPath()
    ctx.arc(0, 0, 5, 0, Math.PI * 2)
    ctx.lineWidth = 2.2
    ctx.fillStyle = '#fff8bc'
    ctx.strokeStyle = '#281829'
    ctx.fill()
    ctx.stroke()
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
    if (!attack) refresh()
  } else if (!paused && !stopped && s.phase === 'live') {
    for (let left = dt; left > 0 && s.phase === 'live'; left -= 1 / 60) {
      const tick = Math.min(1 / 60, left)
      steer(tick)
      G.step(s, tick, nozzle, effect)
    }
    if (ms > ui || s.phase !== 'live') {
      refresh()
      ui = ms + 65
    }
    if (s.phase !== 'dead' || attack) draw(ms / 1000, dt)
  }
  requestAnimationFrame(frame)
}
function popup(title, content, close = false, style = '') {
  dialog.className = style
  $('sheet').innerHTML =
    `<div class="row"><h3 id="heading">${title}</h3>${close ? `<button class="close" aria-label="Close" data-do="close">${icon('close')}</button>` : ''}</div>${content}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function line(art, title, desc, action = '') {
  return `<div class="line"><i>${art}</i><div class="info">${title}<div class="desc">${desc}</div></div>${action}</div>`
}
function trait(b, incoming = false) {
  const stats = `${b.rate} base/s · ${(b.dung * (b.perk === 'light' ? 0.5 : 1)).toFixed(1)} piles/8s`
  return `<small>${incoming ? 'Incoming · ' : ''}${G.tiers[b.tier]}</small>${b.name}<div class="desc">${stats}<br>${G.perks[b.perk]}</div>`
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
 ${line(vacuum(s.vac), 'Hold to vacuum', 'On touchscreens, hold below a fly. The nozzle sits above your thumb. Drag just below the room for low flies. With a mouse, aim directly. Fast sweeps spook flies.')}
 ${line(bug(2), 'Incoming!', 'Flies dart in from the window, sides and rug. Follow the streaks and catch them when they slow down. Each day they arrive faster and resist suction more. From day 3, the last 8 seconds bring 50% more flies.')}
 ${line(pile, 'The poop dilemma', 'More manure hatches more flies. Scoop to reduce the pressure or leave it for extra Squidlies. Manure carries over.')}
 ${line(bug(1), 'Watch the meter', `The room flashes red at 80% of the swarm bar. At ${G.stats(s).cap} live flies you have ${G.stats(s).grace}s to get below the limit. Dead flies on the rug are safe.`)}
 ${line(icon('coin'), 'Milk money', 'Each cow pays every second. Milk prices climb daily. Buy vacuums or draw three cows and pick one. At six, swap one out.')}
 ${line(icon('squid'), 'Squidlies', 'Catch flies to earn Squidlies. Spend them on permanent gear in the workshop at Farm HQ.')}
 ${line(bug(9), 'Royal visit', 'Keep three different rarities in one herd to summon a Gilded Flyking at dawn.')}
 <p>Best day ${Number(m.best)} · ${Number(m.runs)} runs · Autosaves in this browser’s farm on the server.</p>`
      : view === 'herd'
        ? `${s.phase === 'shop' || s.phase === 'live' ? '<h4>Your herd</h4>' + s.herd.map((id) => line(cow(id), G.breeds[id].name, G.perks[G.breeds[id].perk])).join('') : ''}
 <h4>${unlocked(m)}/30 unlocked · ${Number(m.seen.length)} raised</h4><p>Reach the listed day once to add a breed to all future cattle draws.</p><div class="cards">${G.breeds.map((b) => `<div class="card" style="background:${b.day <= m.best ? G.colours[b.tier] : '#e2d0b3'}">${b.day <= m.best ? cow(b.id) + trait(b) + (m.seen.includes(b.id) ? '<small>✓ Raised</small>' : '<small>In draws</small>') : `Day ${b.day}<small>${G.tiers[b.tier]}</small>${b.name}`}</div>`).join('')}</div>`
        : `<p>${Number(m.caught.length)} of 10 species caught. Larger flies resist suction but pay more.</p>` +
          G.flies
            .map((f) =>
              line(
                bug(f.id),
                f.name,
                `${m.caught.includes(f.id) ? 'Caught' : 'Day ' + f.day} · ${f.note}`,
                price(f.pay, 'squid'),
              ),
            )
            .join('')
  popup('Field guide', `<div class="tabs">${tabs}</div>${content}`, true)
}
function unlocked(m) {
  return G.breeds.filter((b) => b.day <= m.best).length
}
function home() {
  const m = s.meta,
    recent = m.history[0]
  const skills = m.skills.filter((n) => n > 0).length
  const available = G.skills.some((skill, i) => skill[2][m.skills[i]] <= m.squidlies)
  $('records').innerHTML = [
    ['Runs', m.runs],
    ['Best day', m.best],
    ['Flies logged', m.totals.catches],
  ]
    .map(([label, value]) => `<div><b>${money(value)}</b><small>${label}</small></div>`)
    .join('')
  $('result').innerHTML = recent
    ? `<b>${recent.outcome === 'swarmed' ? 'Swarmed!' : 'Run ended'} · Day ${Number(recent.day)}</b><span>${Number(recent.catches)} caught · +${squidText(recent.earned)}${recent.partial ? ' (partial)' : ''}</span>`
    : `<b>${m.runs ? 'Welcome back!' : 'Your first shift'}</b><span>Catch flies, earn coins and grow your herd.</span>`
  const shelf = (key, art, name, sub) =>
    btn(key, `<i>${art}</i><div>${name}<small>${sub}</small></div>`, 'tile ' + key)
  $('shelves').innerHTML = [
    shelf(
      'workshop',
      icon('squid'),
      'Workshop',
      available ? 'Upgrade ready' : skills + '/' + G.skills.length + ' owned',
    ),
    shelf('herd', cow(0), 'Cow book', unlocked(m) + '/' + G.breeds.length + ' unlocked'),
    shelf('gear', vacuum(m.bestVac), 'Vacuums', Number(m.bestVac) + 1 + '/' + G.vacs.length + ' used'),
    shelf('flies', bug(2), 'Fly files', Number(m.caught.length) + '/' + G.flies.length + ' caught'),
  ].join('')
  $('go').querySelector('span').textContent = m.runs ? 'New run' : 'Start run'
}
function historyLog() {
  const { history, totals: t, earlierRuns } = s.meta
  popup(
    'Run log',
    `<div class="summary">${price(t.banked)} milk coins · ${squidText(t.earned)} earned</div>
    <p>${money(t.catches)} flies caught · ${money(t.scooped)} piles scooped</p>
    ${earlierRuns || history.some((r) => r.partial) ? '<p>Totals start with Farm HQ. Earlier saves kept your run count and best day. Runs already underway include the saved day and later days.</p>' : ''}
    <h4>Last 10 runs</h4>
    ${history.length ? history.map((r) => line(vacuum(r.vac), `#${Number(r.number)} · Day ${Number(r.day)} · ${r.outcome === 'swarmed' ? 'Swarmed' : 'Retired'}`, `${r.partial ? 'Partial · ' : ''}${Number(r.catches)} flies · +${squidText(r.earned)} · ${money(r.banked)} coins<br>${G.vacs[r.vac].name} · ${r.herd.map((i) => G.breeds[i].name).join(', ')}`)).join('') : '<p>Finish your first run to record it here.</p>'}`,
    true,
  )
}
function gear() {
  const n = Number(s.meta.bestVac)
  popup(
    'Vacuum shed',
    `<p>You’ve used ${n + 1} of 20 vacuums. Each run starts with the Crumb Snatcher.</p>` +
      G.vacs
        .map((v) =>
          line(
            vacuum(v.id),
            v.name,
            `${v.id <= n ? 'Used' : 'Not yet used'} · ${v.power.toFixed(1)}× power · ${v.reach} reach<br>${v.feature}`,
            v.id ? price(v.price) : 'Starter',
          ),
        )
        .join(''),
    true,
  )
}
function workshop(selected) {
  const m = s.meta
  const cost = (i) => G.skills[i][2][m.skills[i]]
  const art = [icon('zap'), bug(1), vacuum(2), cow(0), vacuum(8), icon('shovel'), icon('squid')]
  if (selected === undefined)
    selected = Math.max(
      0,
      G.skills.findIndex((_, i) => cost(i) <= m.squidlies),
    )
  const [name, desc] = G.skills[selected],
    amount = cost(selected)
  popup(
    'Workshop',
    `<div class="summary">${price(m.squidlies, 'squid')} ${G.squidLabel(m.squidlies)} · Permanent gear</div>
    <div class="tools">${G.skills.map(([label, , ranks], i) => btn('select-' + i, `<i>${art[i]}</i><span>${label}</span><small>${Number(m.skills[i])}/${ranks.length}</small>`, i === selected ? 'yellow' : '')).join('')}</div>
    <div class="detail"><b>${name}</b><p>${desc}</p>
    ${amount ? btn('skill-' + selected, `Upgrade · ${price(amount, 'squid')}`, 'green wide', amount > m.squidlies) : '<b>Fully upgraded!</b>'}</div>`,
    true,
    'workshopSheet',
  )
}
function shop() {
  if (s.offer) return offer()
  const a = G.stats(s),
    v = G.vacs[s.vac + 1]
  const extra = G.breeds.filter((b) => b.day === s.day + 1 && b.day > s.meta.best)
  const royal = new Set(s.herd.map((id) => G.breeds[id].tier)).size >= 3
  popup(
    `Day ${Number(s.day)} cleared!`,
    `
    <div class="summary"><span>${Number(s.catch)} caught</span><span>+${squidText(s.earned)}</span><span>+${money(Math.floor(s.bank + 1e-6))} coins</span></div>
    <div class="shopBar"><b>Farm shop</b>${btn('profile', 'Profile', 'shopProfile')}${price(s.coins)}</div>
    <div class="goods">
    ${
      v
        ? line(
            vacuum(v.id),
            v.name,
            `${v.power.toFixed(1)}× power · ${v.reach} reach<br>${v.feature}`,
            btn('vac', price(v.price), 'yellow', s.coins < v.price),
          )
        : line(vacuum(19), 'Gravity Well', 'Fully upgraded. Mind the furniture.')
    }
    ${line(cow(0), 'Cattle draw', `Pick 1 of 3 · ${Number(s.herd.length)}/6 stalls<br>${s.herd.length === 6 ? 'Swap a cow' : 'Grow your herd'}`, btn('draw', price(a.roll), 'yellow', s.coins < a.roll))}
    </div>
    <div class="row herdLine"><div>+${money(a.rate)}/s · ${Number(s.piles)} ${s.piles === 1 ? 'pile' : 'piles'}<div class="desc">${royal ? 'Flyking summoned!' : '3 rarities summon a Flyking'}</div></div>${btn('herd', 'Herd')}</div>
    ${extra.length ? `<div class="coming">Coming up · ${extra.map((b) => b.name).join(', ')}</div>` : ''}
    ${btn('next', 'Start day ' + (Number(s.day) + 1), 'wide green')}`,
    false,
    'market',
  )
}
function offer() {
  const replace = chosen !== undefined
  const choices = replace ? s.herd : s.offer
  const incoming = G.breeds[chosen]
  popup(
    replace ? 'Replace a cow' : 'Pick a cow',
    `
    ${replace ? btn('back', 'Back') + `<div class="incoming" style="background:${G.colours[incoming.tier]}">${cow(chosen)}<div>${trait(incoming, true)}</div></div>` : '<div class="prompt">Choose one to join your herd.</div>'}
    <div class="cards">${choices.map((id, i) => `<button style="background:${G.colours[G.breeds[id].tier]}" data-do="${replace ? 'swap' : 'pick'}-${i}">${cow(id)}${trait(G.breeds[id])}</button>`).join('')}</div>
    ${replace ? '' : btn('pass', 'Pass on all three')}`,
    false,
    replace ? 'market offers swap' : 'market offers',
  )
}
function pause() {
  paused = true
  release()
  popup(
    'Taking five',
    `<p>Day ${Number(s.day)} · ${Number(s.catch)} caught · ${squidText(s.earned)} earned today</p>
 ${btn('close', 'Resume', 'wide green')}${btn('help', 'Field guide', 'wide')}${btn('profile', 'Farm profile', 'wide')}${btn('retire', 'End run', 'wide')}`,
  )
}
function close() {
  if (stopped) return
  if (s.phase === 'shop') return shop()

  paused = false
  dialog.close()
  refresh()
}
dialog.oncancel = (e) => {
  e.preventDefault()
  close()
}
$('hq').onclick = dialog.onclick = (ev) => {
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
  if (action === 'profile') return $('profileButton').click()
  if (action === 'history') return historyLog()
  if (action === 'gear') return gear()
  if (action === 'workshop') return workshop()
  if (action === 'select') return workshop(i)
  if (action === 'retire')
    return popup(
      'End this run?',
      `<p>Keep your Squidlies and breed unlocks. Lose your coins, cows and vacuum.</p>${btn('end', 'End run', 'wide yellow')}${btn('close', 'Resume', 'wide')}`,
    )
  switch (action) {
    case 'end':
      G.finish(s, 'retired')
      break
    case 'skill':
      G.buySkill(s, i)
      sound.play('buy')
      save()
      refresh()
      return workshop(i)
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
}
$('go').onclick = () => {
  if (!s || stopped || !['ready', 'dead'].includes(s.phase)) return
  s = G.fresh(s.meta)
  paused = false
  particles = []
  beam = null
  Object.assign(nozzle, { x: 602, y: 409 })
  s.phase = 'live'
  refresh()
  measure()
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
    save()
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
