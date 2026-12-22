// Each phrase covers 2,000 world units. The low road is always recoverable.
const routes = [
  "ships docks ships crane decks docks crane ships decks crane docks ships",
  "mesa ravine switchback mesa ravine ridge switchback ravine mesa ridge ravine switchback",
  "ridge chute icefall ridge icefall chute ravine chute ridge icefall chute ridge",
  "caps canopy vines caps vines canopy caps canopy vines canopy caps vines",
  "loop tent double tent loop wheel double loop tent wheel double loop",
];
let loops;
function course() {
  sky = layer(1600, 240, () => scenery(map));
  ground = [[0, 175]];
  gaps = [];
  bridges = [];
  things = [];
  loops = [];
  routes[map].split(" ").forEach((type, i) => {
    const start = 550 + i * 2000;
    const road = (...pairs) =>
      pairs.forEach(([x, y]) => ground.push([start + x, y]));
    const hole = (a, b) => gaps.push([start + a, start + b]);
    const deck = (a, b, y, kind = "fast") =>
      bridges.push({ a: start + a, b: start + b, y, base: y, old: y, kind });
    const add = (type, ...xs) =>
      xs.forEach((x) => things.push({ x: start + x, type, used: [] }));
    const traps = (...xs) => add("hazard", ...xs);
    const zip = (...xs) => add("boost", ...xs);
    const loop = (x, r) =>
      loops.push({ x: start + x, r, span: Math.round(tau * r) });
    road([0, 175]);
    add("item", 65, 1780);
    switch (type) {
      case "ships":
        road(
          [370, 177],
          [650, 130],
          [651, 183],
          [1240, 183],
          [1430, 158],
          [1800, 175],
        );
        hole(651, i ? 966 : 801);
        deck(817, 1500, 81);
        traps(1170);
        zip(1570);
        break;
      case "docks":
        road(
          [275, 150],
          [276, 183],
          [710, 183],
          [915, 118],
          [916, 183],
          [1460, 183],
          [1650, 175],
        );
        hole(276, 451);
        hole(916, 1240);
        zip(584);
        traps(1500);
        break;
      case "decks":
        road(
          [390, 175],
          [495, 124],
          [496, 183],
          [1380, 183],
          [1520, 126],
          [1521, 183],
          [1880, 183],
        );
        hole(496, 825);
        hole(1521, 1680);
        deck(710, 1120, 79, "step");
        deck(1220, 1690, 7);
        traps(1020, 1350);
        break;
      case "crane":
      case "wheel":
        road([250, 184], [1700, 184]);
        deck(340, 760, 130, "lift");
        deck(830, 1590, 12);
        traps(958, 1390);
        zip(1610);
        break;
      case "mesa":
        road([280, 162], [590, 39], [916, 39], [917, 198], [1620, 198]);
        traps(475, 1505);
        zip(725);
        break;
      case "ravine":
        road([350, 130], [351, 375], [1170, 375], [1730, 175]);
        deck(566, 945, 154, "step");
        deck(1080, 1520, 87);
        traps(970, 1260);
        zip(1680);
        break;
      case "switchback":
        road(
          [300, 174],
          [532, 73],
          [750, 160],
          [915, 209],
          [1260, 45],
          [1370, 45],
          [1371, 212],
          [1740, 212],
        );
        zip(340);
        traps(890, 1705);
        break;
      case "ridge":
        road(
          [195, 175],
          [465, 78],
          [740, 180],
          [990, 70],
          [1220, 170],
          [1490, 66],
          [1790, 175],
        );
        deck(590, 1130, 4, "step");
        deck(1250, 1650, -62);
        zip(450);
        traps(746, 1220);
        break;
      case "chute":
        road([290, 104], [595, 104], [1100, 345], [1340, 345], [1820, 175]);
        zip(390, 1180);
        traps(1450);
        break;
      case "icefall":
        road(
          [295, 101],
          [296, 220],
          [700, 220],
          [701, 348],
          [1190, 348],
          [1630, 175],
        );
        deck(510, 850, 77, "step");
        deck(990, 1480, 0);
        traps(652, 1170);
        zip(1660);
        break;
      case "caps":
        road([325, 182], [1610, 182]);
        deck(310, 670, 108, "step");
        deck(756, 1130, 38, "step");
        deck(1220, 1790, -35);
        traps(550, 972, 1440);
        break;
      case "canopy":
        road([260, 177], [450, 131], [451, 197], [1700, 197]);
        deck(605, 960, 100, "lift");
        deck(1030, 1590, -5);
        traps(870, 1310);
        zip(1660);
        break;
      case "vines":
        road(
          [190, 165],
          [490, 165],
          [491, 211],
          [1330, 211],
          [1550, 131],
          [1840, 175],
        );
        deck(305, 740, 92, "step");
        deck(866, 1510, 25);
        traps(435, 816, 1240, 1680);
        break;
      case "loop":
        road([310, 175], [1190, 175], [1430, 110], [1710, 175]);
        loop(500, 86);
        zip(345);
        traps(1610);
        break;
      case "double":
        road([1870, 175]);
        loop(340, 67);
        loop(1030, 85);
        zip(203, 907);
        break;
      case "tent":
        road([260, 175], [497, 55], [498, 210], [1480, 210], [1770, 175]);
        deck(745, 1190, 76, "step");
        deck(1270, 1650, 6);
        traps(1020, 1410);
        break;
    }
  });
  ground.push([24550, 175], [finish + 2000, 175]);
}
function moveDecks() {
  for (let b of bridges) {
    b.old = b.y;
    if (b.kind === "lift") b.y = b.base - 54 + 54 * cos(clock * 3 + b.a * 0.01);
  }
}
function landingDeck(x, y, next) {
  return bridges.find(
    (b) => x >= b.a && x <= b.b && y <= b.old + 1 && next >= b.y,
  );
}
// Progress stays monotonic while the car traces a complete revolution.
function railPoint(l, u) {
  return [
    l.x + l.span * u + l.r * 2.16 * sin(tau * u),
    175 - 0.74 * l.r * (1 - cos(tau * u)),
  ];
}
function pose(p) {
  if (!p.loop) return [p.x, p.y, p.a];
  let l = p.loop,
    u = (p.x - l.x) / l.span;
  return [
    ...railPoint(l, u),
    Math.atan2(-0.74 * sin(tau * u), 1 + 2.16 * cos(tau * u)),
  ];
}
function drawRails(left, right) {
  for (let l of loops) {
    if (l.x > right || l.x + l.span < left) continue;
    for (let [s, w] of [
      [ink, 17],
      [red, 12],
      [gold, 4],
    ]) {
      c.beginPath();
      for (let i = 0; i <= 90; i++) c.lineTo(...railPoint(l, i / 90));
      paint(null, s, w);
    }
    for (let i = 1; i < 16; i++)
      oval(...railPoint(l, i / 16), 3, 3, paper, ink, 1);
  }
}
function drawDeck(b) {
  let { a, b: end, y, kind } = b,
    w = end - a;
  if (kind === "lift") {
    for (let x of [a + 14, end - 14]) {
      line(x, b.base - 138, x, b.base + 12, ink, 6);
      line(x, b.base - 138, x, b.base + 12, gold, 2);
      oval(x, b.base - 135, 9, 9, red);
    }
  }
  panel(a, y, w, 14, 6, kind === "fast" ? gold : kind === "lift" ? red : blue);
  for (let x = a + 28; x < end - 20; x += 61) {
    if (kind === "fast") txt("»", x, y + 4, 26);
    else at(x, y + 7, 0.75, 0, () => path("M-9 3L0 -5 9 3", null, paper, 5));
  }
}
