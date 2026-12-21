import { useRef } from 'react'
import { useRaf, useKeys, clamp, rand } from './hooks'
import { MobileKeyOverlay } from '../components/TypingArea'
import { sfx } from '../lib/sound'
import { gameWord, makeWords } from '../lib/texts'
import { Fighter, Ship, Zombie, Shadow } from './art'

const WAVES = 5
const MODE = {
  ninja:  { name: 'Ninja', base: 62, spawn: 2.1, count: (w) => 6 + w * 3 },
  zombie: { name: 'Zombie', base: 38, spawn: 2.4, count: (w) => 6 + w * 3 },
  space:  { name: 'Space', base: 46, spawn: 2.0, count: (w) => 7 + w * 3 },
}
let uid = 1

function Label({ e, target }) {
  const w = e.word.length * 12.5 + 18, typed = e.typed || 0
  return (
    <g transform={`translate(${e.x} ${e.y - e.h})`}>
      <rect x={-w / 2} y={-26} width={w} height={26} rx="8" fill={e.special ? '#7a1fa0' : '#0f1a2e'} opacity=".92" stroke={target ? '#ffd93b' : 'rgba(255,255,255,.35)'} strokeWidth={target ? 3 : 1.5} />
      <text x={-w / 2 + 9} y={-7} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="19" xmlSpace="preserve">
        <tspan fill="#8fd07a">{e.word.slice(0, typed)}</tspan><tspan fill="#fff">{e.word.slice(typed)}</tspan>
      </text>
    </g>
  )
}

export default function SurvivalGame({ game, ai, stats, ctrl, end }) {
  const id = game.id, M = MODE[id]
  const S = useRef(null)
  if (!S.current) S.current = { lives: 5, wave: 1, spawned: 0, killedAll: false, enemies: [], target: null, spawnT: 1, score: 0, time: 0, fx: [], shake: 0, banner: { text: 'Wave 1', t: 1.5 }, trans: 0, combo: 0, endAt: null, cleared: 0, pushT: 0 }
  const s = S.current

  const spawn = () => {
    const w = s.wave; let word = '', tries = 0
    const used = new Set(s.enemies.map(e => e.word[0]))
    const special = id === 'space' && s.spawned > 0 && s.spawned % 8 === 0
    if (special) word = makeWords(3).slice(0, 18)
    else do { word = gameWord(w + 1) } while (used.has(word[0]) && ++tries < 10)
    const spd = (M.base + w * 5) * ai.speed * rand(0.9, 1.1) * (special ? 0.6 : 1)
    let e = { id: uid++, word, typed: 0, spd, special, h: 90, alive: true }
    if (id === 'ninja') { const left = Math.random() < 0.5; e = { ...e, side: left ? -1 : 1, x: left ? -30 : 930, y: 378 } }
    if (id === 'zombie') e = { ...e, x: 930 + rand(0, 30), y: 372 + rand(-10, 12), step: rand(0, 6), h: 112 }
    if (id === 'space') e = { ...e, x: rand(100, 800), y: -30, x0: 0, ph: rand(0, 6), h: special ? 60 : 44, bx: 0 }
    if (id === 'space') e.x0 = e.x
    s.enemies.push(e); s.spawned++
  }

  const kill = (e) => {
    e.alive = false; s.cleared++; s.combo++; s.score += e.word.length * 10 + s.combo * 5 + (e.special ? 150 : 0)
    s.fx.push({ t: 0, dur: 0.5, x: e.x, y: e.y - e.h / 2, type: id })
    if (e.special) { s.enemies.forEach(o => { if (o !== e) { o.alive = false; s.score += 20; s.fx.push({ t: 0, dur: 0.5, x: o.x, y: o.y - o.h / 2, type: id }) } }); s.banner = { text: 'MEGA BOMB!', t: 1 }; sfx.big() } else sfx.hit()
    s.target = null
  }

  const kb = useKeys((raw) => {
    if (ctrl.current.paused || s.endAt || s.trans > 0) return
    const ch = raw.toLowerCase()
    let t = s.target && s.target.alive ? s.target : null
    if (!t) {
      const c = s.enemies.filter(e => e.alive && e.word[0] === ch)
      if (c.length) { t = c.sort((a, b) => dist(a) - dist(b))[0]; s.target = t }
    }
    if (t && t.word[t.typed] === ch) {
      t.typed++; stats.ok(); sfx.key(); s.score += 2
      if (id === 'space') s.fx.push({ t: 0, dur: 0.18, type: 'laser', x: t.x, y: t.y })
      if (t.typed >= t.word.length) kill(t)
    } else {
      stats.bad(); sfx.error(); s.combo = 0; s.shake = 0.18
      if (id === 'zombie') { s.pushT = 0.25; s.enemies.forEach(e => { e.x -= 22 }) }
    }
  }, !ctrl.current.paused && !s.endAt)
  const px = id === 'zombie' ? 140 : 450, py = id === 'space' ? 380 : 380
  const dist = (e) => id === 'space' ? 420 - e.y : Math.abs(e.x - px)

  useRaf((dt) => {
    s.time += dt; s.shake = Math.max(0, s.shake - dt); s.pushT = Math.max(0, s.pushT - dt); s.trans = Math.max(0, s.trans - dt)
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null }
    s.fx.forEach(f => { f.t += dt }); s.fx = s.fx.filter(f => f.t < f.dur)
    if (s.endAt) { s.endAt.t -= dt; if (s.endAt.t <= 0) end(s.endAt.outcome, s.score + s.lives * 100); return }
    if (s.trans > 0) return
    // spawn
    s.spawnT -= dt
    if (s.spawnT <= 0 && s.spawned < M.count(s.wave)) { spawn(); s.spawnT = Math.max(0.8, M.spawn - s.wave * 0.2) / ai.speed * rand(0.8, 1.15) }
    // move
    for (const e of s.enemies) {
      if (!e.alive) continue
      if (id === 'ninja') { e.x += -e.side * e.spd * dt * 1.5; e.run = (e.run || 0) + dt * 14; if (Math.abs(e.x - px) < 42) { e.alive = false; hit() } }
      else if (id === 'zombie') { e.x -= e.spd * dt * 0.9; e.step += dt * 5; if (e.x < px + 34) { e.alive = false; hit() } }
      else { e.y += e.spd * dt * 0.8; e.x = e.x0 + Math.sin(s.time * 1.6 + e.ph) * 36; if (e.y > 350) { e.alive = false; hit() } }
    }
    if (s.target && !s.target.alive) s.target = null
    s.enemies = s.enemies.filter(e => e.alive)
    if (s.spawned >= M.count(s.wave) && s.enemies.length === 0) {
      if (s.wave >= WAVES) { s.endAt = { t: 1.2, outcome: 'win' }; s.banner = { text: 'All waves cleared!', t: 2 } }
      else { s.wave++; s.spawned = 0; s.trans = 2; s.banner = { text: `Wave ${s.wave}`, t: 1.8 }; s.score += 100 }
    }
  }, ctrl)

  function hit() {
    s.lives--; s.shake = 0.3; s.combo = 0; s.target = null; sfx.hit(); s.fx.push({ t: 0, dur: 0.4, type: 'hurt', x: px, y: py - 40 })
    if (s.lives <= 0) { s.lives = 0; s.endAt = { t: 1, outcome: 'lose' }; s.banner = { text: id === 'zombie' ? 'The horde got you…' : 'Defeated…', t: 2 } }
  }

  const shake = s.shake > 0 ? { transform: `translate(${rand(-4, 4)}px,${rand(-3, 3)}px)` } : undefined
  const tgt = s.target
  return (
    <div className="relative flex min-h-[520px] flex-col" onClick={() => kb.focus()}>
      <MobileKeyOverlay inputProps={kb.inputProps} focused={kb.focused} active={!ctrl.current.paused && !s.endAt} />
      <div className="z-10 flex items-center justify-between p-3 font-display font-extrabold text-white drop-shadow sm:p-4">
        <div className="text-lg">{Array.from({ length: 5 }).map((_, i) => <span key={i} className={i < s.lives ? 'text-rose-400' : 'text-white/25'}>♥</span>)}</div>
        <div className="text-sm">Wave {s.wave}/{WAVES} · Score {s.score}{s.combo > 2 ? ` · x${s.combo}` : ''}</div>
        <div className="text-sm opacity-80">{ai.label.replace(' AI', '')} pace</div>
      </div>
      <div className="relative flex-1" style={shake}>
        <svg viewBox="0 0 900 420" className="block w-full" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Game scene">
          {id === 'ninja' && <><circle cx="450" cy="110" r="70" fill="#fff6c8" opacity=".85" /><path d="M0 340 L120 230 L240 320 L380 200 L520 330 L680 220 L820 320 L900 270 L900 420 L0 420Z" fill="#17194a" opacity=".8" /><rect y="380" width="900" height="40" fill="#0b0c24" /></>}
          {id === 'zombie' && <><circle cx="700" cy="90" r="56" fill="#e8f0c0" opacity=".6" />{[80, 260, 420, 600, 780].map((x, i) => <g key={i} opacity=".85"><rect x={x} y={230 - (i % 2) * 20} width="14" height={150 + (i % 2) * 20} fill="#1a2412" /><path d={`M${x - 36} 240 L${x + 7} ${130 - (i % 2) * 20} L${x + 50} 240Z`} fill="#1f2c16" /></g>)}<rect y="385" width="900" height="40" fill="#10180c" /></>}
          {id === 'space' && <>{Array.from({ length: 50 }).map((_, i) => <circle key={i} cx={(i * 131) % 900} cy={(i * 71 + s.time * (10 + (i % 4) * 10)) % 420} r={i % 3 ? 1.2 : 2} fill="#fff" opacity=".8" />)}<circle cx="780" cy="90" r="46" fill="#3a5ab0" opacity=".7" /><circle cx="766" cy="80" r="46" fill="#02040f" opacity=".35" /></>}
          {id === 'ninja' && <Fighter x={px - 55} y={248 - 12} s={0.55} suit="#14122a" hair="#111" headband="#ff4d6d" trim="#6a5fd8" sword pose={tgt ? 'attack' : 'idle'} />}
          {id === 'zombie' && <Fighter x={px - 55} y={248 - 12} s={0.55} suit="#d9473f" hair="#3a2d3f" headband="#fff" pose={tgt ? 'attack' : 'idle'} />}
          {id === 'space' && <Ship x={px} y={py - 6} s={1.1} fire={s.fx.some(f => f.type === 'laser')} />}
          {s.enemies.map(e => {
            const isT = tgt === e
            return <g key={e.id}>
              {id === 'ninja' && <Shadow x={e.x} y={e.y} s={1.05} flip={e.side === 1} run={e.run} />}
              {id === 'zombie' && <Zombie x={e.x} y={e.y} s={1.1} step={e.step} />}
              {id === 'space' && <Ship x={e.x} y={e.y} s={e.special ? 1.5 : 1} enemy boss={e.special} />}
              <Label e={e} target={isT} />
            </g>
          })}
          {tgt && id === 'space' && <line x1={px} y1={py - 40} x2={tgt.x} y2={tgt.y} stroke="#6cc5f0" strokeWidth="2" strokeDasharray="4 6" opacity=".6" />}
          {s.fx.map((f, i) => { const p = f.t / f.dur
            if (f.type === 'laser') return <line key={i} x1={px} y1={py - 40} x2={f.x} y2={f.y} stroke="#9ff0ff" strokeWidth="5" strokeLinecap="round" opacity={1 - p} />
            if (f.type === 'hurt') return <circle key={i} cx={f.x} cy={f.y} r={30 + p * 60} fill="none" stroke="#ff6a88" strokeWidth="8" opacity={1 - p} />
            if (f.type === 'ninja') return <path key={i} d={`M${f.x - 50} ${f.y - 40} L${f.x + 50} ${f.y + 40}`} stroke="#fff" strokeWidth={14 * (1 - p)} strokeLinecap="round" opacity={1 - p} />
            return <g key={i} opacity={1 - p}><circle cx={f.x} cy={f.y} r={14 + p * 50} fill={id === 'zombie' ? '#8fd07a' : '#ffbf6b'} opacity=".7" /><circle cx={f.x} cy={f.y} r={8 + p * 22} fill="#fff" /></g> })}
        </svg>
        {s.banner && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-3xl font-extrabold text-white shadow-glow">{s.banner.text}</div></div>}
      </div>
      <div className="z-10 m-3 rounded-2xl bg-ink-900/85 p-3 text-center text-sm text-white/70 backdrop-blur sm:m-4">
        {tgt ? <>Locked on <b className="font-mono text-sun-300">{tgt.word}</b> — keep typing</> : 'Type the first letter of any word to lock on. No clicking needed.'}
      </div>
    </div>
  )
}
