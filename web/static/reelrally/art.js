const screenCanvas = document.querySelector("canvas"),
  ctx = screenCanvas.getContext("2d");
let c = ctx;
const ink = "#261e26",
  paper = "#fff1cb",
  gold = "#ffbd37",
  red = "#db412e",
  blue = "#258897",
  green = "#62934e",
  tau = Math.PI * 2,
  { sin, cos, abs, min, max, floor, PI } = Math;
function box(x, y, w, h, f) {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
}
function paint(f, s = ink, w = 3, p) {
  if (f) {
    c.fillStyle = f;
    p ? c.fill(p) : c.fill();
  }
  if (s) {
    c.lineWidth = w;
    c.strokeStyle = s;
    p ? c.stroke(p) : c.stroke();
  }
}
function path(d, f, s = ink, w = 3) {
  paint(f, s, w, new Path2D(d));
}
function oval(x, y, w, h, ...a) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  paint(...a);
}
function line(x, y, X, Y, s = ink, w = 3) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  paint(null, s, w);
}
function panel(x, y, w, h, r, ...a) {
  r = min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  paint(...a);
}
function txt(t, x, y, size, f = ink, s = null, w = 4, align = "center") {
  c.font = size + "px Lilita, sans-serif";
  c.textAlign = align;
  c.textBaseline = "middle";
  if (s) {
    c.lineWidth = w;
    c.strokeStyle = s;
    c.strokeText(t, x, y);
  }
  c.fillStyle = f;
  c.fillText(t, x, y);
}
function at(x, y, k, a, fn) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.rotate(a);
  fn();
  c.restore();
}
function star(x, y, k, f = gold, s = ink) {
  at(x, y, k, 0, () =>
    path("M0 -15 L4 -5 15 -4 7 3 10 14 0 8 -10 14 -7 3 -15 -4 -4 -5Z", f, s, 2),
  );
}
function check(x, y, n, k) {
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < n; i++)
      box(x + i * k, y + j * k, k, k, (i + j) % 2 ? paper : ink);
}
const cars = [
    "Hot Rod",
    "Tin Tuna",
    "Carrot Coupe",
    "Coal Roller",
    "Bumble Bus",
    "Bathtub",
  ],
  colors = [red, blue, "#e78828", "#906396", green, "#e6797a"];
function driver(id, t) {
  let f = [ink, "#b15c32", paper, "#757e81", "#ca7631", ink][id],
    ear = id % 3;
  if (ear === 0)
    path(
      "M-29 -15 L-33 -48 Q-28 -53 -10 -34 L9 -34 Q24 -53 25 -45 L27 -11Z",
      f,
    );
  if (ear === 1) {
    oval(-26, -24, 12, 24, ink);
    oval(15, -24, 9, 19, ink);
  }
  if (ear === 2) {
    path(
      "M-21 -24 Q-68 -73 -45 -78 Q-27 -79 -9 -36 Q-17 -85 0 -79 Q12 -72 4 -23Z",
      f,
    );
    path("M-36 -65L-18 -39M-2 -64L-1 -43", null, "#ed9382", 5);
  }
  oval(-2, -8, 31, 31, f);
  path(
    "M-23 -4 C-27 -32 -7 -32 0 -23 C15 -37 26 -21 24 -5 Q44 0 28 14 Q-3 33 -22 14 Q-33 6 -23 -4Z",
    paper,
    ink,
    2,
  );
  for (let x of [-4, 13]) {
    oval(x, -9, 5, 11, ink, null);
    path("M" + x + " -14l7 -3v7Z", paper, null);
  }
  oval(28, -3, 8, 5, ink);
  oval(29, -5, 3, 1, paper, null);
  path("M-13 3 Q-1 14 18 7 Q1 29 -13 3Z", ink, ink, 2);
  path("M-5 12Q1 9 7 13Q0 18 -5 12", "#ef785c", null);
  path("M-18 4Q-14 -1 -10 1", null, ink, 2);
  if (id !== 2 && id !== 5) {
    path("M-30 -29 Q-24 -54 4 -42 L14 -34 Q-11 -25 -30 -29Z", colors[id]);
    path("M-10 -32 Q23 -45 31 -33 Q18 -26 -10 -32", gold);
  }
}
function kart(id, x, y, k = 1, a = 0, t = 0) {
  let f = colors[id];
  at(x, y, k, a, () => {
    path(
      "M-26 -51 Q-60 -70 -87 " +
        (-47 + sin(t * 8) * 7) +
        " l17 2 -8 11 Q-50 -48 -26 -37Z",
      red,
    );
    oval(-17, -38, 19, 24, ink);
    at(-17, -68 + sin(t * 9) * 1.4, 0.91, -0.1, () => driver(id, t));
    line(11, -25, 24, -52, ink, 6);
    line(16, -56, 33, -44, ink, 6);
    path("M-26 -40 Q-13 -20 14 -44", null, ink, 11);
    oval(14, -44, 10, 9, paper);
    if (id === 0 || id === 3) {
      for (let j = 0; j < 3; j++)
        panel(29 + j * 10, -51 - j * 4, 9, 25, 3, "#aaa795");
    }
    if (id === 3) panel(46, -75, 17, 55, 4, ink);
    if (id === 1) path("M-48 -24 L-89 -55 -82 -32 -92 -16Z", f);
    if (id === 4) oval(-43, -37, 23, 16, paper);
    if (id === 5) path("M37 -32v-25q0 -16 15 -12l4 5", null, gold, 6);
    path(
      [
        "M-67 -36L-17 -30Q42 -56 65 -34L67 -12L-52 -10Z",
        "M-64 -30Q-7 -22 74 -48Q69 -1 -14 -9Z",
        "M-63 -42Q-9 -20 9 -37Q55 -49 79 -16L-54 -10Z",
        "M-63 -37H5V-48H66V-12H-63Z",
        "M-70 -30Q-75 -52 -44 -40Q-8 -22 21 -43Q62 -59 71 -17Q39 -4 -43 -9Z",
        "M-72 -45H69Q62 -4 32 -9H-42Q-66 -9 -72 -45Z",
      ][id],
      f,
      ink,
      5,
    );
    if (id === 5) panel(-76, -48, 149, 10, 5, paper);
    line(-48, -16, 58, -16, ink, 5);
    for (let j = 0; j < 3; j++) line(27 + j * 7, -33, 25 + j * 7, -25, ink, 3);
    oval(62, -33, 7, 9, gold);
    oval(64, -35, 3, 5, paper, null);
    star(-5, -26, 0.68, paper);
    for (let i of [-1, 1])
      at(42 * i, -17, i < 0 ? 1.15 : 0.94, t * 4, () => {
        oval(0, 0, 18, 18, ink);
        oval(0, 0, 12, 12, paper);
        oval(0, 0, 7, 7, gold);
        oval(0, -9, 2, 2, ink, null);
      });
  });
}
function layer(w, h, draw) {
  let old = c,
    l = document.createElement("canvas");
  l.width = w;
  l.height = h;
  c = l.getContext("2d");
  c.lineJoin = c.lineCap = "round";
  draw();
  c = old;
  return l;
}
const grain = layer(1280, 720, () => {
  for (let i = 0; i < 63000; i++)
    box(
      Math.random() * 1280,
      Math.random() * 720,
      1 + Math.random() * 2,
      1,
      Math.random() > 0.5 ? "#ffffff24" : "#35182219",
    );
});
const maps = [
  "Whistle Wharf",
  "Cactus Canyon",
  "Frostbite Falls",
  "Mushroom Hollow",
  "Midnight Midway",
];
const palette = [
  ["#79bec3", "#ffebbf", "#75a5a4", "#397884", "#b76744", "#24465b"],
  ["#f08956", "#ffda84", "#d6754a", "#a4493a", "#dc8545", "#773336"],
  ["#779ec6", "#fde9dd", "#adafce", "#4c6586", "#96cfdb", "#42527c"],
  ["#80b394", "#ffe59a", "#80a66c", "#386959", "#986442", "#4d3f40"],
  ["#433b73", "#f4a28b", "#79547e", "#45395a", "#9e4d56", "#39243f"],
];
function scenery(m) {
  let [sky, haze, far, mid] = palette[m];
  let g = c.createLinearGradient(0, 0, 0, 194);
  g.addColorStop(0, sky);
  g.addColorStop(1, haze);
  box(0, 0, 1600, 240, g);
  oval(1100, 78, 48, 48, "#ffe49d", null);
  for (let j = 0; j < 9; j++)
    at(j * 192 + 66, 46 + 32 * sin(j * 53), 0.6 + (j % 3) * 0.23, 0, () => {
      path(
        "M-68 10Q-72 -6 -42 -6Q-20 -58 14 -18Q41 -29 48 -5Q78 -6 72 10Z",
        paper,
        null,
      );
      line(-25, 17, 52, 17, paper, 2);
    });
  for (let i = 0; i < 12; i++)
    at(i * 147, 201, 0.7 + sin(i * 7) * 0.3, 0, () => {
      if (m === 1) {
        path("M-130 0L-64 -40 -48 -108 12 -111 33 -37 100 0", far, null);
        line(-48, -96, 10, -99, haze);
      } else if (m === 2) {
        path("M-162 0L0 -168 150 0", far, null);
        path("M-67 -99 L0 -168 60 -100 22 -119 5 -99 -19 -124", paper, null);
      } else oval(0, 0, 150, 99, far, null);
    });
  for (let j = 0; j < 16; j++)
    at(50 + 100 * j, 201, 0.55 + ((j * 31) % 7) / 10, 0, () => {
      if (m === 0) {
        if (j % 4 === 0) {
          path("M-20 0L-10 -111H10L20 0Z", paper, mid);
          for (let k of [-84, -36]) box(-13, k, 26, 18, red);
          panel(-13, -124, 26, 20, 1, gold, mid);
          path("M-20 -124L0 -141 20 -124Z", mid, mid);
        } else {
          path("M-88 -21H80L51 4H-69Z", mid, null);
          box(-49, -42, 87, 22, paper);
          box(-27, -62, 11, 20, mid);
          box(-6, -62, 11, 20, mid);
          for (let i = -40; i < 40; i += 15) oval(i, -33, 4, 4, mid, null);
        }
      } else if (m === 1) {
        path(
          "M0 0V-97M0 -44Q-31 -40 -31 -57V-72M0 -29Q32 -27 32 -48V-53",
          null,
          mid,
          14,
        );
      } else if (m === 2)
        for (let i = 0; i < 3; i++) {
          at(0, -i * 29, 1 - i * 0.16, 0, () => {
            path("M-45 0L0 -79 45 0Z", mid, null);
            path("M-25 -34L0 -79 25 -34 1 -43Z", paper, null);
          });
        }
      else if (m === 3) {
        path("M-19 1Q2 -47 -14 -84H13L27 0Z", paper, mid);
        path(
          "M-61 -62Q-52 -130 1 -130Q41 -130 65 -62Q8 -48 -61 -62Z",
          "#c45239",
          mid,
        );
        for (let i = -1; i < 2; i++)
          oval(i * 27, -104 + abs(i) * 20, 9, 8, paper, null);
      } else if (j % 3) {
        path("M-63 0V-54L0 -104 63 -54V0Z", mid, null);
        path("M-25 -54L0 -104 22 -54Z", red, null);
        line(0, -104, 0, -129, mid);
        path("M0 -129L31 -122 0 -114Z", gold, null);
      } else {
        line(-39, 0, 0, -75, mid, 6);
        line(39, 0, 0, -75, mid, 6);
        oval(0, -75, 62, 62, null, mid, 6);
        for (let i = 0; i < 12; i++) {
          let x = 62 * cos((i * tau) / 12),
            y = -75 + 62 * sin((i * tau) / 12);
          line(0, -75, x, y, mid);
          oval(x, y, 7, 7, gold, mid);
        }
      }
    });
  box(0, 193, 1600, 48, m === 0 ? "#23869a" : mid);
  for (let i = 0; i < 80; i++)
    line(
      i * 20,
      203 + 12 * sin(i * 53),
      i * 20 + 13,
      203 + 12 * sin(i * 53),
      haze,
      2,
    );
}
function obstacle(m, x, y, t) {
  at(x, y, 1, 0, () => {
    if (m === 0) {
      panel(-17, -38, 34, 38, 8, "#9f593e");
      for (let i of [-32, -11]) panel(-19, i, 38, 7, 2, "#94a7a1");
    }
    if (m === 1)
      at(0, -18, 1, t * 3, () => {
        oval(0, 0, 18, 18, gold);
        for (let j = 0; j < 6; j++)
          line(
            -16 * cos(j),
            -16 * sin(j),
            16 * cos(j),
            16 * sin(j),
            "#90472c",
            4,
          );
      });
    if (m === 2) path("M-22 0L-11 -36 0 -13 12 -47 22 0Z", "#eaffff");
    if (m === 3) {
      oval(0, -14, 18, 15, red);
      for (let i of [-9, 9]) {
        line(i, -14, 2 * i, -36);
        oval(2 * i, -36, 7, 7, paper);
        oval(2 * i + 1, -36, 3, 4, ink);
      }
    }
    if (m === 4) {
      path("M-20 -4L-10 -38H10L20 -4Z", red);
      oval(0, -39, 11, 10, paper);
      panel(-23, -8, 46, 8, 3, gold);
    }
  });
}
const sprites = new Map();
function raceKart(id, t) {
  let frame = ((floor(t * 12) % 12) + 12) % 12,
    key = id * 12 + frame;
  if (!sprites.has(key))
    sprites.set(
      key,
      layer(122, 112, () => kart(id, 61, 103, 0.59, 0, (frame * tau) / 12)),
    );
  c.drawImage(sprites.get(key), -61, -75);
}

function itemBadge(id, x, y, k) {
  at(x, y, k, 0, () => {
    oval(0, 0, 22, 22, paper, ink, 3);
    switch (id) {
      case 0:
        path("M1 -17L-12 3 -2 3 -6 17 13 -5 4 -5 10 -17Z", gold, ink, 2);
        break;
      case 1:
        oval(-3, 3, 13, 6, "#f1a055", ink, 2);
        path("M-16 2Q-16 -4 -10 -4 Q-6 -12 1 -4Q9 -5 10 2Z", "white", ink, 2);
        path("M6 -11L16 -3 7 4", null, red, 4);
        break;
      case 2:
        path("M0 -16L14 -11Q14 9 0 16Q-14 9 -14 -11Z", blue);
        star(0, -1, 0.65, gold, null);
        break;
      case 3:
        line(3, -4, 8, -13);
        star(10, -12, 0.48, gold);
        panel(-15, -6, 30, 18, 4, red, ink, 2);
        txt("TNT", 0, 4, 14, paper);
        break;
      case 4:
        path("M-10 14L8 11 -9 6 8 2 -9 -2 7 -6", null, ink, 3);
        path("M-10 -6L0 -16 10 -6", null, red, 5);
        break;
      case 5:
        for (let j = 0; j < 4; j++)
          oval(2 * sin(j * 2), -10 + 7 * j, 15 - j * 3, 4, blue, ink, 2);
        break;
      case 6:
        path("M-14 9Q2 12 3 -5Q6 -17 14 -7Q16 3 6 3", null, ink, 5);
        path("M-14 9Q2 12 3 -5Q6 -17 14 -7Q16 3 6 3", null, red, 2);
        break;
    }
  });
}
