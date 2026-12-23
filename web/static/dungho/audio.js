// A swung eight-bar fiddle and plucked bass loop. Schedule ahead on the
// audio clock so frame rate and the number of flies don't change tempo.
let ctx,
  bus,
  beat = 0,
  next = 0,
  motor,
  volume
let muted = false
const notes = [
  64, 67, 69, 72, 71, 69, 67, 0, 64, 60, 62, 64, 67, 0, 0, 0, 65, 69, 72, 74, 72, 69, 65, 0, 64, 67, 69, 67,
  64, 60, 0, 0, 62, 66, 69, 72, 71, 69, 66, 62, 67, 71, 74, 76, 74, 71, 67, 0, 69, 72, 69, 65, 67, 71, 69, 62,
  64, 67, 62, 59, 60, 0, 0, 0,
]
const roots = [36, 36, 41, 36, 38, 43, 41, 36]
const hz = (n) => 440 * 2 ** ((n - 69) / 12)
function tone(freq, len, gain, type = 'sine', end = freq, time = ctx.currentTime) {
  const osc = ctx.createOscillator(),
    env = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, time)
  osc.frequency.exponentialRampToValueAtTime(end, time + len)
  env.gain.setValueAtTime(0.0001, time)
  env.gain.exponentialRampToValueAtTime(gain, time + 0.012)
  env.gain.exponentialRampToValueAtTime(0.0001, time + len)
  osc.connect(env).connect(bus)
  osc.start(time)
  osc.stop(time + len + 0.01)
}
function score() {
  if (ctx.state !== 'running') return
  next = Math.max(next, ctx.currentTime)
  while (next < ctx.currentTime + 0.15) {
    const root = roots[Math.floor(beat / 8)],
      note = notes[beat]
    if (note) {
      tone(hz(note), 0.31, 0.088, 'triangle', hz(note), next)
      tone(hz(note + 12), 0.14, 0.018, 'sine', hz(note + 12), next + 0.012)
    }
    if (beat % 4 === 0) tone(hz(root + (beat % 8 ? 7 : 0)), 0.47, 0.14, 'triangle', hz(root), next)
    if (beat % 4 === 2) {
      tone(hz(root + 19), 0.14, 0.035, 'square', hz(root + 19), next)
      tone(880, 0.055, 0.025, 'triangle', 420, next)
    }
    next += beat % 2 ? 0.11 : 0.172
    beat = (beat + 1) % notes.length
  }
}
export function wake() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.connect(ctx.destination)
    volume = ctx.createGain()
    volume.gain.value = 0
    motor = ctx.createOscillator()
    motor.type = 'triangle'
    motor.frequency.value = 108
    motor.connect(volume).connect(bus)
    motor.start()
    setInterval(score, 60)
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function toggle() {
  muted = !muted
  if (bus) bus.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015)
  return muted
}
export function hum(active) {
  if (!ctx) return
  volume.gain.setTargetAtTime(active ? 0.088 : 0, ctx.currentTime, 0.04)
  motor.frequency.setTargetAtTime(active ? 148 : 58, ctx.currentTime, 0.12)
}
export function play(event) {
  if (!ctx || muted) return
  const fx = {
    catch: [480, 0.13, 0.19, 'sine', 1350],
    scoop: [220, 0.19, 0.22, 'triangle', 49],
    zap: [1400, 0.18, 0.09, 'sawtooth', 95],
    cow: [164, 0.58, 0.19, 'triangle', 85],
    death: [330, 1.2, 0.22, 'sawtooth', 38],
    warning: [390, 0.32, 0.13, 'square', 270],
    click: [360, 0.09, 0.12, 'triangle', 530],
  }
  if (fx[event]) tone(...fx[event])
  if (event === 'cash' || event === 'buy')
    [60, 64, 67, 72].forEach((n, i) =>
      tone(hz(n), 0.36, 0.18, 'triangle', hz(n), ctx.currentTime + i * 0.083),
    )
}
export function background(hidden) {
  if (ctx) {
    if (hidden) ctx.suspend()
    else ctx.resume()
  }
}
