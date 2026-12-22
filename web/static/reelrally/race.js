let grid = 0,
  map = 0,
  ground,
  gaps,
  bridges,
  things,
  sky,
  racers,
  shots,
  puffs,
  clock,
  limit,
  mode = "menu",
  choices = [0, 1, 2],
  times = [];
const finish = 25200,
  items = [
    "Boost",
    "Fire pie",
    "Shield + boost",
    "Drop TNT",
    "High jump",
    "Launch rivals",
    "Pull ahead",
  ];
// Approach both limits continuously. Let leftover boost speed bleed off even under throttle.
function speed(v, keys, boost, stun, dt) {
  if (stun || keys & 2) return max(0, v - dt * (stun ? 105 : 730));
  if (!boost && !(keys & 1)) return max(0, v - dt * 143);
  const cap = boost ? 716 : 452;
  if (v > cap) return cap + (v - cap) * Math.exp(-dt * 1.02);
  return min(cap, v + dt * (boost ? 1070 : 510) * (1 - (v / cap) ** 3));
}
function height(x) {
  let lo = 0,
    hi = ground.length - 1;
  while (hi - lo > 1) {
    let m = (lo + hi) >> 1;
    if (ground[m][0] < x) lo = m;
    else hi = m;
  }
  let [a, b] = ground[lo],
    [d, e] = ground[hi];
  return b + ((e - b) * (x - a)) / (d - a);
}
function gap(x) {
  return gaps.find(([a, b]) => x >= a && x < b);
}
function begin() {
  pending = [0, 0, 0];
  course();
  clock = -3;
  limit = 150;
  times = [];
  shots = [];
  puffs = [];
  mode = "race";
  racers = choices.map((id, i) => ({
    id,
    i,
    x: 205 - ((i + grid) % 3) * 88,
    y: 175,
    v: 0,
    vy: 0,
    a: 0,
    air: false,
    boost: 0,
    shield: 0,
    stun: 0,
    shoe: 0,
    item: -1,
    msg: "",
    ttl: 0,
    last: 0,
    turn: 0,
    finish: 0,
    bridge: false,
    safe: 0,
  }));
}
function say(p, s) {
  p.msg = s;
  p.ttl = 1;
  if (s !== "WHAM!")
    fx(
      s === "FLIP!"
        ? "flip"
        : s === "BONK!"
          ? "bonk"
          : s === "SPLASH!"
            ? "splash"
            : s === "OOPS!"
              ? "fall"
              : "boost",
    );
}
function turbo(p, n) {
  p.boost = max(n, p.boost);
}
function crash(p) {
  if (p.shield || p.stun || p.safe || p.finish) return;
  p.stun = 0.52;
  p.safe = 1.65;
  p.v *= 0.43;
  p.boost = 0;
  say(p, "WHAM!");
  fx("crash");
  for (let j = 0; j < 9; j++)
    puffs.push({
      x: p.x,
      y: p.y - 20,
      vx: 240 * cos(j * 7),
      vy: 200 * sin(j * 7),
      life: 0.5,
    });
}
function use(p) {
  let n = p.item;
  if (n < 0) return;
  p.item = -1;
  fx(["boost", "pie", "shield", "fuse", "spring", "wind", "tow"][n]);
  if (n === 0) turbo(p, 1.9);
  if (n === 1 || n === 3)
    shots.push({
      owner: p,
      x: p.x + (n === 1 ? 36 : -38),
      y: p.y - 27,
      v: n === 1 ? 920 : 0,
      vy: n === 1 ? -72 : 0,
      deck: null,
      life: n === 1 ? 4 : 10,
    });
  if (n === 2) {
    turbo(p, 2.35);
    p.shield = 2.35;
  }
  if (n === 4) p.shoe = 6;
  if (n === 5)
    for (let q of racers)
      if (
        q !== p &&
        abs(q.x - p.x) < 950 &&
        !q.shield &&
        !q.finish &&
        !q.loop
      ) {
        q.air = true;
        q.vy = -360;
        q.v *= 0.4;
        q.bridge = false;
        say(q, "WHOOSH!");
      }
  if (n === 6) {
    let ahead = racers
      .filter((q) => q.x > p.x && !q.finish)
      .sort((a, b) => a.x - b.x)[0];
    if (ahead) {
      p.tow = ahead;
      p.rope = 2.2;
    } else {
      turbo(p, 1);
    }
  }
}
// Pies skim after landing. TNT stays where it lands, including on moving lifts.
function moveShot(s, dt) {
  const clearance = s.v ? 27 : 19;
  const previous = s.y + clearance;
  s.x += s.v * dt;
  s.life -= dt;
  s.vy += 850 * dt;
  s.y += s.vy * dt;
  if (s.deck && (s.x < s.deck.a || s.x > s.deck.b)) s.deck = null;
  if (!s.deck && s.vy >= 0)
    s.deck = landingDeck(s.x, previous, s.y + clearance);
  if (s.deck) {
    s.y = s.deck.y - clearance;
    s.vy = 0;
  } else if (!gap(s.x) && s.y + clearance >= height(s.x) && s.vy >= 0) {
    s.y = height(s.x) - clearance;
    s.vy = 0;
  } else if (s.y > 480) s.life = 0;
}

// A jump can connect on the way up, from the side, or on the way down.
function bounce(p) {
  p.vy = -306;
  p.a = p.turn = 0;
  p.safe = max(p.safe, 0.32);
  turbo(p, 0.6);
  say(p, "BONK!");
}
function jumpAttack(p, previousY) {
  if (p.stun) return;
  for (let q of racers) {
    if (
      q === p ||
      q.finish ||
      q.loop ||
      q.shield ||
      q.safe ||
      abs(p.x - q.x) >= 52
    )
      continue;
    // If both are airborne the higher kart gets the stomp.
    if (q.air && p.y > q.y) continue;
    if (min(previousY, p.y) > q.y + 30 || max(previousY, p.y) < q.y - 39)
      continue;
    crash(q);
    bounce(p);
    return;
  }
  // A direct jump onto a roaming enemy or obstacle clears it for this player.
  for (let o of things) {
    if (o.type !== "hazard" || o.used[p.i] || abs(o.x - p.x) > 30) continue;
    const base = height(o.x) - hazardLift(o);
    if (min(previousY, p.y) > base + 26 || max(previousY, p.y) < base - 35)
      continue;
    o.used[p.i] = true;
    bounce(p);
    return;
  }
}
function hazardLift(o) {
  if (o.type !== "hazard") return 0;
  let phase = clock * 3 + o.x;
  return map === 3
    ? abs(sin(phase)) * 79
    : map === 4
      ? (1 + sin(phase)) * 56
      : 0;
}
function step(dt, inputs) {
  moveDecks();
  let before = clock;
  clock += dt;
  if (before < 0) {
    if (Math.floor(before) !== floor(clock)) beep(clock >= 0 ? 820 : 330, 0.1);
    return;
  }
  for (let p of racers) {
    if (p.finish) continue;
    let keys = inputs[p.i],
      press = keys & ~p.last;
    p.last = keys;
    for (let q of ["ttl", "stun", "shield", "shoe", "safe", "boost"])
      p[q] = max(0, p[q] - dt);
    if (press & 32 && !p.stun && !p.loop) use(p);
    if (p.tow) {
      p.rope -= dt;
      if (p.rope <= 0 || p.tow.x <= p.x || p.stun) p.tow = null;
      else turbo(p, 0.42);
    }
    let old = p.x,
      y = p.y;
    p.v = speed(p.v, keys, p.boost, p.stun, dt);
    p.x += p.v * dt;
    let br = p.bridge && p.x <= p.bridge.b ? p.bridge : null,
      g = gap(p.x),
      road = height(p.x);
    let rail = loops.find((l) => old <= l.x && p.x >= l.x);
    if (rail && !p.air && !p.loop) {
      p.loop = rail;
      fx("loop");
    }
    if (p.loop) {
      if (p.x < p.loop.x + p.loop.span) {
        p.y = 175;
        continue;
      }
      p.loop = null;
      turbo(p, 0.6);
      fx("boost");
    }
    if (!p.air) {
      let launch = road - y > 12 && !p.bridge;
      if ((press & 16 && !p.stun) || launch || g || (p.bridge && !br)) {
        p.air = true;
        p.bridge = false;
        p.turn = 0;
        p.a = 0;
        if (press & 16 && !p.stun) fx(p.shoe ? "spring" : "jump");
        p.vy =
          press & 16 && !p.stun
            ? p.shoe
              ? -560
              : -438
            : launch
              ? -p.v * 0.66
              : 0;
      } else {
        p.y = br ? br.y : road;
        p.a = p.bridge ? 0 : Math.atan2(height(p.x + 1) - road, 1);
      }
    }
    if (p.air) {
      let spin = (!!(keys & 8) - !!(keys & 4)) * dt * 8.8;
      p.turn += spin;
      p.a += spin;
      if (!spin && abs(p.turn) > tau - 0.46)
        p.a = Math.round(p.turn / tau) * tau;
      p.vy += 980 * dt;
      p.y += p.vy * dt;
      let upper = landingDeck(p.x, y, p.y),
        land = upper ? upper.y : road;
      jumpAttack(p, y);
      if (p.vy >= 0 && (upper || (!g && y <= land + 9 && p.y >= land))) {
        p.y = land;
        p.air = false;
        p.bridge = upper || null;
        if (p.vy > 260) fx("land");
        p.vy = 0;
        if (abs(p.turn) > tau - 0.46 && cos(p.a) > 0.42) {
          turbo(p, 1.15);
          say(p, "FLIP!");
        } else if (cos(p.a) < -0.35) crash(p);
        p.a = p.turn = 0;
      }
      if ((g && p.y > 285) || (!g && p.y > road + 16)) {
        let hole = gaps
          .slice()
          .reverse()
          .find(([a]) => a <= p.x);
        p.x = hole && p.x - hole[1] < 125 ? hole[1] + 34 : p.x;
        p.y = height(p.x);
        p.bridge = null;
        p.air = false;
        p.a = p.turn = p.vy = p.v = 0;
        p.safe = 2;
        p.stun = 0.65;
        say(p, map ? "OOPS!" : "SPLASH!");
      }
    }
    if (p.bridge?.kind === "fast") {
      if (!p.boost) fx("boost");
      turbo(p, 0.45);
    }
    for (let o of things) {
      if (
        o.used[p.i] ||
        abs(o.x - p.x) > 26 ||
        abs(p.y - height(o.x) + hazardLift(o)) > (o.type === "item" ? 65 : 26)
      )
        continue;
      if (o.type === "item") {
        if (p.item >= 0) continue;
        p.item = floor(Math.random() * 7);
        fx("pickup");
      } else if (o.type === "boost") {
        turbo(p, 0.85);
        say(p, "ZIP!");
      } else crash(p);
      o.used[p.i] = true;
    }
    if (p.x >= finish) {
      p.finish = clock;
      times.push(p);
      limit = min(limit, clock + 25);
      fx("finish");
    }
  }
  for (let s of shots) {
    moveShot(s, dt);
    if (s.life <= 0) continue;
    for (let p of racers)
      if (
        p !== s.owner &&
        !p.finish &&
        !p.loop &&
        abs(p.x - s.x) < 38 &&
        abs(p.y - 24 - s.y) < 40
      ) {
        crash(p);
        s.life = 0;
        break;
      }
  }
  shots = shots.filter((s) => s.life > 0);
  puffs = puffs.filter((s) => {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    return s.life > 0;
  });
  if (times.length === 3 || clock > limit) {
    grid = (grid + 1) % 3;
    times.push(...racers.filter((p) => !p.finish).sort((a, b) => b.x - a.x));
    mode = "results";
  }
}
function lane(p) {
  c.save();
  c.beginPath();
  c.rect(0, 0, 1280, 240);
  c.clip();
  let left = floor(p.x - 310),
    right = left + 1280,
    bg = ((floor(left * 0.22) % 1600) + 1600) % 1600;
  c.drawImage(sky, -bg, 0);
  c.drawImage(sky, 1600 - bg, 0);
  let lift = max(0, 120 - p.y) - max(0, min(p.y, height(p.x)) - 181);
  if (p.loop) lift = 14;
  if (p.camera === undefined) p.camera = lift;
  p.camera += (lift - p.camera) * 0.32;
  lift = p.camera;
  c.save();
  c.translate(-left, lift);
  let [, haze, , , dirt, deep] = palette[map];
  for (let i = 1; i < ground.length; i++) {
    let [x, y] = ground[i - 1],
      [X, Y] = ground[i];
    if (X < left || x > right || X - x < 2) continue;
    let hole = gap(x);
    if (hole) x = hole[1];
    if (i === 1) x = -800;
    c.save();
    c.translate(x, y);
    c.transform(1, (Y - y) / (X - x), 0, 1, 0, 0);
    let w = X - x;
    box(0, 0, w + 1, 490, deep);
    box(0, 6, w + 1, 37, dirt);
    box(0, 0, w + 1, 7, map === 2 ? "white" : haze);
    box(0, -2, w + 1, 4, ink);
    box(0, 14, w + 1, 4, ink);
    for (let z = 20; z < w; z += 56) {
      line(z, 3, z - 6, 13, deep, 2);
      if (map === 0) oval(z, 31, 9, 9, deep, haze, 3);
      else line(z, 27, z + 8, 28, deep, 4);
    }
    c.restore();
  }
  for (let [a, b] of gaps)
    if (b > left && a < right) {
      if (b - a > 200) {
        at(a - 116, height(a - 116) - 25, 1, 0, () => {
          line(0, 0, 0, 23, ink, 6);
          panel(-42, -30, 84, 30, 5, red);
          txt("JUMP!", 0, -14, 22, paper);
        });
      }
      if (map === 0) {
        at(a, 183, 1, 0, () => path("M-77 0L0 0 Q-6 38 -77 50Z", deep, ink));
        at(b, 183, 1, 0, () => path("M0 0L62 0V46Q17 46 0 0Z", deep, ink));
        for (let j = 0; j < 6; j++)
          oval(
            b + 54 + j * 17,
            177 - j * 10 + 4 * sin(j + clock * 3),
            7 + j,
            6 + j,
            "#fff3cebb",
            null,
          );
        box(b + 43, 148, 26, 34, deep);
        box(b + 43, 154, 26, 9, red);
      }
    }
  drawRails(left, right);
  for (let b of bridges) if (b.b > left && b.a < right) drawDeck(b);
  for (let o of things) {
    if (o.x < left - 50 || o.x > right + 50 || o.used[p.i]) continue;
    let x = o.x,
      y = height(x);
    if (o.type === "hazard") obstacle(map, x, y - hazardLift(o), clock);
    else if (o.type === "boost") {
      panel(x - 35, y - 10, 70, 13, 4, red);
      txt("»»»", x, y - 8, 26, paper);
    } else
      at(x, y - 40 + sin(clock * 4) * 5, 1, sin(clock * 4) * 0.13, () => {
        panel(-19, -19, 38, 38, 6, gold);
        panel(-15, -15, 30, 30, 4, red, paper, 2);
        txt("?", 0, 1, 29, paper);
        star(-20, -20, 0.44, paper);
      });
  }
  if (right > finish) {
    box(finish, 13, 7, 162, ink);
    check(finish, 14, 6, 17);
  }
  for (let s of shots)
    if (s.x > left && s.x < right) {
      if (s.v) {
        oval(s.x, s.y, 19, 10, paper);
        line(s.x - 20, s.y + 6, s.x + 20, s.y + 6, red, 6);
      } else {
        panel(s.x - 18, s.y - 9, 36, 28, 4, red);
        txt("TNT", s.x, s.y + 5, 16, paper);
        star(s.x, s.y - 15, 0.55);
      }
    }
  for (let q of [...racers.filter((r) => r !== p), p]) {
    if (q !== p && (q.finish || abs(q.x - p.x) > 1050)) continue;
    let [x, y, angle] = pose(q);
    // Keep the axle on the inside of the rail, even at the top of a loop.
    if (q.loop) {
      x += 31 * sin(angle);
      y += 31 * (1 - cos(angle));
    }
    if (q.tow) line(x, y - 22, q.tow.x, q.tow.y - 22, gold, 5);
    if (q.shield) oval(x, y - 32, 55, 52, "#fff2", gold, 5);
    if (q.safe && sin(clock * 40) > 0) c.globalAlpha = 0.56;
    at(x, y - 31, 1, q.stun ? sin(clock * 19) * 0.38 : angle, () => {
      if (q.boost) path("M-30 5L-100 0 -78 11 -110 20 -28 22Z", gold, red);
      raceKart(q.id, clock + q.x / 47);
    });
    c.globalAlpha = 1;
    if (q !== p) txt("P" + (q.i + 1), x, y - 93, 18, paper, ink, 4);
    else if (q.item >= 0)
      itemBadge(q.item, x - 73, max(32 - lift, y - 46 + 4 * sin(clock * 6)), 1);
  }
  for (let s of puffs) star(s.x, s.y, s.life * 2);
  c.restore();
  let rank = p.finish
    ? times.indexOf(p) + 1
    : 1 + racers.filter((q) => q.x > p.x).length;
  panel(12, 11, 148, 43, 14, ink);
  panel(16, 15, 57, 35, 10, [red, blue, green][p.i], null);
  txt("P" + (p.i + 1), 45, 33, 25, paper);
  txt(["", "1st", "2nd", "3rd"][rank], 115, 33, 28, gold);
  panel(694, 7, 206, 35, 14, ink);
  txt(
    p.item < 0 ? "No item" : items[p.item],
    797,
    25,
    22,
    p.item < 0 ? paper : gold,
  );
  if (p.shoe) txt("SPRINGS", 82, 75, 22, gold, ink);
  panel(914, 17, 262, 14, 7, ink);
  for (let q of [...racers.filter((r) => r !== p), p])
    oval(
      923 + 244 * min(q.x / finish, 1),
      24,
      q === p ? 10 : 6,
      q === p ? 10 : 6,
      [red, blue, green][q.i],
      paper,
      2,
    );
  txt(Math.ceil(limit - max(clock, 0)) + "s", 1228, 27, 24, paper, ink);
  if (p.ttl && ["WHAM!", "BONK!", "FLIP!"].includes(p.msg))
    txt(p.msg, 449, 34, 24, gold, ink, 5);
  if (clock < 0.65 || p.finish)
    txt(
      p.finish
        ? "FINISHED!   " + p.finish.toFixed(2) + "s"
        : clock < 0
          ? Math.ceil(-clock)
          : "GO!",
      640,
      116,
      66,
      gold,
      ink,
      9,
    );
  box(0, 235, 1280, 5, ink);
  c.restore();
}
