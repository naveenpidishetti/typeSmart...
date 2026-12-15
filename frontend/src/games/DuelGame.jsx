import { useCallback, useRef, useState } from 'react'
import { useRaf, useKeys, clamp, rand } from './hooks'
import { useTypingEngine } from '../lib/useTypingEngine'
import TypingArea from '../components/TypingArea'
import { sfx } from '../lib/sound'
import { makeSentences, makeSpecial, makeNumbers, makeWords, gameWord } from '../lib/texts'
import { Particles } from '../scenes/parts'
import { Fighter, Monster } from './art'

const ENEMIES = {
  battle: [{ name: 'Rival Kenji', kind: 'fighter', hp: 110, atk: 12 }],
  sword: [{ name: 'Goblin', kind: 'goblin', hp: 60, atk: 8 }, { name: 'Orc Brute', kind: 'orc', hp: 90, atk: 11 }, { name: 'Demon Knight', kind: 'demon', hp: 125, atk: 14 }],
  monster: [{ name: 'Green Slime', kind: 'slime', hp: 45, atk: 6 }, { name: 'Dire Wolf', kind: 'wolf', hp: 75, atk: 9 }, { name: 'Goblin Chief', kind: 'goblin', hp: 105, atk: 11, tint: '#a64b2a' }, { name: 'Stone Golem', kind: 'golem', hp: 140, atk: 13 }, { name: 'Demon Lord', kind: 'demon', hp: 185, atk: 16, tint: '#4a1fa0' }],
  boss: [{ name: 'Void Emperor', kind: 'boss', hp: 300, atk: 15 }],
  dragon: [0, 1, 2, 3, 4, 5].map(i => ({ name: `Crystal ${i + 1}`, kind: 'crystal', hp: 55 + i * 40, atk: 0, tint: ['#b57bff', '#ff7bd5', '#7bd5ff', '#ffd97b', '#7bffb0', '#ff7b7b'][i] })),
}
const CFG = {
  battle: { dpc: 1.7, atkChars: 30, crit: false },
  sword: { dpc: 1.9, atkChars: 38, crit: true },
  monster: { dpc: 1.9, atkChars: 32, crit: false },
  boss: { dpc: 1.55, atkChars: 24, crit: false, phases: true },
  dragon: { dpc: 2.4, atkChars: 0, crit: false, attacks: false, timeLimit: 80, killsToWin: 4, charge: true },
}
const FORMS = [['Base Form', null], ['Super Form', '#ffd93b'], ['Ultra Form', '#ff8bd8'], ['Legendary Form', '#7bffec']]

function makePrompt(id, S) {
  if (id === 'monster') return Array.from({ length: 3 + Math.min(3, S.ei) }, () => gameWord(4 + S.ei * 2)).join(' ')
  if (id === 'boss') return S.phase === 0 ? makeWords(5) : S.phase === 1 ? makeSentences(1) : (makeNumbers(3) + ' ' + makeSpecial(3)).slice(0, 70)
  return makeSentences(1)
}

export default function DuelGame(props) {
  if (props.game.id === 'samurai') return <SamuraiDuel {...props} />
  return <ClassicDuel {...props} />
}

function Bar({ value, max, color, label, right }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="mb-0.5 flex justify-between text-xs font-bold text-white drop-shadow"><span>{label}</span><span>{Math.max(0, Math.ceil(value))}/{max}</span></div>
      <div className={`h-3.5 overflow-hidden rounded-full bg-black/45 ring-1 ring-white/30 ${right ? 'rotate-180' : ''}`}><div className="h-full rounded-full transition-[width] duration-200" style={{ width: clamp(value / max, 0, 1) * 100 + '%', background: color }} /></div>
    </div>
  )
}

function Backdrop({ id, t }) {
  return (
    <g>
      {id === 'battle' && <><circle cx="680" cy="110" r="64" fill="#fff6c8" opacity=".9" /><path d="M0 330 L120 200 L220 300 L340 170 L470 310 L600 210 L760 320 L900 230 L900 420 L0 420Z" fill="#8a3a6a" opacity=".55" /></>}
      {id === 'sword' && <><path d="M0 340 Q200 240 420 330 T900 300 L900 420 L0 420Z" fill="#4c5f8f" opacity=".6" /><rect x="640" y="150" width="60" height="180" fill="#5a6a9a" /><path d="M630 150 L670 100 L710 150Z" fill="#3a4a7a" /><rect x="720" y="190" width="40" height="140" fill="#5a6a9a" /></>}
      {id === 'monster' && <>{[60, 190, 330, 520, 700, 830].map((x, i) => <path key={i} d={`M${x} 340 L${x + 40} ${190 - (i % 3) * 20} L${x + 80} 340Z`} fill="#1e5a3c" opacity=".75" />)}<circle cx="150" cy="80" r="40" fill="#f3ffd8" opacity=".5" /></>}
      {id === 'boss' && <><circle cx="450" cy="150" r="110" fill="#ff3b5c" opacity=".35" className="pulse" style={{ '--d': '3s' }} /><circle cx="450" cy="150" r="72" fill="#ff6a88" opacity=".5" />{[40, 150, 260, 640, 750, 840].map((x, i) => <path key={i} d={`M${x} 340 L${x + 20} ${230 - (i % 3) * 30} L${x + 40} 340Z`} fill="#2a0a1a" />)}</>}
      {id === 'dragon' && <>{Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={(i * 97) % 900} cy={(i * 53) % 280} r={i % 3 + 1} fill="#fff" className="twinkle" style={{ '--d': 1 + (i % 5) + 's', '--delay': -i * .3 + 's' }} />)}<path d="M0 330 Q300 290 600 330 T900 320 L900 420 L0 420Z" fill="#2a1760" /></>}
    </g>
  )
}

function ClassicDuel({ game, ai, stats, ctrl, end }) {
  const id = game.id, cfg = CFG[id], enemies = ENEMIES[id]
  const S = useRef(null)
  if (!S.current) S.current = { php: 100, ei: 0, ehp: enemies[0].hp, combo: 0, score: 0, eprog: 0, fx: [], poseT: 0, ehurtT: 0, phurtT: 0, eatkT: 0, shake: 0, banner: { text: id === 'boss' ? 'Phase 1: Words' : 'Fight!', t: 1.4 }, time: 0, phase: 0, kills: 0, charge: 0, total: 0, mistakes: 0, lvl: 0, trans: 0, endAt: null, lunge: 0 }
  const s = S.current
  const [text, setText] = useState(() => makePrompt(id, s))
  const e0 = enemies[Math.min(s.ei, enemies.length - 1)]
  const attacks = cfg.attacks !== false

  const onKey = useCallback(({ ok }) => {
    if (ok) { stats.ok(); s.total++; sfx.key(); if (cfg.charge) s.charge = clamp(s.charge + 1.4, 0, 100); s.lunge = Math.min(40, s.lunge + 3) }
    else { stats.bad(); sfx.error(); s.combo = 0; s.mistakes++; s.shake = 0.22; if (cfg.charge) s.charge = Math.max(0, s.charge - 4) }
  }, [stats, s, cfg])

  const onComplete = useCallback((p) => {
    const perfect = p.incorrect === 0
    const f = 0.35 + 0.65 * (p.accuracy / 100) ** 2
    const speed = clamp(p.wpm / 40, 0.8, 1.4)
    let dmg = p.correct * cfg.dpc * f * speed * (1 + Math.min(s.combo, 10) * 0.05)
    if (cfg.charge) dmg *= 0.7 + s.charge / 100 * 0.9
    const crit = cfg.crit && perfect
    if (id === 'sword') dmg *= (crit ? 2 : 1) * clamp(1 - 0.08 * s.mistakes, 0.45, 1)
    dmg = Math.round(dmg)
    s.combo = p.accuracy >= 95 ? s.combo + 1 : 0
    s.ehp -= dmg; s.score += dmg * 5 + s.combo * 10; s.poseT = 0.35; s.ehurtT = 0.3; s.lunge = 0; s.shake = crit ? 0.3 : 0.12
    s.fx.push({ type: cfg.charge ? 'beam' : 'slash', t: 0, dur: cfg.charge ? 0.6 : 0.4, crit }, { type: 'dmg', t: 0, dur: 1, text: (crit ? 'CRIT ' : '') + dmg, x: 640 + rand(-40, 40), y: 130, crit })
    crit || cfg.charge ? sfx.big() : sfx.hit()
    if (cfg.charge) s.charge = 0
    s.mistakes = 0; s.lvl++
    if (cfg.phases) {
      const np = s.ehp <= 100 ? 2 : s.ehp <= 200 ? 1 : 0
      if (np > s.phase && s.ehp > 0) { s.phase = np; s.banner = { text: np === 1 ? 'Phase 2: Sentences' : 'Phase 3: Numbers & Symbols', t: 1.8 }; s.eprog = 0 }
    }
    if (s.ehp <= 0) {
      s.kills++; s.score += 200 + (id === 'dragon' ? 100 : 0)
      const last = cfg.killsToWin ? s.kills >= cfg.killsToWin : s.ei >= enemies.length - 1
      if (last) { s.endAt = { t: 1.1, outcome: 'win' }; s.banner = { text: id === 'boss' ? 'Boss defeated!' : 'Victory!', t: 2 } }
      else { s.ei = Math.min(s.ei + 1, enemies.length - 1); s.ehp = enemies[s.ei].hp; s.trans = 1.3; s.eprog = 0
        s.banner = { text: id === 'monster' ? `Stage ${s.ei + 1} unlocked: ${enemies[s.ei].name}` : id === 'dragon' ? 'Crystal shattered!' : `${enemies[s.ei].name} appears!`, t: 1.3 } }
    }
    setText(makePrompt(id, s))
  }, [cfg, id, s, enemies])

  const busy = s.trans > 0 || !!s.endAt
  const engine = useTypingEngine({ text, active: !ctrl.current.paused && !busy, onKey, onComplete })

  useRaf((dt) => {
    s.time += dt
    ;['poseT', 'ehurtT', 'phurtT', 'eatkT', 'shake', 'trans'].forEach(k => { if (s[k] > 0) s[k] = Math.max(0, s[k] - dt) })
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null }
    s.lunge = Math.max(0, s.lunge - dt * 30)
    s.fx.forEach(f => { f.t += dt }); s.fx = s.fx.filter(f => f.t < f.dur)
    if (s.endAt) { s.endAt.t -= dt; if (s.endAt.t <= 0) end(s.endAt.outcome, s.score + Math.max(0, s.php) * 8 + (cfg.timeLimit ? Math.max(0, cfg.timeLimit - s.time) * 10 : 0)); return }
    if (cfg.timeLimit && s.time >= cfg.timeLimit) { s.endAt = { t: 0.6, outcome: 'lose' }; s.banner = { text: "Time's up!", t: 2 }; return }
    if (attacks && s.trans <= 0) {
      s.eprog += ai.wpm * 5 / 60 * dt
      if (s.eprog >= cfg.atkChars) {
        s.eprog = 0
        const atk = enemies[s.ei].atk, hit = Math.random() < ai.acc
        const dmg = Math.round(atk * rand(0.85, 1.15) * (hit ? 1 : 0.4))
        s.php -= dmg; s.phurtT = 0.35; s.eatkT = 0.35; s.shake = 0.2; s.combo = 0; sfx.hit()
        s.fx.push({ type: 'dmg', t: 0, dur: 1, text: '-' + dmg, x: 170, y: 120, bad: true })
        if (s.php <= 0) { s.php = 0; s.endAt = { t: 1, outcome: 'lose' }; s.banner = { text: 'You were defeated…', t: 2 } }
      }
    }
  }, ctrl)

  const en = enemies[s.ei]
  const form = cfg.charge ? Math.min(3, Math.floor(s.total / 110)) : 0
  const aura = cfg.charge ? FORMS[form][1] : null
  const shake = s.shake > 0 ? { transform: `translate(${rand(-5, 5)}px,${rand(-3, 3)}px)` } : undefined
  const ePose = s.ehurtT > 0
  const bossS = en.kind === 'boss' ? 1.25 : en.kind === 'golem' ? 1.1 : en.kind === 'slime' ? 0.8 : 1

  return (
    <div className="flex min-h-[520px] flex-col">
      <div className="z-10 flex items-end gap-4 p-3 sm:p-4">
        <Bar label={`You · ${cfg.charge ? FORMS[form][0] : 'Hero'}`} value={cfg.charge ? 100 - 0 : s.php} max={100} color="linear-gradient(90deg,#5cb85c,#9be37a)" />
        <div className="shrink-0 text-center text-white drop-shadow"><div className="font-display text-xs font-bold opacity-80">SCORE</div><div className="font-display text-xl font-extrabold leading-none">{Math.round(s.score)}</div>{s.combo > 1 && <div className="text-xs font-bold text-sun-300">x{s.combo} combo</div>}</div>
        {cfg.charge ? <Bar label={`Crystals ${s.kills}/${cfg.killsToWin} · ${Math.max(0, Math.ceil(cfg.timeLimit - s.time))}s`} value={en.hp ? Math.max(0, s.ehp) : 0} max={en.hp} color="linear-gradient(90deg,#b57bff,#ff7bd5)" right /> :
          <Bar label={en.name} value={s.ehp} max={en.hp} color="linear-gradient(90deg,#ff5c5c,#ff9f4a)" right />}
      </div>
      {cfg.charge ? <div className="mx-4 mb-1"><div className="mb-0.5 text-xs font-bold text-white drop-shadow">Aura charge</div><div className="h-2.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-gradient-to-r from-sun-300 to-white transition-[width] duration-100" style={{ width: s.charge + '%' }} /></div></div>
        : <div className="mx-4 mb-1 flex items-center gap-2"><span className="text-[11px] font-bold text-white/90 drop-shadow">{en.name} typing ({ai.wpm} wpm)</span><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/30"><div className="h-full rounded-full bg-rose-400" style={{ width: clamp(s.eprog / cfg.atkChars, 0, 1) * 100 + '%' }} /></div></div>}

      <div className="relative flex-1" style={shake}>
        <svg viewBox="0 0 900 420" className="block w-full" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Battle scene">
          <Backdrop id={id} t={s.time} />
          <rect y="388" width="900" height="40" fill="#000" opacity=".28" />
          {aura && <ellipse cx="170" cy="300" rx="120" ry="150" fill={aura} opacity=".25" />}
          <Fighter x={70} y={150} s={0.98} suit={aura ? '#fff0b0' : '#42b4e6'} hair={form >= 1 ? aura : '#2a2233'} aura={aura} sword={!cfg.charge} lunge={s.lunge + (s.poseT > 0 ? 60 : 0)} pose={s.phurtT > 0 ? 'hurt' : s.poseT > 0 ? 'attack' : 'idle'} />
          {en.kind === 'fighter'
            ? <Fighter x={800} y={150} s={0.98} flip suit="#c0394f" hair="#7a1d2e" headband="#ffd93b" lunge={s.eatkT > 0 ? 80 : 0} pose={s.ehurtT > 0 ? 'hurt' : s.eatkT > 0 ? 'attack' : 'idle'} />
            : <Monster kind={en.kind} tint={en.tint} x={560} y={bossS === 1 ? 150 : 150 - 40 * (bossS - 1)} s={bossS} flip hurt={ePose} lunge={s.eatkT > 0 ? 90 : 0} />}
          {s.fx.map((f, i) => {
            const p = f.t / f.dur
            if (f.type === 'slash') return <g key={i} opacity={1 - p}><path d={`M${520 + p * 40} 150 L${700 + p * 40} 330`} stroke={f.crit ? '#ffd93b' : '#fff'} strokeWidth={f.crit ? 16 : 9} strokeLinecap="round" /><path d={`M${700 - p * 20} 160 L${540 - p * 20} 320`} stroke={f.crit ? '#ff8bd8' : '#9fdcf8'} strokeWidth="6" strokeLinecap="round" /></g>
            if (f.type === 'beam') return <g key={i} opacity={1 - p * p}><rect x="240" y={250 - 42 * (1 - p * .4)} width={460} height={84 * (1 - p * .4)} rx="40" fill={aura || '#ffd93b'} opacity=".85" /><rect x="240" y="238" width="460" height="24" rx="12" fill="#fff" /></g>
            return <text key={i} x={f.x} y={f.y - p * 70} textAnchor="middle" fontFamily="Baloo 2" fontWeight="800" fontSize={f.crit ? 44 : 32} fill={f.bad ? '#ff6a88' : f.crit ? '#ffd93b' : '#fff'} stroke="#1b1530" strokeWidth="5" paintOrder="stroke" opacity={1 - p * p}>{f.text}</text>
          })}
        </svg>
        {s.banner && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-3xl font-extrabold text-white shadow-glow">{s.banner.text}</div></div>}
      </div>

      <div className="z-10 m-3 rounded-2xl bg-ink-900/85 p-4 backdrop-blur sm:m-4">
        <div className="max-h-28 overflow-y-auto"><TypingArea text={text} engine={engine} size="text-xl sm:text-2xl" /></div>
        <div className="mt-2 flex items-center gap-4 text-sm text-white/60"><span>{engine.stats.wpm} WPM</span><span>{engine.stats.accuracy}% acc</span>{id === 'sword' && <span className={s.mistakes ? 'text-rose-300' : 'text-leaf-300'}>{s.mistakes ? `Power −${Math.min(55, s.mistakes * 8)}%` : 'Clean line = critical hit'}</span>}</div>
      </div>
    </div>
  )
}

/* ───────────────────────── Samurai Duel (first to 3 rounds) ───────────────────────── */
function SamuraiDuel({ game, ai, stats, ctrl, end }) {
  const S = useRef(null)
  const newRound = (s) => { s.phase = 'wait'; s.drawIn = rand(1.3, 3); s.t = 0; s.text = makeWords(4).slice(0, 34); s.early = 0; s.enemyDone = null; s.flash = 0; s.msg = null }
  if (!S.current) { S.current = { pw: 0, ew: 0, round: 1, score: 0, time: 0, lunge: 0, hurtP: 0, hurtE: 0, banner: { text: 'Steady…', t: 1.2 } }; newRound(S.current) }
  const s = S.current
  const [, setTick] = useState(0)
  const [text, setText] = useState(s.text)

  const resolve = (winner, reason) => {
    if (s.phase === 'result') return
    s.phase = 'result'; s.t = 0; s.flash = 0.25
    if (winner === 'p') { s.pw++; s.hurtE = 0.5; s.score += 300 + Math.round(Math.max(0, 3 - s.drawT) * 100); sfx.big(); s.msg = reason }
    else { s.ew++; s.hurtP = 0.5; sfx.lose(); s.msg = reason }
  }
  const onComplete = useCallback(() => { if (s.phase === 'draw') { s.drawT = s.t; resolve('p', 'Clean cut!') } }, [s]) // eslint-disable-line
  const onKey = useCallback(({ ok }) => { ok ? (stats.ok(), sfx.key()) : (stats.bad(), sfx.error()) }, [stats])
  const engine = useTypingEngine({ text, active: s.phase === 'draw' && !ctrl.current.paused, onComplete, onKey })

  useKeys(() => { if (s.phase === 'wait' && s.early < 2) { s.early++; s.drawIn += 0.5; stats.bad(); sfx.error(); s.msg = 'Too early! Wait for the signal.' } }, true)

  useRaf((dt) => {
    s.time += dt; s.t += dt; s.flash = Math.max(0, s.flash - dt); s.hurtP = Math.max(0, s.hurtP - dt); s.hurtE = Math.max(0, s.hurtE - dt)
    if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null }
    if (s.phase === 'wait' && s.t >= s.drawIn) {
      s.phase = 'draw'; s.t = 0; s.msg = null; sfx.big()
      // rival types the same phrase at AI speed; flinches add delay when the player jumped the gun
      const base = s.text.length / (ai.wpm * 5 / 60) * rand(0.92, 1.12) + (Math.random() > ai.acc ? 0.9 : 0)
      s.enemyDone = Math.max(0.5, base - s.early * 0.5)
    } else if (s.phase === 'draw' && s.t >= s.enemyDone) resolve('e', 'Rival was faster!')
    else if (s.phase === 'result' && s.t > 1.7) {
      if (s.pw >= 3) { end('win', s.score + 500); s.phase = 'done'; return }
      if (s.ew >= 3) { end('lose', s.score); s.phase = 'done'; return }
      s.round++; newRound(s); s.banner = { text: `Round ${s.round}`, t: 1 }; setText(s.text)
    }
  }, ctrl)

  const prog = s.phase === 'draw' ? clamp(s.t / s.enemyDone, 0, 1) : 0
  return (
    <div className="flex min-h-[520px] flex-col">
      <div className="z-10 flex items-center justify-between gap-3 p-3 font-display font-extrabold text-white drop-shadow sm:p-4">
        <div className="text-xl">You {'●'.repeat(s.pw)}{'○'.repeat(3 - s.pw)}</div><div className="text-sm opacity-80">Round {s.round} · Score {s.score}</div><div className="text-xl">{'○'.repeat(3 - s.ew)}{'●'.repeat(s.ew)} Rival</div>
      </div>
      <div className="relative flex-1">
        <svg viewBox="0 0 900 420" className="block w-full" preserveAspectRatio="xMidYMax meet">
          <circle cx="450" cy="150" r="120" fill="#fff6e8" opacity=".75" /><path d="M0 330 Q250 280 450 330 T900 320 L900 420 L0 420Z" fill="#7a4a6a" opacity=".55" />
          <rect y="388" width="900" height="40" fill="#000" opacity=".25" />
          <Fighter x={110} y={150} s={0.98} suit="#fff0f5" hair="#2a2233" headband="#ff5c8d" pose={s.hurtP > 0 ? 'hurt' : s.phase === 'result' && s.msg === 'Clean cut!' ? 'attack' : 'idle'} lunge={s.phase === 'result' && s.msg === 'Clean cut!' ? 260 : 0} />
          <Fighter x={790} y={150} s={0.98} flip suit="#2b2b4d" hair="#111" headband="#ffd93b" pose={s.hurtE > 0 ? 'hurt' : s.phase === 'result' && s.msg === 'Rival was faster!' ? 'attack' : 'idle'} lunge={s.phase === 'result' && s.msg === 'Rival was faster!' ? 260 : 0} />
          {s.flash > 0 && <path d="M120 330 L780 200" stroke="#fff" strokeWidth={26 * s.flash * 4} strokeLinecap="round" opacity={s.flash * 4} />}
        </svg>
        <div className="pointer-events-none absolute inset-0"><Particles kind="petal" count={16} motion="full" colors={['#ffc4d9', '#fff']} size={[8, 14]} /></div>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          {s.phase === 'wait' && <div className="font-display text-4xl font-extrabold text-white drop-shadow-lg">Steady…</div>}
          {s.phase === 'draw' && s.t < 0.7 && <div className="animate-pulse font-display text-7xl font-extrabold text-sun-300 drop-shadow-lg" style={{ WebkitTextStroke: '3px #1b1530' }}>DRAW!</div>}
          {s.phase === 'result' && <div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-3xl font-extrabold text-white">{s.msg}</div>}
          {s.banner && s.phase !== 'result' && s.phase !== 'wait' && <div className="rounded-2xl bg-black/55 px-6 py-3 font-display text-3xl font-extrabold text-white">{s.banner.text}</div>}
        </div>
      </div>
      <div className="z-10 m-3 rounded-2xl bg-ink-900/85 p-4 backdrop-blur sm:m-4">
        {s.phase === 'wait' ? <div className="py-2 text-center text-white/70">{s.msg || 'Wait for the signal… typing early costs you.'}</div> : <TypingArea text={text} engine={engine} size="text-2xl sm:text-3xl" />}
        <div className="mt-3 flex items-center gap-2"><span className="text-xs font-bold text-white/70">Rival ({ai.wpm} wpm)</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-rose-400" style={{ width: prog * 100 + '%' }} /></div></div>
      </div>
    </div>
  )
}
