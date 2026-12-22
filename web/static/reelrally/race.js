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
    "Rocket Soda",
    "Pie Cannon",
    "Ghost Train",
    "TNT",
    "Spring Shoes",
    "Pocket Tornado",
    "Rubber Band",
  ];
function course() {
  sky = layer(1600, 240, () => scenery(map));
  ground = [[0, 175]];
  gaps = [];
  bridges = [];
  things = [];
  let patterns = [
    [0, 2, 1, 0, 3, 2],
    [1, 3, 0, 2, 1, 3],
    [3, 0, 2, 3, 1, 0],
    [2, 1, 3, 2, 0, 1],
    [1, 2, 0, 3, 0, 2],
  ];
  for (let j = 0; j < 12; j++) {
    let x = 550 + j * 2000,
      h = patterns[map][j % 6],
      k = 155 + (map === 2 ? 24 : 16) * sin(j * 3 + map);
    ground.push(
      [x, 175],
      [x + 230, k],
      [x + 450, 180],
      [x + 650, h === 3 ? 110 : 134],
      [x + 651, 183],
      [x + 1110, 183],
      [x + 1330, [150, 121, 143, 134, 114][map] + 14 * sin(j * 3)],
      [x + 1540, 179],
      [x + 1800, 175],
    );
    if (h === 0 || map === 0 || h === 3)
      gaps.push([x + 651, x + (h === 0 && j > 0 ? 1010 : 751 + map * 6)]);
    if (h === 2 || j === 0 || h === 3) bridges.push([x + 817, x + 1500, 81]);
    for (let d of [55, 1580])
      things.push({ x: x + d, type: "item", used: [0, 0, 0] });
    things.push({ x: x + 1090 + h * 34, type: "hazard", used: [] });
    if (h === 1) things.push({ x: x + 480, type: "hazard", used: [] });
    things.push({ x: x + (h === 1 ? 860 : 1830), type: "boost", used: [] });
  }
  ground.push([finish + 2000, 175]);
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
  beep(410 + p.i * 70, 0.08);
}
function turbo(p, n) {
  p.boost = max(n, p.boost);
}
function crash(p) {
  if (p.shield || p.stun || p.safe || p.finish) return;
  p.stun = 0.72;
  p.safe = 1.65;
  p.v *= 0.23;
  p.boost = 0;
  say(p, "WHAM!");
  beep(105, 0.24);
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
  say(p, items[n]);
  if (n === 0) turbo(p, 1.9);
  if (n === 1 || n === 3)
    shots.push({
      owner: p,
      x: p.x + (n === 1 ? 36 : -38),
      y: p.y - 27,
      v: n === 1 ? 920 : 0,
      life: n === 1 ? 4 : 10,
    });
  if (n === 2) {
    turbo(p, 2.35);
    p.shield = 2.35;
  }
  if (n === 4) p.shoe = 6;
  if (n === 5)
    for (let q of racers)
      if (q !== p && abs(q.x - p.x) < 950 && !q.shield && !q.finish) {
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
    if (press & 32 && !p.stun) use(p);
    if (p.tow) {
      p.rope -= dt;
      if (p.rope <= 0 || p.tow.x <= p.x || p.stun) p.tow = null;
      else turbo(p, 0.42);
    }
    let old = p.x,
      y = p.y;
    p.v = max(
      0,
      min(
        p.boost ? 716 : 452,
        p.v +
          dt *
            (p.stun
              ? -180
              : keys & 2
                ? -730
                : p.boost
                  ? 980
                  : keys & 1
                    ? 355
                    : -143),
      ),
    );
    p.x += p.v * dt;
    let br = bridges.find(([a, b]) => p.x >= a && p.x <= b),
      g = gap(p.x),
      road = height(p.x);
    if (!p.air) {
      let launch = road - y > 12 && !p.bridge;
      if ((press & 16 && !p.stun) || launch || g || (p.bridge && !br)) {
        p.air = true;
        p.bridge = false;
        p.turn = 0;
        p.a = 0;
        p.vy =
          press & 16 && !p.stun
            ? p.shoe
              ? -560
              : -438
            : launch
              ? -p.v * 0.66
              : 0;
      } else {
        p.y = p.bridge ? br[2] : road;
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
      let upper = br && y <= br[2] && p.y >= br[2],
        land = upper ? br[2] : road;
      if (p.vy > 0)
        for (let q of racers)
          if (
            q !== p &&
            !q.finish &&
            abs(p.x - q.x) < 50 &&
            y <= q.y - 38 &&
            p.y >= q.y - 38 &&
            !q.shield &&
            !q.safe
          ) {
            crash(q);
            p.vy = -306;
            turbo(p, 0.6);
            say(p, "BONK!");
          }
      if (p.vy >= 0 && (upper || (!g && y <= land + 9 && p.y >= land))) {
        p.y = land;
        p.air = false;
        p.bridge = !!upper;
        p.vy = 0;
        if (abs(p.turn) > tau - 0.46 && cos(p.a) > 0.42) {
          turbo(p, 1.15);
          say(p, "FLIP!");
        } else if (cos(p.a) < -0.35) crash(p);
        p.a = p.turn = 0;
      }
      if (p.y > 285 || (!g && p.y > road + 16)) {
        let hole = gaps
          .slice()
          .reverse()
          .find(([a]) => a <= p.x);
        p.x = hole && p.x - hole[1] < 125 ? hole[1] + 34 : p.x;
        p.y = height(p.x);
        p.air = false;
        p.a = p.turn = p.vy = p.v = 0;
        p.safe = 2;
        p.stun = 0.65;
        say(p, map ? "OOPS!" : "SPLASH!");
      }
    }
    if (p.bridge) {
      turbo(p, 0.45);
      if (old < br[0] + 16) say(p, "SECRET!");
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
        say(p, items[p.item]);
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
      beep(888, 0.26);
    }
  }
  for (let s of shots) {
    s.x += s.v * dt;
    s.life -= dt;
    if (s.v) s.y = height(s.x) - 29;
    for (let p of racers)
      if (
        p !== s.owner &&
        !p.finish &&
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
  let lift = min(118, max(0, 96 - p.y));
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
    box(0, 0, w + 1, 170, deep);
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
  for (let [a, b, y] of bridges)
    if (b > left && a < right) {
      panel(a, y, b - a, 12, 5, gold);
      for (let x = a + 17; x < b - 12; x += 59) txt("»", x, y + 2, 27);
    }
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
    if (q.tow) line(q.x, q.y - 22, q.tow.x, q.tow.y - 22, gold, 5);
    if (q.boost)
      at(q.x - 30, q.y - 16, 1, 0, () =>
        path("M0 -10L-80 -14 -54 -4 -94 5 -4 9Z", gold, red),
      );
    if (q.shield) oval(q.x, q.y - 32, 55, 52, "#fff2", gold, 5);
    if (q.safe && sin(clock * 40) > 0) c.globalAlpha = 0.56;
    at(q.x, q.y - 31, 1, q.stun ? sin(clock * 19) * 0.38 : q.a, () =>
      raceKart(q.id, clock + q.x / 47),
    );
    c.globalAlpha = 1;
    if (q !== p) txt("P" + (q.i + 1), q.x, q.y - 93, 18, paper, ink, 4);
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
  panel(170, 11, 206, 40, 14, ink);
  txt(
    p.item < 0 ? "No item" : items[p.item],
    273,
    32,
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
  if (p.ttl) txt(p.msg, 481, 69, 29, gold, ink, 6);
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
