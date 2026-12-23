// Run with Node 22.12+ from the repository root.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as G from '../web/static/dungho/sim.js'

const off = { on: false, x: 0, y: 0, speed: 0 }
function play() {
  const s = G.fresh()
  s.phase = 'live'
  return s
}
function tick(s, seconds, nozzle = off) {
  for (let i = 0; i < seconds * 60; i++) G.step(s, 1 / 60, nozzle)
}

test('catalogues, rarity counts and vacuum progression', () => {
  assert.equal(G.flies.length, 10)
  assert.equal(G.breeds.length, 30)
  for (let tier = 0; tier < 6; tier++) assert.equal(G.breeds.filter((b) => b.tier === tier).length, 5)
  assert.equal(G.vacs.length, 20)
  const s = play()
  s.phase = 'shop'
  for (const v of G.vacs.slice(1)) {
    const before = G.stats(s)
    s.coins = v.price - 1
    G.buyVac(s)
    assert.equal(s.vac, v.id - 1)
    s.coins++
    G.buyVac(s)
    assert.equal(s.coins, 0)
    assert.ok(G.stats(s).power > before.power && G.stats(s).reach > before.reach)
  }
  assert.equal(G.stats(s).slots, Infinity)
})
test('a noisy approach scares a fly, a steady hold earns a Squidly', () => {
  const s = play(),
    b = s.bugs[0]
  const aim = { x: b.x - 100, y: b.y, on: true, speed: 800 }
  G.step(s, 1 / 60, aim)
  assert.ok(b.fear > 0)
  const still = play()
  tick(still, 0.5, { x: 192, y: 215, on: true, speed: 0 })
  assert.equal(still.meta.squidlies, 1)
  assert.equal(still.catch, 1)
})
test('manure has a cost, milk pays only on clearing the day', () => {
  const s = play(),
    a = G.stats(s)
  s.herd.push(1)
  const bigger = G.stats(s)
  assert.ok(bigger.dirt > a.dirt && bigger.rate > a.rate)
  tick(s, 5)
  assert.equal(s.coins, 0)
  assert.ok(s.bank > 0 && s.piles > 1)
  const dirty = G.stats(s).spawn
  G.scoop(s)
  assert.ok(G.stats(s).spawn < dirty)
  s.time = 0
  tick(s, 1)
  assert.equal(s.phase, 'live')
  s.bugs = []
  tick(s, 0.1)
  assert.equal(s.coins, Math.floor(s.bank + 1e-6))
  assert.equal(s.phase, 'shop')
})
test('swarm grace permits recovery, then a wipeout resets only the run', () => {
  const s = play()
  s.meta.squidlies = G.skills[0][2][0] + 5
  s.meta.best = 16
  s.vac = 4
  s.coins = 100
  tick(s, 21)
  assert.ok(s.panic > 0 && s.phase === 'live')
  s.bugs.length = 11
  tick(s, 0.1)
  assert.equal(s.panic, 0)
  tick(s, 40)
  assert.equal(s.phase, 'dead')
  assert.equal(s.meta.history[0].outcome, 'swarmed')
  G.buySkill(s, 0)
  const next = G.fresh(s.meta)
  assert.equal(next.vac, 0)
  assert.equal(next.coins, 0)
  assert.equal(next.meta.best, 16)
  assert.equal(next.meta.squidlies, 5)
  assert.equal(G.stats(next).zap, 1)
})
test('zapped flies wait on the floor and pay only when collected', () => {
  const s = play()
  s.meta.skills[0] = 1
  s.time = 0
  s.bugs.length = 1
  tick(s, 5)
  assert.ok(s.bugs[0].dead)
  assert.equal(s.phase, 'live')
  assert.equal(s.meta.squidlies, 0)
  assert.equal(s.bugs[0].y, 540)
  G.step(s, 1 / 60, { ...off, x: s.bugs[0].x, y: 540, on: true })
  assert.equal(s.meta.squidlies, 1)
  assert.equal(s.phase, 'shop')
})
test('draw costs once, respects unlocks, survives reload and can replace a full stall', () => {
  let s = play()
  s.phase = 'shop'
  s.coins = 1000
  G.draw(s)
  G.draw(s)
  G.nextDay(s)
  assert.equal(s.coins, 955)
  assert.equal(s.day, 1)
  assert.equal(new Set(s.offer).size, 3)
  assert.ok(s.offer.every((i) => G.breeds[i].day <= 1))
  s = JSON.parse(JSON.stringify(s))
  s.herd = [0, 1, 5, 6, 10, 11]
  const chosen = s.offer[0]
  G.adopt(s, chosen)
  assert.ok(s.offer)
  G.adopt(s, chosen, 1)
  assert.equal(s.herd.length, 6)
  assert.equal(s.herd[1], chosen)
  G.nextDay(s)
  assert.equal(s.meta.best, 2)
  assert.ok(s.bugs.some((b) => b.id === 9))
})

test('the first day alone cannot buy permanent gear, even at maximum payout', () => {
  assert.deepEqual([0, 1, 2].map(G.squidLabel), ['Squidlies', 'Squidly', 'Squidlies'])
  const s = play()
  for (let i = 0; i < 60 * G.duration; i++) {
    G.step(s, 1 / 60, off)
    for (const b of s.bugs) b.dead = true
  }
  const best = Math.max(...G.flies.filter((f) => f.day === 1).map((f) => f.pay))
  assert.ok(s.bugs.length * best < Math.min(...G.skills.map((skill) => skill[2][0])))
})

test('percentage bonuses accumulate across runs without rounding up each common fly', () => {
  let s = play()
  s.meta.skills[6] = 1
  for (let i = 0; i < 5; i++) {
    tick(s, 0.5, { on: true, x: 192, y: 215, speed: 0 })
    G.finish(s, 'retired')
    assert.equal(s.meta.squidlies, i === 4 ? 6 : i + 1)
    s = G.restore(JSON.parse(JSON.stringify(G.fresh(s.meta))))
    s.phase = 'live'
  }
  assert.equal(s.meta.bonus, 0)
  assert.equal(s.meta.totals.earned, 6)
})

test('a run includes earlier days, only banked coins and one log entry per finish', () => {
  let s = play()
  G.scoop(s)
  s.bugs.length = 1
  s.time = 0
  s.bank = 83.6
  tick(s, 0.5, { on: true, x: 192, y: 215, speed: 0 })
  assert.equal(s.phase, 'shop')
  G.buyVac(s)
  G.nextDay(s)
  assert.equal(s.catch, 0)
  tick(s, 0.5, { on: true, x: 192, y: 215, speed: 0 })
  G.finish(s, 'retired')
  G.finish(s, 'swarmed')
  assert.equal(s.meta.runs, 1)
  assert.deepEqual(s.meta.totals, { banked: 83, catches: 2, earned: 2, scooped: 1 })
  assert.deepEqual(s.meta.history[0], {
    ...s.meta.totals,
    day: 2,
    number: 1,
    vac: 1,
    herd: [0],
    outcome: 'retired',
  })
  for (let i = 0; i < 11; i++) {
    s = G.fresh(s.meta)
    s.phase = 'live'
    G.scoop(s)
    G.finish(s, 'retired')
  }
  assert.equal(s.meta.history.length, 10)
  assert.equal(s.meta.history[0].number, 12)
  assert.equal(s.meta.totals.scooped, 12)
  assert.equal(s.meta.best, 2)
  assert.equal(s.meta.bestVac, 1)
  assert.deepEqual(s.meta.caught, [1])
})

test('old farms retain their wallet, unlocks, gear and pending draw on repeated loads', () => {
  const old = {
    ...play(),
    phase: 'shop',
    day: 5,
    catch: 7,
    earned: 23,
    bank: 113.2,
    vac: 3,
    offer: [0, 2, 3],
    meta: { buzz: 241, best: 7, skills: [0, 1, 0, 0, 0, 0, 0], seen: [0, 6], caught: [1, 2], runs: 5 },
  }
  delete old.run
  const s = G.restore(JSON.parse(JSON.stringify(G.restore(old))))
  assert.equal(s.meta.squidlies, 241)
  assert.equal('buzz' in s.meta, false)
  assert.equal(s.meta.bestVac, 3)
  assert.equal(s.meta.best, 7)
  assert.deepEqual(s.meta.seen, [0, 6])
  assert.deepEqual(s.meta.caught, [1, 2])
  assert.deepEqual(s.meta.history, [])
  assert.deepEqual(s.offer, [0, 2, 3])
  G.adopt(s, 2)
  G.nextDay(s)
  G.finish(s, 'retired')
  assert.equal(s.meta.history[0].number, 6)
  assert.equal(s.meta.history[0].partial, true)
  assert.deepEqual(s.meta.totals, { banked: 113, catches: 7, earned: 23, scooped: 0 })
  G.buySkill(s, 0)
  assert.equal(s.meta.squidlies, 241)
  assert.deepEqual(s.meta.skills, [0, 1, 0, 0, 0, 0, 0])
})

test('later days raise spawn pressure and resistance, with a scoopable sunset rush', () => {
  const s = play()
  const first = G.stats(s)
  s.day = 2
  s.time = 8
  assert.equal(G.stats(s).rush, false)
  s.day = 3
  s.time = 8.01
  const before = G.stats(s)
  assert.ok(before.spawn > first.spawn && before.resistance > first.resistance && before.speed > first.speed)
  assert.equal(before.rush, false)
  s.time = 8
  assert.equal(G.stats(s).rush, true)
  assert.equal(G.stats(s).spawn, before.spawn * 1.5)
  s.piles = 8
  const dirty = G.stats(s).spawn
  G.scoop(s)
  const onePile = dirty - G.stats(s).spawn
  assert.ok(onePile > 0)
  s.day = 12
  const later = G.stats(s)
  G.scoop(s)
  assert.ok(later.spawn - G.stats(s).spawn > onePile)
  assert.ok(later.resistance > before.resistance)
  s.time = 0
  assert.equal(G.stats(s).rush, false)
})

test('arrivals under a parked nozzle escape even the widest suction, then become catchable', (t) => {
  // Window centre, directly beneath the nozzle. Hit an edge first when choosing the flight path.
  const rolls = [0.5, 0.1, 0.5, 0.5, 0.75, 0.4]
  t.mock.method(Math, 'random', () => rolls.shift() ?? 0.5)
  let s = play()
  s.vac = 19
  s.herd = [5, 5, 5, 5, 5, 5]
  s.bugs = []
  s.spawn = 1
  s.time = 0.1
  const camp = { on: true, x: 450, y: 186, speed: 0 }
  tick(s, 0.2, camp)
  assert.equal(s.bugs[0].hp, G.flies[1].hp)
  assert.ok(s.bugs[0].entry)
  s = G.restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.15, camp)
  const b = s.bugs[0]
  assert.ok(!b.entry)
  assert.ok(b.x >= 30 && b.x <= 870 && b.y >= 60 && b.y <= 552)
  assert.ok(Math.hypot(b.x - camp.x, b.y - camp.y) > G.stats(s).reach)
  assert.equal(s.catch, 0)
  tick(s, 0.2, { ...camp, x: b.x, y: b.y })
  assert.equal(s.catch, 1)
  assert.equal(s.phase, 'shop')
})

test('all three entry routes work from day one and a zap cancels arrival protection', (t) => {
  for (const [lane, check] of [
    [0.1, (b) => b.x > 245 && b.x < 655],
    [0.6, (b) => b.x < 45 || b.x > 855],
    [0.9, (b) => b.y > 530],
  ]) {
    const s = play()
    const rolls = [0.1, lane]
    const rng = t.mock.method(Math, 'random', () => rolls.shift() ?? 0.5)
    s.spawn = 1
    s.bugs = []
    G.step(s, 1 / 60, off)
    const b = s.bugs[0]
    assert.ok(b.entry && check(b))
    s.meta.skills[0] = 1
    s.zap = 3
    G.step(s, 1 / 60, off)
    assert.ok(b.dead && !b.entry)
    G.step(s, 1 / 60, { on: true, x: b.x, y: b.y, speed: 0 })
    assert.equal(s.catch, 1)
    rng.mock.restore()
  }
})

test('a dirty farm overwhelms a stationary starter vacuum even with continuous suction', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const s = play()
  s.day = 4
  s.piles = 12
  tick(s, 32, { on: true, x: 450, y: 194, speed: 0 })
  assert.equal(s.phase, 'dead')
  assert.equal(s.meta.history[0].outcome, 'swarmed')
})

test('a 1,500 Squidly run buys at most three ranks, or a zapper with room to breathe', () => {
  const s = G.fresh()
  s.meta.squidlies = 1500
  for (const [, , costs] of G.skills) {
    for (let i = 1; i < costs.length; i++) assert.ok(costs[i] > costs[i - 1])
  }
  const prices = G.skills.flatMap((skill) => skill[2]).sort((a, b) => a - b)
  const total = (n) => prices.slice(0, n).reduce((sum, cost) => sum + cost, 0)
  assert.ok(total(3) <= 1500 && total(4) > 1500)
  G.buySkill(s, 0)
  G.buySkill(s, 1)
  assert.deepEqual(s.meta.skills, [1, 1, 0, 0, 0, 0, 0])
  assert.equal(s.meta.squidlies, 20)
})
