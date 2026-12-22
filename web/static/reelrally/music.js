// Original eight-bar heads. A second chorus trades the lead with the rhythm section.
// Each row contains tempo, tonic, swing, chord roots, melody and lead timbre.
const scores = [
  [
    148,
    58,
    0.64,
    [0, 5, 0, 7, 0, 5, 7, 0],
    [
      0,
      4,
      7,
      9,
      12,
      null,
      9,
      7,
      5,
      9,
      12,
      14,
      12,
      null,
      9,
      5,
      4,
      7,
      12,
      16,
      14,
      12,
      9,
      7,
      11,
      null,
      9,
      7,
      5,
      4,
      2,
      null,
    ],
    "reed",
  ],
  [
    115,
    55,
    0.56,
    [0, 0, 5, 0, 9, 2, 7, 0],
    [
      7,
      null,
      7,
      9,
      10,
      9,
      7,
      3,
      0,
      null,
      3,
      4,
      7,
      null,
      null,
      4,
      5,
      9,
      12,
      null,
      9,
      7,
      5,
      2,
      4,
      null,
      7,
      4,
      0,
      null,
      null,
      null,
    ],
    "pluck",
  ],
  [
    132,
    62,
    0.5,
    [0, 9, 5, 7, 4, 9, 2, 7],
    [
      12,
      16,
      19,
      null,
      16,
      14,
      12,
      7,
      9,
      12,
      16,
      null,
      12,
      9,
      7,
      4,
      5,
      9,
      12,
      17,
      16,
      null,
      12,
      9,
      11,
      14,
      17,
      14,
      11,
      null,
      7,
      null,
    ],
    "bells",
  ],
  [
    126,
    57,
    0.66,
    [0, 5, 0, 7, 8, 5, 7, 0],
    [
      0,
      null,
      3,
      7,
      12,
      10,
      7,
      null,
      8,
      7,
      5,
      null,
      3,
      5,
      7,
      8,
      7,
      3,
      0,
      null,
      7,
      10,
      12,
      15,
      14,
      10,
      7,
      5,
      2,
      null,
      -1,
      null,
    ],
    "wood",
  ],
  [
    169,
    60,
    0.57,
    [0, 7, 0, 5, 2, 7, 5, 0],
    [
      12,
      11,
      12,
      7,
      4,
      7,
      9,
      10,
      11,
      14,
      12,
      11,
      9,
      7,
      5,
      2,
      4,
      7,
      12,
      null,
      16,
      15,
      16,
      12,
      17,
      16,
      14,
      12,
      9,
      7,
      5,
      4,
    ],
    "organ",
  ],
  // Garage theme. A stop-time pickup, two horn calls and a descending turnaround.
  [
    136,
    60,
    0.65,
    [0, 0, 5, 7, 0, 9, 2, 7],
    [
      7,
      null,
      4,
      7,
      12,
      null,
      12,
      14,
      15,
      16,
      null,
      12,
      9,
      7,
      4,
      null,
      5,
      9,
      12,
      null,
      14,
      12,
      9,
      5,
      7,
      null,
      11,
      14,
      17,
      14,
      11,
      7,
    ],
    "reed",
  ],
];
const garageTheme = scores.length - 1;
let audio,
  master,
  band,
  noise,
  voices = [],
  waves = {},
  nextBeat = 0,
  beat = 0,
  song = -1,
  mutedUntil = {};
function unlock() {
  if (relay || !sound) return;
  try {
    if (!audio) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      audio = new A();
      master = audio.createGain();
      let compressor = audio.createDynamicsCompressor();
      master.connect(compressor);
      compressor.connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      let data = noise.getChannelData(0);
      for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
      for (let [key, a] of Object.entries({
        reed: [1, 0.12, 0.46, 0.07, 0.18],
        pluck: [1, 0.55, 0.32, 0.25],
        bells: [1, 0.04, 0.16, 0, 0.14],
        wood: [1, 0.33, 0.04],
        organ: [1, 0.7, 0.16, 0.38],
        motor: [1, 0.35, 0.6, 0.2, 0.26, 0.12, 0.09],
      }))
        waves[key] = audio.createPeriodicWave(
          new Float32Array(a.length + 1),
          Float32Array.from([0, ...a]),
        );
      for (let i = 0; i < 3; i++) {
        let o = audio.createOscillator(),
          g = audio.createGain();
        o.setPeriodicWave(waves.motor);
        g.gain.value = 0;
        o.connect(g);
        g.connect(master);
        o.start();
        voices.push({ o, g });
      }
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    sound = false;
  }
}
function ready() {
  return audio && sound && audio.state === "running";
}
function note(at, hz, len, vol, type = "triangle", end = hz, bus = master) {
  let g = audio.createGain(),
    o;
  if (type === "noise") {
    o = audio.createBufferSource();
    o.buffer = noise;
    let f = audio.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = hz;
    o.connect(f);
    f.connect(g);
  } else {
    o = audio.createOscillator();
    if (waves[type]) o.setPeriodicWave(waves[type]);
    else o.type = type;
    o.frequency.setValueAtTime(hz, at);
    o.frequency.exponentialRampToValueAtTime(end, at + len);
    o.connect(g);
  }
  g.connect(bus);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.start(at);
  o.stop(at + len + 0.01);
}
function beep(hz, d) {
  if (ready()) note(audio.currentTime, hz, d, 0.13);
}
function fx(name) {
  if (!ready()) return;
  let t = audio.currentTime;
  if (t < (mutedUntil[name] || 0)) return;
  mutedUntil[name] = t + 0.085;
  const glide = (a, b, d, type = "triangle", vol = 0.16, delay = 0) =>
    note(t + delay, a, d, vol, type, b);
  const run = (...pitches) =>
    pitches.forEach((hz, i) => glide(hz, hz, 0.22, "bells", 0.13, i * 0.067));
  switch (name) {
    case "jump":
      glide(220, 760, 0.24);
      break;
    case "land":
      glide(119, 46, 0.15, "wood", 0.14);
      break;
    case "crash":
      glide(4300, 100, 0.44, "noise", 0.38);
      glide(147, 34, 0.54, "reed", 0.25);
      glide(810, 212, 0.39, "organ", 0.16, 0.07);
      break;
    case "splash":
      glide(2700, 300, 0.68, "noise", 0.33);
      run(345, 233, 160);
      break;
    case "fall":
      glide(925, 82, 0.63);
      break;
    case "bonk":
      glide(820, 110, 0.22, "wood", 0.3);
      break;
    case "pickup":
      run(659, 988);
      break;
    case "boost":
      glide(1750, 400, 0.38, "noise", 0.15);
      glide(132, 646, 0.48, "motor");
      break;
    case "shield":
      run(330, 494, 659, 988, 1318);
      break;
    case "pie":
      glide(820, 90, 0.24, "pluck");
      break;
    case "fuse":
      glide(5000, 400, 0.7, "noise");
      run(330, 277);
      break;
    case "spring":
      glide(122, 875, 0.5, "reed");
      break;
    case "wind":
      glide(3700, 900, 0.72, "noise");
      glide(245, 1540, 0.61, "wood");
      break;
    case "tow":
      glide(660, 195, 0.21);
      glide(195, 880, 0.32, "triangle", 0.14, 0.18);
      break;
    case "loop":
      glide(192, 960, 0.65, "sine");
      glide(960, 192, 0.45, "sine", 0.13, 0.55);
      break;
    case "flip":
      run(523, 659, 784, 1046);
      break;
    case "finish":
      run(392, 523, 659, 784, 659, 784, 1047);
      break;
  }
}
function playBeat(t, n) {
  const [bpm, key, swing, roots, melody, timbre] = scores[song],
    d = 60 / bpm;
  let bar = floor(n / 4) % 8,
    k = n % 4,
    minor = song === 3,
    root = roots[bar],
    answer = bar >= 4;
  const hz = (m) => 440 * 2 ** ((key + m - 69) / 12);
  const play = (m, time, len, vol, type) =>
    note(time, hz(m), len, vol, type, hz(m), band);
  const third =
    (minor && [0, 5].includes(root)) || (!minor && [2, 4, 9].includes(root))
      ? 3
      : 4;
  play(root - 24 + [0, third, 7, 5][k], t, d * 1.32, 0.19, "wood");
  for (let m of [third, 7, 10])
    play(
      root + m - 12,
      t + d * (song === 1 ? 0.5 : swing),
      d * 0.45,
      0.044,
      "pluck",
    );
  for (let j = 0; j < 2; j++) {
    let i = (n * 2 + j) % 32,
      m = melody[i];
    if (m === null) continue;
    if (answer)
      m = roots[bar] + [0, third, 7, 12, 10, 7, third, 0][(i + bar) % 8];
    if (n % 64 >= 32 && i % 4 === 1) continue;
    play(
      m,
      t + (j ? swing * d : 0),
      d * (timbre === "bells" ? 1.8 : j ? 0.55 : 0.88),
      0.105,
      n % 64 >= 32 ? "wood" : timbre,
    );
  }
  if (k % 2) note(t, 2900, 0.14, 0.068, "noise", 100, band);
  else note(t, 115, 0.2, 0.16, "sine", 48, band);
  note(t + swing * d, 8100, 0.065, 0.027, "noise", 100, band);
  return d;
}
function mixer() {
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime,
    active = sound && mode === "race" && !paused;
  master.gain.setTargetAtTime(sound ? 0.7 : 0, t, 0.02);
  voices.forEach(({ o, g }, i) => {
    let p = active && racers[i],
      rpm = p ? p.v / 716 : 0;
    o.frequency.setTargetAtTime(
      39 + i * 4 + rpm * 83 + (p && p.air ? 19 : 0) + sin(t * 21 + i) * 1.6,
      t,
      0.06,
    );
    g.gain.setTargetAtTime(
      p && !p.finish && !p.stun ? 0.009 + rpm * 0.035 : 0,
      t,
      0.05,
    );
  });
  let current =
    sound && mode === "menu" ? garageTheme : active && clock >= 0 ? map : -1;
  if (song !== current) {
    if (band) band.disconnect();
    song = current;
    beat = 0;
    nextBeat = t + 0.015;
    if (song >= 0) {
      band = audio.createGain();
      band.gain.value = song === garageTheme ? 0.56 : 0.7;
      band.connect(master);
    }
  }
  if (song < 0) return;
  if (nextBeat < t - 0.2) nextBeat = t;
  while (nextBeat < t + 0.18) nextBeat += playBeat(nextBeat, beat++);
}
