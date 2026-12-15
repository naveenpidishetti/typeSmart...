import { useCallback, useRef, useState } from 'react'
import { useRaf, clamp } from './hooks'
import { useTypingEngine } from '../lib/useTypingEngine'
import TypingArea from '../components/TypingArea'
import { sfx } from '../lib/sound'
import { makeSentences, makeWords } from '../lib/texts'
import { Runner } from './art'

const FLOORS = 10
const textFor = (f) => f <= 2 ? makeWords(4 + f) : f <= 6 ? makeSentences(1) : makeSentences(2).slice(0, 60 + f * 10)

export default function TowerGame({ ai, stats, ctrl, end }) {
  const S = useRef(null)
  const limitFor = (t) => t.length / (ai.wpm * 5 / 60) * 1.35 + 4
  if (!S.current) { const t = textFor(1); S.current = { f: 1, lives: 3, score: 0, t: 0, lim: limitFor(t), first: t, camY: 0, py: 0, banner: { text: 'Floor 1', t: 1.2 }, endAt: null, shake: 0 } }
  const s = S.current
  const [text, setText] = useState(s.first)

  const fresh = useCallback((f) => { const t = textFor(f); s.lim = limitFor(t); s.t = 0; setText(t) }, [s, ai]) // eslint-disable-line
  const onComplete = useCallback(() => {
    s.score += 100 * s.f + Math.round((s.lim - s.t) * 15); sfx.big()
    if (s.f >= FLOORS) { s.endAt = { t: 1.2, outcome: 'win' }; s.banner = { text: 'You reached the top!', t: 3 }; return }
    s.f++; s.banner = { text: `Floor ${s.f}`, t: 1.2 }; fresh(s.f)
  }, [s, fresh])
  const onKey = useCallback(({ ok }) => { ok ? (stats.ok(), sfx.key()) : (stats.bad(), sfx.error(), s.shake = 0.12) }, [stats, s])
  const engine = useTypingEngine({ text, active: !ctrl.current.paused && !s.endAt, onComplete, onKey })

  useRaf((dt) => {
    s.shake = Math.max(0, s.shake - dt)
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null }
    if (s.endAt) { s.endAt.t -= dt; if (s.endAt.t <= 0) end(s.endAt.outcome, s.score + s.lives * 200); return }
    s.t += dt
    const targetY = (s.f - 1) + (engine.pos / Math.max(1, text.length)) * 0.85
    s.py += (targetY - s.py) * Math.min(1, dt * 4)
    if (s.t >= s.lim) {
      s.lives--; sfx.hit(); s.shake = 0.4
      if (s.lives <= 0) { s.endAt = { t: 1, outcome: 'lose' }; s.banner = { text: 'You fell…', t: 2 }; return }
      s.f = Math.max(1, s.f - 1); s.banner = { text: `Fell to floor ${s.f}`, t: 1.4 }; fresh(s.f)
    }
  }, ctrl)

  const FH = 110, camY = s.py * FH
  const pct = clamp(1 - s.t / s.lim, 0, 1)
  return (
    <div className="flex min-h-[520px] flex-col">
      <div className="z-10 flex items-center justify-between p-3 font-display font-extrabold text-ink-900 sm:p-4"><div className="text-xl">Floor {s.f}/{FLOORS}</div><div className="text-sm">Score {s.score}</div><div>{Array.from({ length: 3 }).map((_, i) => <span key={i} className={i < s.lives ? 'text-rose-500' : 'opacity-25'}>♥</span>)}</div></div>
      <div className="relative flex-1 overflow-hidden" style={s.shake > 0 ? { transform: `translateX(${(Math.random() - .5) * 6}px)` } : undefined}>
        <svg viewBox="0 0 900 360" className="block h-full min-h-[300px] w-full" preserveAspectRatio="xMidYMid slice">
          <g transform={`translate(0 ${camY})`}>
            {[120, 520, 760].map((x, i) => <ellipse key={i} cx={x} cy={-300 - i * 250} rx="90" ry="28" fill="#fff" opacity=".8" />)}
            <rect x="300" y={-FH * FLOORS + 340} width="300" height={FH * FLOORS + 400} fill="#8d7bd8" stroke="#3a2a7a" strokeWidth="4" />
            {Array.from({ length: FLOORS + 1 }).map((_, i) => { const y = 340 - i * FH; return <g key={i}><rect x="300" y={y} width="300" height="6" fill="#3a2a7a" />{i < FLOORS && <><rect x="340" y={y - 70} width="46" height="52" rx="6" fill="#ffe9a8" stroke="#3a2a7a" strokeWidth="3" /><rect x="514" y={y - 70} width="46" height="52" rx="6" fill="#ffe9a8" stroke="#3a2a7a" strokeWidth="3" /><text x="450" y={y - 36} textAnchor="middle" fontSize="26" fontWeight="800" fill="#fff" opacity=".55">{i + 1}</text></>}</g> })}
            <path d={`M290 ${340 - FLOORS * FH} L450 ${340 - FLOORS * FH - 90} L610 ${340 - FLOORS * FH}Z`} fill="#ff7aa6" stroke="#3a2a7a" strokeWidth="4" /><circle cx="450" cy={340 - FLOORS * FH - 106} r="10" fill="#ffd93b" />
            <rect x="0" y="340" width="900" height="400" fill="#6cb04e" />
            <Runner x={450} y={340 - s.py * FH - 6} s={0.85} pose={engine.started ? 'jump' : 'run'} t={s.t} color="#ff9fc0" />
          </g>
        </svg>
        {s.banner && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-3xl font-extrabold text-white shadow-glow">{s.banner.text}</div></div>}
      </div>
      <div className="z-10 m-3 rounded-2xl bg-ink-900/90 p-4 backdrop-blur sm:m-4"><div className="mb-2 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: pct * 100 + '%', background: pct < 0.25 ? '#ff4d6d' : '#8fd07a' }} /></div>
        <div className="max-h-28 overflow-y-auto"><TypingArea text={text} engine={engine} size="text-xl sm:text-2xl" /></div></div>
    </div>
  )
}
