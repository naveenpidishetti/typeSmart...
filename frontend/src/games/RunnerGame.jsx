import { useRef } from 'react'
import { useRaf, useKeys, clamp, rand } from './hooks'
import { MobileKeyOverlay } from '../components/TypingArea'
import { sfx } from '../lib/sound'
import { gameWord } from '../lib/texts'
import { Runner } from './art'

const GOAL_PARKOUR = 30   // obstacles cleared to win
const GOAL_RUNNER = 1200  // points to count as a win in the endless run
const PX = 190            // player x
const HIT = 250           // obstacle must be cleared before it reaches this x
const ACTIONS = { hurdle: ['JUMP', 'jump'], wall: ['VAULT', 'jump'], bar: ['SLIDE', 'slide'] }
let uid = 1

export default function RunnerGame({ game, ai, stats, ctrl, end }) {
  const parkour = game.id === 'parkour'
  const S = useRef(null)
  if (!S.current) S.current = { obs: [], spawnT: 1.2, cleared: 0, lives: 3, mom: 60, score: 0, coins: 0, time: 0, dist: 0, pose: 'run', poseT: 0, shake: 0, fx: [], endAt: null, banner: { text: parkour ? 'Go go go!' : 'Run!', t: 1.2 }, typed: 0, y: 0 }
  const s = S.current

  const front = () => s.obs.find(o => !o.done)
  const kb = useKeys((raw) => {
    if (ctrl.current.paused || s.endAt) return
    const o = front(); if (!o) return
    const ch = raw.toLowerCase()
    if (o.word[o.typed] === ch) {
      o.typed++; stats.ok(); sfx.key(); if (parkour) s.mom = clamp(s.mom + 0.8, 0, 100)
      if (o.typed >= o.word.length) {
        o.done = true; o.cleared = true; s.cleared++; s.score += 50 + o.word.length * 5; s.pose = ACTIONS[o.type][1]; s.poseT = 0.55
        if (o.coin) { s.coins++; s.score += 25; s.fx.push({ t: 0, x: PX + 80, y: 200, text: '+25' }); }
        sfx.hit(); s.fx.push({ t: 0, x: PX + 60, y: 150, text: ACTIONS[o.type][0] + '!' })
        if (parkour && s.cleared >= GOAL_PARKOUR) { s.endAt = { t: 1, outcome: 'win' }; s.banner = { text: 'Goal reached!', t: 2 } }
      }
    } else { stats.bad(); sfx.error(); s.shake = 0.15; if (parkour) s.mom = clamp(s.mom - 6, 0, 100) }
  }, !ctrl.current.paused && !s.endAt)

  useRaf((dt) => {
    s.time += dt; s.poseT = Math.max(0, s.poseT - dt); s.shake = Math.max(0, s.shake - dt)
    if (s.poseT <= 0) s.pose = 'run'
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null }
    s.fx.forEach(f => { f.t += dt }); s.fx = s.fx.filter(f => f.t < 1)
    if (s.endAt) { s.endAt.t -= dt; if (s.endAt.t <= 0) end(s.endAt.outcome, s.score + (parkour ? s.mom * 5 : 0)); return }
    const momF = parkour ? 0.55 + s.mom / 100 * 0.8 : 1
    const speed = (230 + s.cleared * 5) * ai.speed * momF
    s.dist += speed * dt / 40
    // spawn
    s.spawnT -= dt
    if (s.spawnT <= 0) {
      const len = clamp(3 + Math.floor(s.cleared / 8), 3, 7)
      const type = parkour ? ['hurdle', 'wall', 'bar'][Math.floor(Math.random() * 3)] : 'hurdle'
      const used = new Set(s.obs.map(o => o.word[0])); let w = '', t = 0
      do { w = gameWord(len) } while ((used.has(w[0]) || w.length < len - 1) && ++t < 12)
      s.obs.push({ id: uid++, x: 960, word: w, typed: 0, type, coin: !parkour && Math.random() < 0.6, done: false })
      s.spawnT = clamp(2.5 - s.cleared * 0.04, 1.35, 2.5) / Math.sqrt(ai.speed) * rand(0.9, 1.15) + len * 0.12
    }
    for (const o of s.obs) {
      o.x -= (o.done ? speed * 1.0 : speed) * dt
      if (!o.done && o.x < HIT) {            // missed: collision
        o.done = true; o.cleared = false; s.shake = 0.35; sfx.hit(); s.fx.push({ t: 0, x: PX + 40, y: 160, text: 'OUCH!', bad: true })
        if (parkour) { s.mom = clamp(s.mom - 25, 0, 100) } else { s.lives-- }
        if ((parkour && s.mom <= 0) || (!parkour && s.lives <= 0)) { s.endAt = { t: 1, outcome: 'lose' }; s.banner = { text: parkour ? 'You lost your footing…' : 'Game over', t: 2 } }
      }
    }
    s.obs = s.obs.filter(o => o.x > -80)
    if (!parkour) s.score += dt * 8
    if (!parkour && s.score >= GOAL_RUNNER && !s.goalShown) { s.goalShown = true; s.banner = { text: 'Goal reached — keep going!', t: 1.6 } }
    if (!parkour && s.lives <= 0 && s.endAt) s.endAt.outcome = s.score >= GOAL_RUNNER ? 'win' : 'lose'
  }, ctrl)

  const gx = (-(s.dist * 40) % 120)
  const o0 = front()
  const pose = s.pose
  return (
    <div className="relative flex min-h-[520px] flex-col" onClick={() => kb.focus()}>
      <MobileKeyOverlay inputProps={kb.inputProps} focused={kb.focused} active={!ctrl.current.paused && !s.endAt} />
      <div className="z-10 flex items-center justify-between gap-3 p-3 font-display font-extrabold text-ink-900 sm:p-4">
        {parkour ? <div className="min-w-[150px] flex-1"><div className="text-xs">MOMENTUM</div><div className="h-3 overflow-hidden rounded-full bg-black/25"><div className="h-full rounded-full" style={{ width: s.mom + '%', background: s.mom < 30 ? '#ff4d6d' : 'linear-gradient(90deg,#ff9f4a,#ffd93b)' }} /></div></div> : <div className="text-lg">{Array.from({ length: 3 }).map((_, i) => <span key={i} className={i < s.lives ? 'text-rose-500' : 'opacity-25'}>♥</span>)} <span className="ml-2 text-sm">🪙 {s.coins}</span></div>}
        <div className="text-sm">{parkour ? `${s.cleared}/${GOAL_PARKOUR} obstacles` : `Goal ${GOAL_RUNNER}`} · Score {Math.round(s.score)}</div>
      </div>
      <div className="relative flex-1" style={s.shake > 0 ? { transform: `translate(${rand(-4, 4)}px,${rand(-3, 3)}px)` } : undefined}>
        <svg viewBox="0 0 900 420" className="block w-full" preserveAspectRatio="xMidYMax meet">
          <circle cx="720" cy="100" r="60" fill="#fff6c8" opacity=".9" />
          {[0, 1].map(k => <g key={k} transform={`translate(${-((s.dist * (6 + k * 14)) % 450)} 0)`} opacity={0.5 + k * 0.25}>{Array.from({ length: 5 }).map((_, i) => parkour
            ? <rect key={i} x={i * 225 + k * 70} y={200 - ((i * 41 + k * 30) % 90)} width={90 + (i % 2) * 40} height="260" fill={k ? '#c9784a' : '#d99a6a'} />
            : <path key={i} d={`M${i * 225 + k * 60} 330 Q${i * 225 + 100 + k * 60} ${150 + k * 30} ${i * 225 + 220 + k * 60} 330Z`} fill={k ? '#6bb55c' : '#8fd07a'} />)}</g>)}
          <rect y="352" width="900" height="70" fill={parkour ? '#8a5a3a' : '#5cb85c'} />
          <g transform={`translate(${gx} 0)`}>{Array.from({ length: 9 }).map((_, i) => <rect key={i} x={i * 120} y="352" width="60" height="8" fill="#000" opacity=".15" />)}</g>
          {s.obs.map(o => {
            const y = 352, tinted = o.done && !o.cleared
            const body = o.type === 'hurdle' ? <g><rect x="-26" y={y - 54} width="52" height="10" fill="#fff" stroke="#1b1530" strokeWidth="3" /><rect x="-26" y={y - 54} width="17" height="10" fill="#ff5c5c" /><rect x="9" y={y - 54} width="17" height="10" fill="#ff5c5c" /><rect x="-24" y={y - 44} width="6" height="44" fill="#8a6a4a" stroke="#1b1530" strokeWidth="2" /><rect x="18" y={y - 44} width="6" height="44" fill="#8a6a4a" stroke="#1b1530" strokeWidth="2" /></g>
              : o.type === 'wall' ? <g><rect x="-30" y={y - 80} width="60" height="80" fill="#b87a52" stroke="#1b1530" strokeWidth="3" /><path d={`M-30 ${y - 50} H30 M-10 ${y - 80} V${y - 50} M12 ${y - 50} V${y}`} stroke="#1b1530" strokeWidth="2" /></g>
                : <g><rect x="-50" y={y - 112} width="100" height="16" rx="6" fill="#6a5fd8" stroke="#1b1530" strokeWidth="3" /><rect x="-40" y={y - 126} width="6" height="30" fill="#1b1530" /><rect x="34" y={y - 126} width="6" height="30" fill="#1b1530" /></g>
            return <g key={o.id} transform={`translate(${o.x} 0)`} opacity={o.done ? (o.cleared ? 0.35 : 0.5) : 1} style={tinted ? { filter: 'grayscale(1)' } : undefined}>
              {body}{o.coin && !o.done && <g><circle cx="0" cy={y - 120} r="13" fill="#ffd93b" stroke="#1b1530" strokeWidth="3" className="bob" style={{ '--d': '.6s' }} /><text x="0" y={y - 114} textAnchor="middle" fontSize="15" fontWeight="800" fill="#8a5a00">$</text></g>}
              {!o.done && <g transform={`translate(0 ${y - (o.type === 'bar' ? 150 : 108) - 18})`}><rect x={-(o.word.length * 12.5 + 18) / 2} y="-24" width={o.word.length * 12.5 + 18} height="26" rx="8" fill="#0f1a2e" opacity=".92" stroke={o === o0 ? '#ffd93b' : 'rgba(255,255,255,.3)'} strokeWidth={o === o0 ? 3 : 1.5} />
                <text x={-(o.word.length * 12.5) / 2} y="-5" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="19" xmlSpace="preserve"><tspan fill="#8fd07a">{o.word.slice(0, o.typed)}</tspan><tspan fill="#fff">{o.word.slice(o.typed)}</tspan></text>
                {parkour && <text x="0" y="-32" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1b1530">{ACTIONS[o.type][0]}</text>}</g>}
            </g>
          })}
          <Runner x={PX} y={pose === 'jump' ? 262 : 352} s={0.95} pose={pose} t={s.time} color={parkour ? '#ffbf6b' : '#5cb85c'} />
          {s.fx.map((f, i) => <text key={i} x={f.x} y={f.y - f.t * 50} fontFamily="Baloo 2" fontWeight="800" fontSize="26" fill={f.bad ? '#ff4d6d' : '#fff'} stroke="#1b1530" strokeWidth="5" paintOrder="stroke" opacity={1 - f.t}>{f.text}</text>)}
        </svg>
        {s.banner && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-3xl font-extrabold text-white shadow-glow">{s.banner.text}</div></div>}
      </div>
      <div className="z-10 m-3 rounded-2xl bg-ink-900/85 p-3 text-center text-sm text-white/70 backdrop-blur sm:m-4">{o0 ? <>Next: <b className="text-sun-300">{parkour ? ACTIONS[o0.type][0] : 'JUMP'}</b> — type <b className="font-mono text-white">{o0.word}</b></> : 'Get ready…'}</div>
    </div>
  )
}
