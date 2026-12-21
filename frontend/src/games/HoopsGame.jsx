import { useRef } from 'react'
import { useRaf, useKeys, clamp, rand } from './hooks'
import { MobileKeyOverlay } from '../components/TypingArea'
import { sfx } from '../lib/sound'
import { GAME_WORDS, pick } from '../lib/texts'
import { Runner } from './art'

const TIME = 75
const newWord = (prev) => { let w; do { w = pick(GAME_WORDS.filter(x => x.length >= 4 && x.length <= 8)) } while (w === prev); return w }

export default function HoopsGame({ ai, stats, ctrl, end }) {
  const S = useRef(null)
  if (!S.current) S.current = { word: newWord(), typed: 0, errs: 0, wStart: null, score: 0, rival: 0, rivalT: 0, streak: 0, best: 0, time: 0, ball: null, fx: [], endAt: null, shake: 0, made: 0, shots: 0, banner: { text: 'Tip-off!', t: 1.1 } }
  const s = S.current

  const kb = useKeys((raw) => {
    if (ctrl.current.paused || s.endAt) return
    const ch = raw.toLowerCase()
    if (s.wStart === null) s.wStart = s.time
    if (s.word[s.typed] === ch) {
      s.typed++; stats.ok(); sfx.key()
      if (s.typed >= s.word.length) shoot()
    } else { stats.bad(); sfx.error(); s.errs++; s.shake = 0.12 }
  }, !ctrl.current.paused && !s.endAt)

  function shoot() {
    const secs = Math.max(0.3, s.time - s.wStart), cps = s.word.length / secs
    const quality = clamp(0.97 - s.errs * 0.25 + Math.min(0.1, (cps - 3) * 0.03) + Math.min(0.1, s.streak * 0.02), 0.1, 1)
    const three = s.word.length >= 6
    const make = Math.random() < quality
    s.shots++; s.ball = { t: 0, make, three }
    s.fx.push({ t: 0, text: make ? (s.errs === 0 && cps > 4 ? 'SWISH!' : 'Nice!') : 'Miss', ok: make })
    if (make) { s.made++; s.streak++; s.best = Math.max(s.best, s.streak); const pts = (three ? 3 : 2) + (s.streak >= 3 ? 1 : 0); s.score += pts; sfx.big() } else { s.streak = 0; sfx.hit() }
    s.word = newWord(s.word); s.typed = 0; s.errs = 0; s.wStart = null
  }

  useRaf((dt) => {
    s.time += dt; s.shake = Math.max(0, s.shake - dt)
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null }
    s.fx.forEach(f => { f.t += dt }); s.fx = s.fx.filter(f => f.t < 1)
    if (s.ball) { s.ball.t += dt / 0.8; if (s.ball.t >= 1) s.ball = null }
    if (s.endAt) { s.endAt.t -= dt; if (s.endAt.t <= 0) end(s.endAt.outcome, s.score * 20 + s.best * 10); return }
    // rival team: shoots at AI typing speed, makes shots at its accuracy
    s.rivalT += dt
    const per = 7 / (ai.wpm * 5 / 60)
    if (s.rivalT >= per) { s.rivalT = 0; if (Math.random() < ai.acc * 0.85) s.rival += Math.random() < 0.35 ? 3 : 2 }
    if (s.time >= TIME) { const win = s.score > s.rival; s.endAt = { t: 1.2, outcome: win ? 'win' : 'lose' }; s.banner = { text: win ? 'You win!' : s.score === s.rival ? 'Tie — rival edges it' : 'Final buzzer', t: 3 } }
  }, ctrl)

  const b = s.ball
  let bx = 235, by = 288, bs = 1
  if (b) { const t = b.t; bx = 235 + (700 - 235) * t; by = 288 + (130 - 288) * t - Math.sin(Math.PI * t) * 170 + (b.make ? 0 : (t > 0.85 ? -(t - 0.85) * 160 : 0)); if (!b.make && t > 0.85) bx += (t - 0.85) * 160 }
  else { by = 330 + Math.abs(Math.sin(s.time * 7)) * -50; bx = 250 }
  return (
    <div className="relative flex min-h-[520px] flex-col" onClick={() => kb.focus()}>
      <MobileKeyOverlay inputProps={kb.inputProps} focused={kb.focused} active={!ctrl.current.paused && !s.endAt} />
      <div className="z-10 flex items-center justify-between p-3 font-display font-extrabold text-white drop-shadow sm:p-4"><div className="text-xl">You {s.score}</div><div className="text-sm">⏱ {Math.max(0, Math.ceil(TIME - s.time))}s {s.streak > 1 && <span className="text-sun-300">· 🔥 {s.streak}</span>}</div><div className="text-xl">{s.rival} Rival</div></div>
      <div className="relative flex-1" style={s.shake > 0 ? { transform: `translateX(${rand(-3, 3)}px)` } : undefined}>
        <svg viewBox="0 0 900 420" className="block w-full" preserveAspectRatio="xMidYMax meet">
          <rect y="0" width="900" height="300" fill="#2a1f55" />{Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={30 + i * 65} cy={40 + (i % 3) * 30} r="7" fill="#ffd93b" opacity=".5" className="twinkle" style={{ '--d': 1 + (i % 4) + 's' }} />)}
          <rect y="300" width="900" height="120" fill="#c98a4b" /><path d="M0 300 H900" stroke="#fff" strokeWidth="4" opacity=".7" /><circle cx="900" cy="360" r="120" fill="none" stroke="#fff" strokeWidth="4" opacity=".4" />
          <rect x="800" y="110" width="10" height="190" fill="#4a4a6a" /><rect x="740" y="60" width="90" height="70" rx="6" fill="#fff" stroke="#1b1530" strokeWidth="4" /><rect x="766" y="92" width="38" height="28" fill="none" stroke="#ff5c5c" strokeWidth="4" />
          <ellipse cx="716" cy="134" rx="30" ry="7" fill="none" stroke="#ff7a3a" strokeWidth="6" />
          <path d="M690 136 L700 176 M742 136 L732 176 M716 142 L716 180" stroke="#fff" strokeWidth="2" opacity=".8" />
          <Runner x={190} y={338} s={1.05} pose={b && b.t < 0.2 ? 'jump' : 'run'} t={s.time * 0.1} color="#ff9f4a" />
          <circle cx={bx} cy={by} r="16" fill="#ff8a3a" stroke="#1b1530" strokeWidth="3" /><path d={`M${bx - 16} ${by} H${bx + 16} M${bx} ${by - 16} V${by + 16}`} stroke="#1b1530" strokeWidth="2" />
          {s.fx.map((f, i) => <text key={i} x="700" y={90 - f.t * 40} textAnchor="middle" fontFamily="Baloo 2" fontWeight="800" fontSize="34" fill={f.ok ? '#ffd93b' : '#ff8aa0'} stroke="#1b1530" strokeWidth="6" paintOrder="stroke" opacity={1 - f.t}>{f.text}</text>)}
        </svg>
        {s.banner && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-3xl font-extrabold text-white shadow-glow">{s.banner.text}</div></div>}
      </div>
      <div className="z-10 m-3 rounded-2xl bg-ink-900/85 p-4 text-center backdrop-blur sm:m-4">
        <div className="font-mono text-4xl font-bold tracking-widest">{s.word.split('').map((c, i) => <span key={i} className={i < s.typed ? 'text-leaf-400' : 'text-white/80'}>{c}</span>)}</div>
        <div className="mt-1 text-xs text-white/50">{s.word.length >= 6 ? '3-pointer' : '2-pointer'} · {s.made}/{s.shots} made · clean typing = better shot</div>
      </div>
    </div>
  )
}
