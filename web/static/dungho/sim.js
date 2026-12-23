// The simulation runs in a 900 x 600 room. No browser state is required here.
export const tiers = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic']
export const colours = ['#f5e7cf', '#9ed977', '#80d3fb', '#d3a3fc', '#ffca43', '#ff8390']
export const perks = {
  milk: 'Herd income +12%',
  calm: 'Fly speed −8%',
  light: 'Half manure',
  bait: 'Squidlies +15%',
  reach: 'Reach +7%',
  air: 'Swarm limit +2',
  power: 'Suction +15%',
  royal: 'Double royal odds',
  clean: 'Scoops pay 1s of milk',
  clock: 'Overrun grace +1s',
}
// Name, coat, markings, base coins/second, manure multiplier, trait
export const breeds = [
  ['Friesian', '#fff6df', '#332833', 2, 1, 'milk'],
  ['Aberdeen Angus', '#48414b', '#26212a', 3, 1.3, 'air'],
  ['Jersey', '#e7ae68', '#946140', 2, 0.8, 'calm'],
  ['Hereford', '#a54930', '#fff2d0', 3, 1.1, 'clock'],
  ['Brown Swiss', '#b18766', '#79513c', 2, 1, 'light'],
  ['Highland', '#e78130', '#954728', 4, 1.2, 'reach'],
  ['Belted Galloway', '#433240', '#fff9e5', 3, 1, 'clean'],
  ['Strawberry Milk', '#ffc3cb', '#ec475b', 4, 1.2, 'bait'],
  ['Café au Lait', '#fcda9a', '#693524', 4, 1.4, 'power'],
  ['Blue Roan', '#98b0cd', '#46415c', 3, 0.9, 'air'],
  ['Mint Choc Chip', '#8de9be', '#492932', 5, 1, 'light'],
  ['Disco Heifer', '#b384eb', '#4dfae1', 6, 1.4, 'bait'],
  ['Cowboy Curtis', '#b55a31', '#ffbb46', 5, 1, 'power'],
  ['Buttercup', '#fff28b', '#f19720', 6, 1.3, 'milk'],
  ['Fog Machine', '#c6e4ea', '#7a75a0', 5, 0.9, 'calm'],
  ['AI Slopclop', '#84ffe5', '#be59db', 8, 2, 'clean'],
  ['Moo York Strip', '#394768', '#fc7b84', 6, 1.1, 'reach'],
  ['Vampire Dairy', '#50334e', '#c31c42', 7, 1.2, 'clock'],
  ['Royal Guernsey', '#ffdfaf', '#983553', 6, 1, 'royal'],
  ['Turbo Angus', '#f24b35', '#402c39', 8, 1.6, 'power'],
  ['Golden Cow', '#ffcc27', '#ff8c16', 10, 1.4, 'milk'],
  ['Bitcoin Bessie', '#fa9729', '#fff5ae', 12, 2, 'bait'],
  ['Sir Loin', '#cbd4ed', '#6a6996', 8, 1, 'air'],
  ['UFO Dairy', '#a3f352', '#288481', 8, 0.9, 'clean'],
  ['Soft Serve', '#fff5d6', '#ff9bc9', 9, 1, 'light'],
  ['Cosmic Cow', '#483086', '#da67f2', 13, 1.5, 'reach'],
  ['Event Heifer', '#281c46', '#7d70ff', 14, 1.8, 'power'],
  ['Milky Way', '#6675ee', '#fff0cc', 12, 1, 'royal'],
  ['Holy Cow', '#fff9fc', '#f7d346', 12, 0.8, 'calm'],
  ['The Big Cheese', '#ffe946', '#f07316', 16, 2, 'milk'],
].map(([name, coat, spots, rate, dung, perk], id) => {
  const tier = Math.floor(id / 5)
  return {
    id,
    name,
    coat,
    spots,
    rate,
    dung,
    perk,
    tier,
    day: tier === 0 ? 1 : [0, 2, 4, 7, 11, 16][tier] + Math.max(0, (id % 5) - 2),
  }
})
export const flies = [
  // name, colour, speed, resistance, payout, first day, field notes
  ['Fruit Fly', '#ffb724', 88, 0.72, 1, 1, 'Tiny. Has already found your banana.'],
  ['Housefly', '#62566f', 65, 1, 1, 1, 'Knows where you live.'],
  ['Bluebottle', '#2499ed', 102, 1.15, 2, 1, 'Fast with a very short temper.'],
  ['Horsefly', '#a76436', 54, 1.9, 3, 2, 'Heavy. Hold steady for a little longer.'],
  ['Drip Fly', '#00cfb8', 120, 1.25, 2, 3, 'Zigzags in designer shades.'],
  ['Gym Brofly', '#e85938', 65, 2.5, 4, 5, 'Never skips wing day.'],
  ['Ghost Gnat', '#dcf4f8', 98, 1.3, 3, 7, 'Fades in and out. Still very suckable.'],
  ['Mechafly', '#97a4c3', 72, 3.1, 5, 9, 'Armoured and immune to scares.'],
  ['Warp Wasp', '#be62ff', 163, 1.7, 4, 12, 'Blinks away when spooked.'],
  ['Gilded Flyking', '#ffcd31', 44, 4.8, 12, 4, 'Rare royalty. Three herd rarities summon one every dawn.'],
].map(([name, colour, speed, hp, pay, day, note], id) => ({ id, name, colour, speed, hp, pay, day, note }))
export const vacs = [
  'Crumb Snatcher',
  'Dust Bunny',
  'Handy Andy',
  'Bug Chugger',
  'Super Sucker',
  'Lint Licker',
  'The Snout',
  'Carpet Shark',
  'Moo Hoover',
  'Cyclone 9000',
  'Jet Sweep',
  'Shop Wrecker',
  'The Evictor',
  'Vortex Deluxe',
  'Atmosphere Thief',
  'Planet Eater',
  'Star Stripper',
  'The Singularity',
  'Omega Black Hole',
  'Gravity Well',
].map((name, id) => ({
  name,
  id,
  price: [
    0, 60, 170, 480, 1500, 5000, 18000, 65000, 250000, 1e6, 4e6, 16e6, 64e6, 256e6, 1e9, 4e9, 16e9, 64e9,
    250e9, 1e12,
  ][id],
  reach: 78 + id * 6 + Math.floor(id / 4) * 9,
  power: 1 + id * 0.18 + id * id * 0.014,
  colour: [
    '#f34e2e',
    '#40c3bf',
    '#e3ad38',
    '#9ac050',
    '#50a5fb',
    '#ec5583',
    '#9262ce',
    '#ff7138',
    '#f4f4db',
    '#31d5e1',
    '#e64c43',
    '#fca72b',
    '#80c869',
    '#bf80f0',
    '#30e2c2',
    '#ff7c72',
    '#8788fe',
    '#743ccc',
    '#423855',
    '#252243',
  ][id],
  feature: [
    'Pocket motor',
    'Wider nozzle',
    'Faster impeller',
    'Extra airflow',
    'Twin intake',
    'Skittish flies flee less',
    'Wider nozzle',
    'Faster impeller',
    'Triple intake',
    'Extra airflow',
    'Quieter motor',
    'Faster impeller',
    'Four-way intake',
    'Extra airflow',
    'Wider nozzle',
    'Silent motor',
    'Five-way intake',
    'Extra airflow',
    'Wider nozzle',
    'Unlimited intake',
  ][id],
}))
export const skills = [
  [
    'Bug zapper',
    'Drops a stunned fly on the rug every 3 / 1.5 / 1 seconds. Vacuum up the loot.',
    [1200, 1800, 9600],
  ],
  ['Room to breathe', 'Swarm limit +3 per rank.', [280, 480, 2400, 9600]],
  ['Silencer', 'Flies spook 20% less easily per rank.', [520, 850, 5100]],
  ['Cow magnet', 'Start with 40 more coins per rank.', [600, 700, 3300, 12000]],
  ['Bellows', 'Permanent suction +20% per rank.', [720, 900, 4200, 15000]],
  ['Compost club', 'Scoops clear one extra pile per rank.', [420, 750, 4500]],
  ['Fly miles', 'Squidlies +20% per rank.', [1100, 2400, 12000]],
]
export const duration = 32
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function squidLabel(n) {
  return n === 1 ? 'Squidly' : 'Squidlies'
}
function newLog() {
  return { catches: 0, earned: 0, banked: 0, scooped: 0 }
}
function farmRecords() {
  return { history: [], totals: newLog(), bestVac: 0, bonus: 0 }
}

// Pre-HQ saves contain a wallet and daily counters, but no historical totals.
// Carry over the balance at face value and label partial runs in the log.
export function restore(s) {
  if (!s) return fresh()
  const m = s.meta
  if (m.squidlies === undefined) {
    Object.assign(m, farmRecords(), { squidlies: m.buzz, bestVac: s.vac, earlierRuns: m.runs })
    delete m.buzz
    s.run = newLog()
    if (s.phase === 'shop' || s.phase === 'live') {
      s.run.catches = s.catch
      s.run.earned = s.earned
      s.run.partial = true
      if (s.phase === 'shop') s.run.banked = Math.floor(s.bank + 1e-6)
    }
  }
  return s
}
export function finish(s, outcome) {
  if (s.phase !== 'live') return
  const m = s.meta
  s.phase = 'dead'
  m.runs++
  for (const k of Object.keys(m.totals)) m.totals[k] += s.run[k]
  m.history.unshift({ ...s.run, number: m.runs, outcome, day: s.day, vac: s.vac, herd: [...s.herd] })
  m.history.length = Math.min(m.history.length, 10)
}
export function fresh(
  meta = {
    ...farmRecords(),
    squidlies: 0,
    best: 1,
    skills: skills.map(() => 0),
    seen: [],
    caught: [],
    runs: 0,
  },
) {
  const s = {
    meta,
    run: newLog(),
    day: 1,
    phase: 'ready',
    herd: [0],
    coins: 40 * meta.skills[3],
    vac: 0,
    piles: 1,
    offer: null,
  }
  dawn(s)
  return s
}
function insect(id, x = 60 + Math.random() * 780, y = 80 + Math.random() * 425) {
  return { id, x, y, a: Math.random() * 6.28, turn: Math.random(), fear: 0, hp: flies[id].hp }
}
function dawn(s) {
  Object.assign(s, {
    time: duration,
    panic: 0,
    bank: 0,
    catch: 0,
    earned: 0,
    spawn: 0,
    zap: 0,
    dirt: 0,
    bugs: [
      insect(1, 192, 215),
      insect(0, 328, 343),
      insect(2, 578, 158),
      insect(1, 736, 305),
      insect(1, 411, 105),
    ],
  })
  if (new Set(s.herd.map((i) => breeds[i].tier)).size >= 3) s.bugs.push(insect(9, 450, 240))
  for (const id of s.herd) if (!s.meta.seen.includes(id)) s.meta.seen.push(id)
}
export function stats(s) {
  const herd = s.herd.map((i) => breeds[i]),
    n = (k) => herd.filter((b) => b.perk === k).length
  const [zap, air, quiet, , motor, , bonus] = s.meta.skills,
    v = vacs[s.vac]
  const level = s.day - 1
  const scale = 1.59 ** Math.min(60, level)
  // Ramp quickly while the player learns to scoop, then leave room for
  // multi-intake vacuums and permanent upgrades to carry longer runs.
  const pressure = 0.235 * Math.min(level, 9) + 0.115 * Math.max(0, level - 9)
  const manure = s.piles * (0.105 + 0.018 * Math.min(level, 9))
  const rush = s.day >= 3 && s.time > 0 && s.time <= 8
  return {
    rate: Math.round(herd.reduce((sum, b) => sum + b.rate, 0) * scale * (1 + n('milk') * 0.12) * 10) / 10,
    dirt: herd.reduce((sum, b) => sum + b.dung * (b.perk === 'light' ? 0.5 : 1), 0) / 8,
    spawn: (0.26 + pressure + 0.035 * herd.length + manure) * (rush ? 1.5 : 1),
    rush,
    resistance: 1 + 0.085 * level,
    cap: 15 + air * 3 + 2 * n('air'),
    grace: 4 + n('clock'),
    speed: (1 - 0.08 * n('calm')) * (1 + 0.035 * Math.min(20, level)),
    reach: v.reach * (1 + 0.07 * n('reach')),
    power: v.power * (1 + 0.2 * motor + 0.15 * n('power')),
    scare: Math.max(0, 1 - quiet * 0.2 - Math.floor(s.vac / 5) / 3),
    slots: s.vac === 19 ? Infinity : 1 + Math.floor(s.vac / 4),
    bonusPercent: n('bait') * 15 + bonus * 20,
    royal: 1 + n('royal'),
    clean: n('clean'),
    zap,
    roll: Math.ceil(45 * scale * (1 + 0.24 * (herd.length - 1))),
  }
}
export function scoop(s) {
  if (s.phase !== 'live' || !s.piles) return
  const num = Math.min(s.piles, 1 + s.meta.skills[5])
  s.piles -= num
  s.run.scooped += num
  const a = stats(s)
  s.bank += a.rate * a.clean * num
}
export function buySkill(s, i) {
  if (s.phase !== 'dead' && s.phase !== 'ready') return
  const m = s.meta,
    cost = skills[i][2][m.skills[i]]
  if (m.squidlies >= cost) {
    m.squidlies -= cost
    m.skills[i]++
  }
}
export function buyVac(s) {
  const v = vacs[s.vac + 1]
  if (s.phase === 'shop' && v && s.coins >= v.price && !s.offer) {
    s.coins -= v.price
    s.vac++
    s.meta.bestVac = Math.max(s.vac, s.meta.bestVac)
  }
}
export function draw(s) {
  const a = stats(s)
  if (s.phase !== 'shop' || s.coins < a.roll || s.offer) return
  s.coins -= a.roll
  s.offer = []
  for (let j = 0; j < 3; j++) {
    const pool = breeds.filter((b) => b.day <= s.meta.best && !s.offer.includes(b.id))
    const weights = pool.map((b) => [40, 25, 16, 9, 5, 2][b.tier] * (s.herd.includes(b.id) ? 0.45 : 1))
    let r = Math.random() * weights.reduce((a, b) => a + b, 0)
    s.offer.push(pool[weights.findIndex((w) => (r -= w) <= 0)].id)
  }
}
export function adopt(s, id, slot) {
  if (!s.offer?.includes(id) || s.phase !== 'shop') return
  if (s.herd.length < 6) s.herd.push(id)
  else if (Number.isInteger(slot) && slot >= 0 && slot < 6) s.herd[slot] = id
  else return
  if (!s.meta.seen.includes(id)) s.meta.seen.push(id)
  s.offer = null
}
export function nextDay(s) {
  if (s.phase !== 'shop' || s.offer) return
  s.day++
  s.meta.best = Math.max(s.day, s.meta.best)
  s.phase = 'live'
  dawn(s)
}
// Timed arrivals fly into the room before suction can engage. Pick an
// open lane away from an active nozzle, even if it covers an entrance.
const entryDuration = 0.35
function spawn(s, a, nozzle) {
  const pool = flies.filter((f) => f.day <= s.day && f.id !== 9)
  const id =
    s.day >= 4 && Math.random() < 0.015 * a.royal ? 9 : pool[Math.floor(Math.random() * pool.length)].id
  const lane = Math.random()
  const b =
    lane < 0.4
      ? insect(id, 255 + Math.random() * 390, 116 + Math.random() * 140)
      : lane < 0.8
        ? insect(id, Math.random() < 0.5 ? 35 : 865, 140 + Math.random() * 330)
        : insect(id, 100 + Math.random() * 700, 542)
  const threatened = nozzle.on && Math.hypot(b.x - nozzle.x, b.y - nozzle.y) < a.reach + 40
  const length = threatened ? a.reach + 60 : 105
  // Try short flights first. If a huge nozzle blocks every local route,
  // the far wall is outside even a fully boosted Gravity Well.
  let endX = nozzle.x < 450 ? 865 : 35,
    endY = b.y
  for (let i = 0; i < 16; i++) {
    const angle = b.a + (i * 7 * Math.PI) / 8
    const x = b.x + Math.cos(angle) * length,
      y = b.y + Math.sin(angle) * length
    if (x < 35 || x > 865 || y < 115 || y > 535) continue
    if (nozzle.on && Math.hypot(x - nozzle.x, y - nozzle.y) < a.reach + 32) continue
    endX = x
    endY = y
    break
  }
  b.a = Math.atan2(endY - b.y, endX - b.x)
  b.entry = { left: entryDuration, dx: (endX - b.x) / entryDuration, dy: (endY - b.y) / entryDuration }
  s.bugs.push(b)
}
export function step(s, dt, nozzle, emit = () => {}) {
  if (s.phase !== 'live') return
  const a = stats(s)
  const work = Math.min(s.time, dt)
  s.time -= work
  s.bank += work * a.rate
  s.dirt += work * a.dirt
  if (s.dirt >= 1) {
    s.dirt--
    s.piles = Math.min(16, s.piles + 1)
    emit('poop')
  }
  s.spawn += work * a.spawn
  while (s.spawn >= 1) {
    s.spawn--
    if (s.bugs.length < 100) spawn(s, a, nozzle)
  }
  const living = () => s.bugs.filter((b) => !b.dead)
  s.zap += dt * a.zap
  if (s.zap >= 3) {
    const b = living()[0]
    if (b) {
      s.zap = 0
      b.dead = true
      delete b.entry
      b.fear = 0
      emit('zap', b)
    } else s.zap = 3
  }
  // Nearest first. A locked fly stays tethered until the nozzle leaves its reach.
  const dist = (b) => Math.hypot(nozzle.x - b.x, nozzle.y - b.y)
  const targets = nozzle.on ? s.bugs.filter((b) => dist(b) < a.reach).sort((b, c) => dist(b) - dist(c)) : []
  let slots = a.slots
  const caught = new Set()
  for (const b of targets) {
    if (b.fear > 0 || b.entry) continue
    if (!b.dead && slots-- <= 0) continue
    const d = dist(b),
      f = flies[b.id]
    const effort = dt * a.power * (d < a.reach * 0.52 ? 3.6 : 1.9)
    b.hp -= effort / a.resistance
    const pull = 1 - Math.exp((-dt * 6 * Math.sqrt(a.power)) / Math.sqrt(f.hp))
    b.x += (nozzle.x - b.x) * pull
    b.y += (nozzle.y - b.y) * pull
    caught.add(b)
    if (b.hp <= 0 || b.dead) {
      // Carry hundredths across catches. Rounding up per fly made a 15% trait
      // worth a full extra token on every common fly.
      s.meta.bonus += f.pay * a.bonusPercent
      const pay = f.pay + Math.floor(s.meta.bonus / 100)
      s.meta.bonus %= 100
      s.meta.squidlies += pay
      s.run.earned += pay
      s.run.catches++
      s.earned += pay
      s.catch++
      if (!s.meta.caught.includes(f.id)) s.meta.caught.push(f.id)
      b.gone = true
      emit('catch', b, pay)
    }
  }
  s.bugs = s.bugs.filter((b) => !b.gone)
  for (const b of s.bugs) {
    if (caught.has(b)) continue
    if (b.dead) {
      b.y = Math.min(540, b.y + dt * 470)
      continue
    }
    const f = flies[b.id]
    if (b.entry) {
      const travel = Math.min(dt, b.entry.left)
      b.x += b.entry.dx * travel
      b.y += b.entry.dy * travel
      b.entry.left -= travel
      if (b.entry.left <= 1e-9) delete b.entry
      continue
    }
    b.fear = Math.max(0, b.fear - dt)
    b.turn -= dt
    if (b.turn <= 0) {
      b.turn = b.id === 4 ? 0.3 : 0.42 + Math.random() * 0.95
      b.a += b.id === 4 ? (Math.random() < 0.5 ? 1.7 : -1.7) : Math.random() * 3 - 1.5
    }
    if (
      nozzle.on &&
      b.id !== 7 &&
      !b.fear &&
      dist(b) < a.reach + 55 * a.scare &&
      nozzle.speed > 360 / Math.max(0.01, a.scare)
    ) {
      b.a = Math.atan2(b.y - nozzle.y, b.x - nozzle.x)
      b.fear = 0.32
      b.turn = 0.65
      if (b.id === 8) {
        b.x = 900 - b.x
        b.y = 600 - b.y
      }
      emit('flee', b)
    }
    const move = dt * f.speed * a.speed * (b.fear ? 3.7 : 1)
    b.x += Math.cos(b.a) * move
    b.y += Math.sin(b.a) * move
    if (b.x < 30 || b.x > 870) b.a = Math.PI - b.a
    // Keep the corners under the room label and zapper clear.
    const top = b.x < 225 || b.x > 785 ? 113 : 60
    if (b.y < top || b.y > 552) b.a = -b.a
    b.x = clamp(b.x, 30, 870)
    b.y = clamp(b.y, top, 552)
  }
  const count = living().length
  s.panic = count >= a.cap ? s.panic + dt : 0
  if (s.panic >= a.grace) {
    finish(s, 'swarmed')
    emit('death')
  } else if (!s.time && !s.bugs.length) {
    s.phase = 'shop'
    const milk = Math.floor(s.bank + 1e-6)
    s.coins += milk
    s.run.banked += milk
    emit('cash')
  }
}
