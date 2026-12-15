// Fully synthesized audio (WebAudio) — no asset files, nothing plays until the user acts.
let ctx = null, master = null
const state = { enabled: true, keyClicks: false, ambientGain: null, ambientNodes: [], timers: [], ambientVol: 0.35 }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

export function configureSound({ enabled, keyClicks }) {
  if (enabled !== undefined) { state.enabled = enabled; if (!enabled) stopAmbient() }
  if (keyClicks !== undefined) state.keyClicks = keyClicks
}

function tone(freq, dur, { type = 'sine', vol = 0.15, slide = 0, delay = 0 } = {}) {
  const c = ensure(); if (!c || !state.enabled) return
  const t = c.currentTime + delay
  const o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02)
}

export const sfx = {
  key: () => state.keyClicks && tone(1200 + Math.random() * 200, 0.03, { type: 'square', vol: 0.03 }),
  ok: () => tone(880, 0.06, { type: 'sine', vol: 0.05 }),
  error: () => tone(160, 0.14, { type: 'sawtooth', vol: 0.08, slide: -60 }),
  hit: () => { tone(220, 0.12, { type: 'square', vol: 0.09, slide: -120 }) },
  big: () => { tone(300, 0.25, { type: 'sawtooth', vol: 0.1, slide: 500 }); tone(600, 0.3, { type: 'triangle', vol: 0.08, delay: 0.05 }) },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.1, delay: i * 0.12 })),
  lose: () => [400, 330, 262].forEach((f, i) => tone(f, 0.3, { type: 'sine', vol: 0.1, delay: i * 0.18 })),
  levelUp: () => [523, 659, 784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.1, delay: i * 0.1 })),
  click: () => tone(660, 0.05, { type: 'sine', vol: 0.05 }),
}

// ───────── ambient soundscapes ─────────
function noiseBuffer(c, seconds = 4) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate), d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 + w * 0.15 }
  return buf
}
function noiseSrc(c) { const s = c.createBufferSource(); s.buffer = noiseBuffer(c); s.loop = true; return s }
function filtered(c, type, freq, q = 0.7, gain = 1) {
  const s = noiseSrc(c), f = c.createBiquadFilter(), g = c.createGain()
  f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain
  s.connect(f); f.connect(g); g.connect(state.ambientGain); s.start()
  state.ambientNodes.push(s)
  return { f, g }
}
function lfo(c, param, rate, depth) {
  const o = c.createOscillator(), g = c.createGain()
  o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start()
  state.ambientNodes.push(o)
}
function chirp(c) {
  const t = c.currentTime, base = 2200 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 3)
  for (let i = 0; i < n; i++) {
    const o = c.createOscillator(), g = c.createGain(), st = t + i * 0.11
    o.type = 'sine'; o.frequency.setValueAtTime(base, st); o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.3), st + 0.08)
    g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.05, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.09)
    o.connect(g); g.connect(state.ambientGain); o.start(st); o.stop(st + 0.1)
  }
}

export const AMBIENCES = {
  birds: 'Forest birds', waterfall: 'Waterfall', ocean: 'Ocean waves', rain: 'Rainfall',
  wind: 'Winter wind', gentle: 'Gentle nature ambience',
}
export const AMBIENT_FOR_ENV = { forest: 'birds', waterfall: 'waterfall', beach: 'ocean', rain: 'rain',
  winter: 'wind', cherry: 'gentle', autumn: 'gentle' }

export function stopAmbient() {
  state.timers.forEach(clearTimeout); state.timers = []
  state.ambientNodes.forEach(n => { try { n.stop() } catch {} ; try { n.disconnect() } catch {} })
  state.ambientNodes = []
  if (state.ambientGain) { try { state.ambientGain.disconnect() } catch {} ; state.ambientGain = null }
}

/** Must be called from a user gesture. Starts quietly; volume 0..1. */
export function playAmbient(kind, volume = 0.35) {
  const c = ensure(); if (!c || !state.enabled) return
  stopAmbient()
  state.ambientVol = volume
  state.ambientGain = c.createGain()
  state.ambientGain.gain.value = 0
  state.ambientGain.connect(master)
  state.ambientGain.gain.linearRampToValueAtTime(volume * 0.6, c.currentTime + 1.5)
  if (kind === 'rain') { filtered(c, 'highpass', 900, 0.5, 0.5); filtered(c, 'lowpass', 600, 0.5, 0.35) }
  else if (kind === 'waterfall') { filtered(c, 'bandpass', 1400, 0.4, 0.8); filtered(c, 'lowpass', 400, 0.5, 0.5) }
  else if (kind === 'ocean') { const n = filtered(c, 'lowpass', 700, 0.5, 0.7); lfo(c, n.g.gain, 0.1, 0.45); lfo(c, n.f.frequency, 0.1, 250) }
  else if (kind === 'wind') { const n = filtered(c, 'bandpass', 500, 0.8, 0.7); lfo(c, n.f.frequency, 0.07, 220); lfo(c, n.g.gain, 0.13, 0.3) }
  else if (kind === 'birds') {
    filtered(c, 'lowpass', 300, 0.5, 0.12)
    const loop = () => { if (!state.ambientGain) return; chirp(c); state.timers.push(setTimeout(loop, 1400 + Math.random() * 3600)) }
    loop()
  } else { // gentle: soft breeze + very occasional chirp
    const n = filtered(c, 'lowpass', 450, 0.6, 0.35); lfo(c, n.g.gain, 0.08, 0.15)
    const loop = () => { if (!state.ambientGain) return; if (Math.random() < 0.5) chirp(c); state.timers.push(setTimeout(loop, 5000 + Math.random() * 6000)) }
    state.timers.push(setTimeout(loop, 2500))
  }
}

export function setAmbientVolume(v) {
  state.ambientVol = v
  if (state.ambientGain && ctx) state.ambientGain.gain.setTargetAtTime(v * 0.6, ctx.currentTime, 0.1)
}
export const ambientPlaying = () => !!state.ambientGain
