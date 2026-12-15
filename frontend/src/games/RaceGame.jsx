import { useCallback, useRef, useState } from 'react'
import { useRaf, clamp, lerp, rand } from './hooks'
import { useTypingEngine } from '../lib/useTypingEngine'
import TypingArea from '../components/TypingArea'
import { sfx } from '../lib/sound'
import { makeSentences } from '../lib/texts'
import { Car } from './art'

const TRACK = 2600
const LANES = [250, 310, 370]

export default function RaceGame({ ai, stats, ctrl, end }) {
  const S = useRef(null)
  if (!S.current) S.current = { d: 0, v: 0, nitro: 0, keys: [], time: 0, shake: 0, flash: 0, cars: [{ name: 'Raven', d: 0, c: '#ff5c8d', k: 1 }, { name: 'Blaze', d: 0, c: '#ffbf6b', k: 0.82 }], place: 1, finished: null, endAt: null, countdown: 3.2, banner: null, lines: 0 }
  const s = S.current
  const [text, setText] = useState(() => makeSentences(1))

  const onKey = useCallback(({ ok }) => {
    if (s.countdown > 0) return
    if (ok) { stats.ok(); sfx.key(); s.keys.push(s.time) } else { stats.bad(); sfx.error(); s.v *= 0.72; s.shake = 0.15 }
  }, [stats, s])
  const onComplete = useCallback(() => { s.nitro = 3; s.lines++; s.banner = { t: 1.2, text: 'NITRO!' }; sfx.big(); setText(makeSentences(1)) }, [s])
  const engine = useTypingEngine({ text, active: !ctrl.current.paused && !s.endAt && s.countdown <= 0, onComplete, onKey })

  useRaf((dt) => {
    s.time += dt; s.shake = Math.max(0, s.shake - dt); s.nitro = Math.max(0, s.nitro - dt)
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null }
    if (s.endAt) { s.endAt.t -= dt; if (s.endAt.t <= 0) end(s.endAt.outcome, Math.round((4 - s.finished.place) * 600 + (TRACK / Math.max(1, s.finished.time)) * 40)); return }
    if (s.countdown > 0) { s.countdown -= dt; return }
    s.keys = s.keys.filter(t => s.time - t < 2)
    const cps = s.keys.length / 2
    const target = (28 + cps * 20) * (s.nitro > 0 ? 1.45 : 1)
    s.v = lerp(s.v, target, Math.min(1, dt * 2.2))
    if (!s.finished) s.d += s.v * dt
    // rival racers type at AI speed with occasional stumbles
    for (const c of s.cars) {
      c.v = (28 + (ai.wpm * 5 / 60) * 20 * c.k) * (Math.random() < 0.02 * (1 - ai.acc) * 20 ? 0.6 : 1) * (1 + Math.sin(s.time * 0.8 + c.k * 9) * 0.04)
      if (c.d < TRACK) { c.d += c.v * dt; if (c.d >= TRACK && !c.t) c.t = s.time }
    }
    if (!s.finished && s.d >= TRACK) {
      const ahead = s.cars.filter(c => c.t).length
      s.finished = { place: ahead + 1, time: s.time }
      s.banner = { t: 3, text: ahead === 0 ? '1st place!' : `Finished ${ahead + 1}${ahead === 1 ? 'nd' : 'rd'}` }
      s.endAt = { t: 1.6, outcome: ahead === 0 ? 'win' : 'lose' }
    }
    const rank = 1 + s.cars.filter(c => c.d > s.d).length; s.place = rank
  }, ctrl)

  const scroll = s.d * 6
  const carX = (d) => clamp(300 + (d - s.d) * 3.2, 40, 860)
  return (
    <div className="flex min-h-[520px] flex-col">
      <div className="z-10 flex items-center justify-between p-3 font-display font-extrabold text-white drop-shadow sm:p-4"><div className="text-xl">{['1st', '2nd', '3rd'][s.place - 1]}</div><div className="text-sm">{Math.round(80 + s.v * 0.9)} km/h · {Math.round(clamp(s.d / TRACK, 0, 1) * 100)}%</div><div className={`text-sm ${s.nitro > 0 ? 'animate-pulse text-sun-300' : 'opacity-60'}`}>{s.nitro > 0 ? 'NITRO' : 'finish a line = nitro'}</div></div>
      <div className="relative flex-1" style={s.shake > 0 ? { transform: `translate(${rand(-3, 3)}px,${rand(-2, 2)}px)` } : undefined}>
        <svg viewBox="0 0 900 420" className="block w-full" preserveAspectRatio="xMidYMax meet">
          <defs><linearGradient id="rc-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2a55" /><stop offset="1" stopColor="#14142e" /></linearGradient></defs>
          {[0, 1].map(k => <g key={k} opacity={0.5 + k * 0.25} transform={`translate(${-((scroll * (0.12 + k * 0.18)) % 300)} 0)`}>{Array.from({ length: 8 }).map((_, i) => <rect key={i} x={i * 150 + k * 60} y={180 - ((i * 37 + k * 20) % 90) - k * 20} width={60 + (i % 3) * 25} height={220} fill={k ? '#3a1a7a' : '#2b1566'} />)}</g>)}
          {Array.from({ length: 40 }).map((_, i) => <rect key={i} x={((i * 70 - scroll * 0.2) % 2800 + 2800) % 2800 - 100} y={150 + (i * 29) % 140} width="6" height="6" fill={i % 2 ? '#35e0ff' : '#ff5c8d'} opacity=".7" />)}
          <rect y="226" width="900" height="194" fill="url(#rc-r)" /><rect y="222" width="900" height="6" fill="#ff5c8d" /><rect y="414" width="900" height="6" fill="#35e0ff" />
          {[0, 1].map(l => Array.from({ length: 16 }).map((_, i) => <rect key={l + '-' + i} x={((i * 120 - scroll) % 1920 + 1920) % 1920 - 100} y={278 + l * 60} width="60" height="5" rx="2" fill="#fff" opacity=".5" />))}
          {s.nitro > 0 && Array.from({ length: 10 }).map((_, i) => <line key={i} x1={((i * 140 - scroll * 3) % 1400 + 1400) % 1400} y1={236 + (i * 53) % 170} x2={((i * 140 - scroll * 3) % 1400 + 1400) % 1400 + 90} y2={236 + (i * 53) % 170} stroke="#fff" strokeWidth="2" opacity=".5" />)}
          {s.cars.map((c, i) => <g key={c.name} transform={`translate(0 0)`}><g transform={`translate(${carX(c.d)} ${LANES[i] - 20}) rotate(90)`}><Car x={0} y={0} s={0.6} color={c.c} /></g><text x={carX(c.d)} y={LANES[i] - 48} textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">{c.name}</text></g>)}
          <g transform={`translate(${carX(s.d)} ${LANES[2] - 14}) rotate(90)`}><Car x={0} y={0} s={0.64} color="#35e0ff" boost={s.nitro > 0} /></g><text x={carX(s.d)} y={LANES[2] - 46} textAnchor="middle" fontSize="13" fontWeight="800" fill="#35e0ff">YOU</text>
          <rect x="30" y="20" width="840" height="10" rx="5" fill="#000" opacity=".4" />{[...s.cars.map(c => ({ d: c.d, c: c.c })), { d: s.d, c: '#35e0ff' }].map((p, i) => <circle key={i} cx={30 + clamp(p.d / TRACK, 0, 1) * 840} cy="25" r="8" fill={p.c} stroke="#fff" strokeWidth="2" />)}<text x="868" y="46" textAnchor="end" fontSize="11" fill="#fff" fontWeight="700">FINISH</text>
        </svg>
        {s.countdown > 0 && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="font-display text-8xl font-extrabold text-white drop-shadow-lg">{s.countdown > 0.4 ? Math.ceil(s.countdown - 0.2) : 'GO!'}</div></div>}
        {s.banner && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-4xl font-extrabold text-sun-300 shadow-glow">{s.banner.text}</div></div>}
      </div>
      <div className="z-10 m-3 rounded-2xl bg-ink-900/85 p-4 backdrop-blur sm:m-4"><div className="max-h-24 overflow-y-auto"><TypingArea text={text} engine={engine} size="text-xl sm:text-2xl" /></div></div>
    </div>
  )
}
