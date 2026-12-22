const relay = location.search.includes("relay"),
  keys = {},
  taps = {},
  bindings = [
    ["KeyW", "KeyS", "KeyA", "KeyD", "KeyQ", "KeyE"],
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Slash", "Period"],
    ["KeyI", "KeyK", "KeyJ", "KeyL", "KeyU", "KeyO"],
  ];
let remote = [0, 0, 0],
  heard = -1000,
  buttons = [],
  pads = [],
  prev = [0, 0, 0],
  paused = false,
  sendLast = "",
  sent = -1,
  busy = false,
  info = "",
  stamp = 0,
  acc = 0,
  sound = true;
if (relay) mode = "test";
else if (location.protocol.startsWith("http") && window.EventSource) {
  let stream = new EventSource("pads");
  stream.onmessage = (e) => {
    remote = e.data.split(",").map(Number);
    heard = performance.now();
  };
}
function transmit(v, now) {
  let s = v.join(",");
  if (busy || (s === sendLast && now - sent < 140)) return;
  busy = true;
  sent = now;
  sendLast = s;
  fetch("pads", { method: "POST", headers: { "X-Rally": "1" }, body: s })
    .then((r) => (info = r.ok ? "Sending to TV" : "Server error"))
    .catch(() => (info = "Offline"))
    .then(() => (busy = false));
}
let mapping = {},
  learn = null;
try {
  mapping = JSON.parse(localStorage.rallyMap || "{}");
} catch {}
const actions = [
  "Gas",
  "Brake",
  "Nose up",
  "Nose down",
  "Jump",
  "Item",
  "Start",
  "Back",
];
function signals(p) {
  let a = [];
  p.buttons.forEach((b, i) => {
    if (b.pressed || b.value > 0.35) a.push("B" + i);
  });
  p.axes.forEach((v, i) => {
    if (abs(v) > 0.55) a.push((v < 0 ? "-" : "+") + i);
  });
  return a;
}
function read(now) {
  try {
    pads = Array.from(navigator.getGamepads() || []).filter(Boolean);
  } catch {
    pads = [];
  }
  let vals = bindings.map((b, i) => {
    let v = b.reduce((n, k, j) => (keys[k] || taps[k] ? n | (1 << j) : n), 0),
      p = pads[i];
    if (p) {
      let on = signals(p),
        custom = mapping[p.id + i];
      if (learn && learn.i === i) {
        if (!on.length) learn.ready = true;
        else if (learn.ready) {
          learn.ready = false;
          learn.seq.push(on[0]);
          if (learn.seq.length === 8) {
            mapping[p.id + i] = learn.seq;
            learn = null;
            try {
              localStorage.rallyMap = JSON.stringify(mapping);
            } catch {}
          }
        }
        return 0;
      }
      let defaults = [
        ["B7"],
        ["B6"],
        ["-0", "B14"],
        ["+0", "B15"],
        ["B0"],
        ["B1", "B2"],
        ["B9"],
        ["B8"],
      ];
      for (let j = 0; j < 8; j++)
        if ((custom ? [custom[j]] : defaults[j]).some((k) => on.includes(k)))
          v |= 1 << j;
    }
    if (i === 0) {
      if (keys.Enter || taps.Enter) v |= 64;
      if (keys.Escape || taps.Escape) v |= 128;
    }
    return v;
  });
  for (let k in taps) delete taps[k];
  if (relay) {
    transmit(learn ? [0, 0, 0] : vals, now);
    return vals;
  }
  return vals.map((v, i) => v | (now - heard < 500 ? remote[i] : 0));
}
function switchCar(i, d) {
  choices[i] = (choices[i] + d + 6) % 6;
  beep(320, 0.07);
}
function track(d) {
  map = (map + d + 5) % 5;
  beep(280, 0.08);
}
function select() {
  if (mode === "menu") begin();
  else if (mode === "results") {
    map = (map + 1) % 5;
    begin();
  } else if (mode === "race") paused = !paused;
  else mode = "menu";
}
function back() {
  if (relay) return;
  if (mode === "race" && !paused) paused = true;
  else {
    paused = false;
    mode = "menu";
    learn = null;
  }
}
onkeydown = (e) => {
  if (!e.repeat && e.code !== "KeyM") unlock();
  if (e.code !== "F11" && !e.ctrlKey && !e.metaKey) e.preventDefault();
  keys[e.code] = 1;
  if (e.repeat) return;
  taps[e.code] = 1;
  if (e.code === "KeyT" && !relay && mode !== "race")
    mode = mode === "test" ? "menu" : "test";
  if (e.code === "KeyM") {
    sound = !ready();
    if (sound) unlock();
  }
  if (e.code === "KeyR" && !relay && (mode === "results" || paused)) {
    paused = false;
    begin();
  }
  if (e.code === "Escape" && learn) {
    learn = null;
    keys.Escape = taps.Escape = 0;
  }
};
onkeyup = (e) => (keys[e.code] = 0);
onblur = () => {
  for (let k in keys) keys[k] = 0;
};
screenCanvas.onclick = (e) => {
  let hadAudio = ready();
  unlock();
  let r = screenCanvas.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 1280) / r.width,
    y = ((e.clientY - r.top) * 720) / r.height;
  let b = buttons.find(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
  );
  if (b && !hadAudio && sound && b.audioButton) return;
  if (b) b.fn();
  else if (mode === "race") paused = !paused;
};
function button(x, y, w, h, label, fn, f = paper, size = 24) {
  buttons.push({ x, y, w, h, fn });
  panel(x, y + 5, w, h, 14, ink);
  panel(x, y, w, h, 14, f, ink, 4);
  txt(label, x + w / 2, y + h / 2 + 1, size, f === red ? paper : ink);
}
const poster = layer(1280, 720, () => {
  box(0, 0, 1280, 720, "#f8dfab");
  for (let i = 0; i < 36; i++)
    at(640, 345, 1, (i * tau) / 36, () =>
      path("M0 0L880 -39 880 39Z", "#f2cd8c", null),
    );
  panel(14, 14, 1252, 692, 26, null, ink, 6);
  panel(23, 23, 1234, 674, 20, null, ink, 2);
  for (let i of [0, 1]) {
    check(42 + i * 982, 42, 18, 12);
    if (!i) check(42 + i * 982, 654, 18, 12);
  }
});
function title() {
  txt("B R E A D L A B     P R E S E N T S", 640, 52, 19);
  for (let d of [-1, 1]) {
    star(640 + d * 421, 137, 1.52, red);
    for (let i = -1; i <= 1; i++)
      line(
        640 + d * 467,
        137 + i * 14,
        640 + d * (539 - abs(i) * 25),
        137 + i * 18,
        ink,
        6,
      );
  }
  at(640, 139, 1, -0.032, () => {
    c.transform(1, 0, -0.105, 1, 0, 0);
    txt("SLOPPY JALOPY!", 0, 9, 107, ink, ink, 13);
    txt("SLOPPY JALOPY!", 0, 0, 107, red, ink, 13);
    txt("SLOPPY JALOPY!", 0, 0, 107, red, paper, 5);
  });
}
function menu(t) {
  title();
  for (let i = 0; i < 3; i++) {
    let x = 280 + i * 360,
      id = choices[i],
      f = [red, blue, green][i];
    oval(x, 337, 119, 108, ink);
    oval(x, 332, 119, 108, paper);
    oval(x, 332, 110, 99, f);
    for (let d of [-1, 1]) {
      star(x + d * 82, 296, 1, gold);
      button(
        x + d * 144 - 21,
        321,
        42,
        47,
        d < 0 ? "‹" : "›",
        () => switchCar(i, d),
        paper,
        37,
      );
    }
    oval(x, 395, 83, 9, ink, null);
    kart(id, x + 3, 391 + sin(t * 3 + i) * 2, 1.18, -0.07, t);
    panel(x - 123, 412, 246, 45, 20, ink);
    txt("P" + (i + 1), x - 87, 436, 24, gold);
    txt(cars[id], x + 22, 436, 24, paper);
    txt(
      [
        "W S   /   A D   /   Q E",
        "↑ ↓   /   ← →   /   / .",
        "I K   /   J L   /   U O",
      ][i],
      x,
      478,
      19,
    );
  }
  button(128, 518, 58, 63, "‹", () => track(-1), gold, 43);
  panel(197, 518, 407, 68, 14, ink);
  txt("0" + (map + 1) + "  /  05", 267, 553, 23, gold);
  txt(maps[map], 451, 553, 29, paper);
  button(615, 518, 58, 63, "›", () => track(1), gold, 43);
  button(707, 514, 276, 69, "RACE!", begin, red, 42);
  button(1000, 518, 152, 63, "Pads  [T]", () => (mode = "test"));
  txt(
    "Gas / brake     •     Tilt     •     Jump / item          |          ZR / ZL     •     Stick     •     Bottom / right button",
    640,
    624,
    21,
  );
  txt(
    "Tilt to pick a kart    •    Jump / item to pick a track    •    Enter or + to race",
    640,
    667,
    20,
  );
}
function tester(v) {
  txt(relay ? "LAPTOP RELAY" : "CONTROLLER CHECK", 640, 93, 58);
  txt(
    relay
      ? info + "   •   Keep this tab in front while the TV races."
      : "Press a button on each pad. Use Remap for sideways Joy-Cons.",
    640,
    149,
    24,
  );
  for (let i = 0; i < 3; i++) {
    let y = 185 + 124 * i,
      p = pads[i];
    panel(78, y, 1124, 107, 16, ink);
    txt("P" + (i + 1), 136, y + 54, 36, gold);
    txt(
      p
        ? p.id.slice(0, 63)
        : performance.now() - heard < 500
          ? "Laptop relay"
          : "Keyboard only",
      193,
      y + 27,
      21,
      paper,
      null,
      0,
      "left",
    );
    actions.forEach((a, j) =>
      txt(a, 227 + j * 100, y + 72, 19, v[i] & (1 << j) ? gold : "#ada199"),
    );
    if (p) {
      txt(signals(p).join(" "), 1010, y + 23, 17, gold);
      button(1007, y + 43, 158, 47, "Remap", () => (learn = { i, seq: [] }));
    }
  }
  if (learn) {
    panel(135, 550, 1010, 95, 10, red);
    txt(
      "P" +
        (learn.i + 1) +
        "   •   Release, then press for " +
        actions[learn.seq.length] +
        "   •   Esc cancels",
      640,
      594,
      30,
      paper,
    );
  } else
    txt(
      navigator.getGamepads
        ? "ZR gas   •   ZL brake   •   Stick tilts   •   Bottom jumps   •   Right fires"
        : "No Gamepad API here. Open /?relay on laptop localhost.",
      640,
      591,
      23,
    );
  if (!relay) button(493, 640, 294, 46, "Back to garage", back, gold);
}
let pending = [0, 0, 0];
function frame(ms) {
  let dt = min(0.1, (ms - stamp) / 1000);
  stamp = ms;
  buttons = [];
  let vals = read(ms);
  if (!relay && !learn)
    vals.forEach((v, i) => {
      let hit = v & ~prev[i];
      if (hit & 128) back();
      else if (hit & 64) select();
      else if (mode === "menu") {
        if (hit & 12) switchCar(i, hit & 4 ? -1 : 1);
        if (hit & 48) track(hit & 16 ? -1 : 1);
      }
    });
  if (vals.some((v, i) => v & ~prev[i]) && !ready()) unlock();
  prev = vals;
  if (mode === "race" && !paused) {
    pending = pending.map((n, i) => n | vals[i]);
    acc += dt;
    while (acc >= 1 / 120 && mode === "race") {
      step(1 / 120, pending);
      pending = vals;
      acc -= 1 / 120;
    }
  }
  if (mode === "race") {
    racers.forEach((p, i) => at(0, 240 * i, 1, 0, () => lane(p)));
    if (paused) {
      box(0, 0, 1280, 720, "#211a24bd");
      txt("INTERMISSION", 640, 284, 74, gold, ink, 9);
      button(320, 390, 200, 60, "Garage  Esc", back);
      button(540, 390, 200, 60, "Restart  R", () => {
        paused = false;
        begin();
      });
      button(760, 390, 200, 60, "Resume  +", select, red);
    }
  } else {
    c.drawImage(poster, 0, 0);
    if (mode === "menu") menu(ms / 1000);
    else if (mode === "test") tester(vals);
    else {
      title();
      txt(maps[map] + "   •   FINAL STANDINGS", 640, 244, 28);
      times.forEach((p, i) => {
        let y = 314 + i * 95;
        panel(235, y - 36, 810, 78, 18, ink);
        txt("#" + (i + 1), 304, y, 39, gold);
        kart(p.id, 440, y + 29, 0.68, 0, ms / 1000);
        txt("P" + (p.i + 1) + "    " + cars[p.id], 681, y, 31, paper);
        txt(p.finish ? p.finish.toFixed(2) + " s" : "DNF", 931, y, 30, gold);
      });
      button(252, 586, 235, 61, "Garage   Esc", back);
      button(512, 586, 235, 61, "Rematch   R", begin);
      button(772, 586, 254, 61, "Next race   +", select, red);
    }
  }
  mixer();
  if (!relay && (mode === "menu" || paused)) {
    let label = !sound ? "Sound off" : ready() ? "Sound on" : "Enable sound";
    button(
      1031,
      paused ? 486 : 646,
      201,
      36,
      label + "  [M]",
      () => {
        sound = !sound;
        if (sound) unlock();
      },
      gold,
      19,
    );
    buttons[buttons.length - 1].audioButton = true;
  }
  c.drawImage(grain, 0, 0);
  requestAnimationFrame(frame);
}
ctx.lineJoin = ctx.lineCap = "round";
requestAnimationFrame(frame);
