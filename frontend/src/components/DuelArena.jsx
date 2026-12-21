import { useCallback, useEffect, useRef, useState } from 'react'
import { Flame, RotateCcw, Swords, Trophy, Skull } from 'lucide-react'
import { useKeys } from '../games/hooks'
import { Fighter } from '../games/art'
import { MobileKeyOverlay } from './TypingArea'
import { GAME_WORDS, pick } from '../lib/texts'
import { sfx } from '../lib/sound'
import { AI_LEVELS } from '../games/registry'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Card } from './ui'

export const DUEL_MAX_HP = 1000
export const DUEL_DURATION_SEC = 300 // 5 minutes

function nextWord(prev) {
  let w = ''
  do {
    w = pick(GAME_WORDS)
  } while (w === prev)
  return w
}

function makeQueue(n = 6) {
  const arr = []
  for (let i = 0; i < n; i++) arr.push(nextWord(arr[arr.length - 1]))
  return arr
}

export function fmtTimer(sec) {
  const s = Math.max(0, Math.ceil(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

/**
 * Shared 5-minute word-by-word 1v1 fighting arena used by both Online Duel rooms and Duel vs AI.
 */
export function DuelArena({
  meName = 'You',
  oppName = 'Opponent',
  myHp = DUEL_MAX_HP,
  oppHp = DUEL_MAX_HP,
  maxHp = DUEL_MAX_HP,
  timeLeft = DUEL_DURATION_SEC,
  active = true,
  attackTick = 0, // { seq, side: 'me' | 'opp', damage, word }
  oppWords = 0,
  oppWpm = 0,
  onWordComplete,
  onKeyCount,
}) {
  const [words, setWords] = useState(() => makeQueue(6))
  const [typed, setTyped] = useState(0)
  const [wordErrs, setWordErrs] = useState(0)
  const [wrongFlash, setWrongFlash] = useState(false)
  const [wordsDone, setWordsDone] = useState(0)
  const [combo, setCombo] = useState(0)
  const [fx, setFx] = useState([])
  const [poses, setPoses] = useState({ me: 'idle', opp: 'idle', meLunge: 0, oppLunge: 0 })

  const counts = useRef({ c: 0, e: 0, t0: performance.now() })
  const stateRef = useRef({ words, typed, wordErrs, wordsDone, combo })
  stateRef.current = { words, typed, wordErrs, wordsDone, combo }
  const seenTick = useRef(0)

  // Reset when a new match becomes active from scratch
  useEffect(() => {
    if (active) {
      counts.current = { c: 0, e: 0, t0: performance.now() }
      setWords(makeQueue(6))
      setTyped(0)
      setWordErrs(0)
      setWordsDone(0)
      setCombo(0)
      setFx([])
    }
  }, [active])

  // Trigger visual slash/damage FX when an attack event arrives
  useEffect(() => {
    if (!attackTick || attackTick.seq === seenTick.current) return
    seenTick.current = attackTick.seq
    const fromMe = attackTick.side === 'me'
    const id = attackTick.seq
    setFx(prev => [
      ...prev.slice(-6),
      { id, fromMe, damage: attackTick.damage, word: attackTick.word },
    ])
    setPoses(
      fromMe
        ? { me: 'attack', opp: 'hurt', meLunge: 36, oppLunge: 0 }
        : { me: 'hurt', opp: 'attack', meLunge: 0, oppLunge: 36 },
    )
    const t1 = setTimeout(() => setPoses({ me: 'idle', opp: 'idle', meLunge: 0, oppLunge: 0 }), 260)
    const t2 = setTimeout(() => setFx(prev => prev.filter(item => item.id !== id)), 750)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [attackTick])

  const kb = useKeys((raw) => {
    if (!active) return
    const { words: q, typed: pos, wordErrs: wErr, wordsDone: wDone, combo: cmb } = stateRef.current
    const cur = q[0]
    if (!cur) return
    const ch = raw.toLowerCase()
    if (cur[pos] === ch) {
      counts.current.c++
      sfx.key()
      onKeyCount?.({ ok: true, correct: counts.current.c, errors: counts.current.e })
      const nextPos = pos + 1
      if (nextPos >= cur.length) {
        const nextCombo = cmb + 1
        const nextDone = wDone + 1
        const damage = 12 + cur.length * 2 + (wErr === 0 ? 4 : 0) + Math.min(10, Math.floor(nextCombo / 3) * 2)
        const sec = Math.max(0.5, (performance.now() - counts.current.t0) / 1000)
        const tot = counts.current.c + counts.current.e
        const wpm = Math.round(((counts.current.c / 5) / (sec / 60)) * 10) / 10
        const accuracy = tot ? Math.round((100 * counts.current.c / tot) * 10) / 10 : 100
        sfx.hit()
        setWords(prev => [...prev.slice(1), nextWord(prev[prev.length - 1])])
        setTyped(0)
        setWordErrs(0)
        setWordsDone(nextDone)
        setCombo(nextCombo)
        onWordComplete?.({
          word: cur,
          damage,
          wordsDone: nextDone,
          combo: nextCombo,
          correct: counts.current.c,
          errors: counts.current.e,
          wpm,
          accuracy,
        })
      } else {
        setTyped(nextPos)
      }
    } else {
      counts.current.e++
      sfx.error()
      onKeyCount?.({ ok: false, correct: counts.current.c, errors: counts.current.e })
      setWordErrs(e => e + 1)
      setCombo(0)
      setWrongFlash(true)
      setTimeout(() => setWrongFlash(false), 180)
    }
  }, active)

  const secElapsed = Math.max(0.5, (performance.now() - counts.current.t0) / 1000)
  const myWpm = Math.round(((counts.current.c / 5) / (secElapsed / 60)) * 10) / 10
  const tot = counts.current.c + counts.current.e
  const myAcc = tot ? Math.round((100 * counts.current.c / tot) * 10) / 10 : 100

  const myPct = Math.max(0, Math.min(100, (myHp / maxHp) * 100))
  const oppPct = Math.max(0, Math.min(100, (oppHp / maxHp) * 100))

  return (
    <div
      className="relative flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#231942] via-[#1b1f3b] to-[#121629] p-4 shadow-soft sm:p-5"
      onClick={() => kb.focus()}
    >
      <MobileKeyOverlay
        inputProps={kb.inputProps}
        focused={kb.focused}
        active={active}
        badgeClass="right-3 bottom-3"
      />

      {/* Top HP & 5:00 Clock HUD */}
      <div className="z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between text-xs font-bold sm:text-sm">
            <span className="truncate text-sky-300">{meName}</span>
            <span className="text-white/80">{Math.max(0, Math.ceil(myHp))}/{maxHp}</span>
          </div>
          <div className="h-3.5 overflow-hidden rounded-full bg-black/45 ring-1 ring-white/25">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-leaf-400 transition-[width] duration-200"
              style={{ width: myPct + '%' }}
            />
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-white/60">
            <span>{wordsDone} words</span>
            <span>{myWpm} WPM</span>
            <span>{myAcc}%</span>
            {combo > 1 && <span className="flex items-center gap-0.5 font-bold text-sun-300"><Flame size={11} />x{combo}</span>}
          </div>
        </div>

        <div className="rounded-2xl border border-white/15 bg-ink-900/80 px-3.5 py-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-white/50">Battle</div>
          <div className={`font-mono text-xl font-extrabold sm:text-2xl ${timeLeft <= 30 ? 'text-rose-300' : 'text-sun-300'}`}>
            {fmtTimer(timeLeft)}
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between text-xs font-bold sm:text-sm">
            <span className="text-white/80">{Math.max(0, Math.ceil(oppHp))}/{maxHp}</span>
            <span className="truncate text-sakura-300">{oppName}</span>
          </div>
          <div className="h-3.5 rotate-180 overflow-hidden rounded-full bg-black/45 ring-1 ring-white/25">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-sakura-400 transition-[width] duration-200"
              style={{ width: oppPct + '%' }}
            />
          </div>
          <div className="mt-1 flex justify-end gap-2 text-[11px] text-white/60">
            <span>{oppWords} words</span>
            <span>{oppWpm} WPM</span>
          </div>
        </div>
      </div>

      {/* Anime 1v1 Fighter Arena */}
      <div className="relative my-3">
        <svg viewBox="0 0 900 280" className="block w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Duel battle stage">
          <defs>
            <linearGradient id="duelGround" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2c2552" />
              <stop offset="100%" stopColor="#141126" />
            </linearGradient>
          </defs>
          <circle cx="450" cy="110" r="78" fill="#ffd93b" opacity=".08" />
          <rect y="220" width="900" height="60" fill="url(#duelGround)" />
          <line x1="0" y1="220" x2="900" y2="220" stroke="#ffffff" strokeOpacity=".15" strokeWidth="2" />

          <Fighter x={140} y={10} s={0.9} suit="#42b4e6" headband="#ffd93b" pose={poses.me} lunge={poses.meLunge} aura={combo >= 4 ? '#6cc5f0' : undefined} />
          <Fighter x={760} y={10} s={0.9} flip suit="#ff5c8d" headband="#fff" hair="#201830" pose={poses.opp} lunge={poses.oppLunge} />

          {fx.map(item => (
            <g key={item.id}>
              <line
                x1={item.fromMe ? 260 : 640}
                y1={135}
                x2={item.fromMe ? 620 : 280}
                y2={135}
                stroke={item.fromMe ? '#6cc5f0' : '#ff5c8d'}
                strokeWidth="8"
                strokeLinecap="round"
                opacity=".75"
              />
              <circle cx={item.fromMe ? 640 : 260} cy={135} r="26" fill={item.fromMe ? '#ffd93b' : '#ff6a88'} opacity=".5" />
              <text
                x={item.fromMe ? 645 : 255}
                y={75}
                textAnchor="middle"
                fontFamily="Baloo 2, sans-serif"
                fontWeight="800"
                fontSize="34"
                fill={item.fromMe ? '#ffd93b' : '#ff8aa0'}
                stroke="#1b1530"
                strokeWidth="6"
                paintOrder="stroke"
              >
                -{item.damage}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* One-by-one Word Queue Row */}
      <div className={`z-10 rounded-2xl border bg-ink-900/85 p-4 backdrop-blur transition ${wrongFlash ? 'border-rose-400 bg-rose-500/15' : 'border-white/15'}`}>
        <div className="mb-2 flex items-center justify-between text-xs text-white/55">
          <span>Type the highlighted word to strike your opponent</span>
          <span>First KO or highest HP after 5:00 wins</span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {words.slice(0, 5).map((w, idx) => {
            if (idx === 0) {
              return (
                <div key={`active-${wordsDone}-${w}`} className="rounded-xl border-2 border-sky-400 bg-sky-400/15 px-4 py-2 font-mono text-2xl font-extrabold tracking-wide sm:text-3xl">
                  {w.split('').map((ch, ci) => (
                    <span
                      key={ci}
                      className={
                        ci < typed
                          ? 'text-leaf-400'
                          : ci === typed
                            ? (wrongFlash ? 'rounded bg-rose-500/70 text-white' : 'rounded bg-sky-400/35 text-white')
                            : 'text-white'
                      }
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              )
            }
            return (
              <div key={`next-${idx}-${w}`} className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-base text-white/55 sm:text-lg">
                {w}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** Solo 5-minute Duel vs Computer Opponent (available directly in the Duel tab for instant play/practice). */
export function DuelVsAI() {
  const { me, applyReward } = useAuth()
  const [level, setLevel] = useState('intermediate')
  const [phase, setPhase] = useState('menu') // menu | play | over
  const [myHp, setMyHp] = useState(DUEL_MAX_HP)
  const [oppHp, setOppHp] = useState(DUEL_MAX_HP)
  const [timeLeft, setTimeLeft] = useState(DUEL_DURATION_SEC)
  const [oppStats, setOppStats] = useState({ words: 0, wpm: 0 })
  const [attackTick, setAttackTick] = useState(0)
  const [summary, setSummary] = useState(null)

  const stateRef = useRef({
    myHp: DUEL_MAX_HP, oppHp: DUEL_MAX_HP, ended: false,
    seq: 0, myCorrect: 0, myErrors: 0, myWords: 0, startTs: 0, oppWords: 0,
  })

  const finishMatch = useCallback(async (winner) => {
    const s = stateRef.current
    if (s.ended) return
    s.ended = true
    setPhase('over')
    winner === 'you' ? sfx.win() : sfx.lose()
    const secs = Math.max(1, (Date.now() - s.startTs) / 1000)
    const tot = s.myCorrect + s.myErrors
    const wpm = Math.round(((s.myCorrect / 5) / (secs / 60)) * 10) / 10
    const accuracy = tot ? Math.round((100 * s.myCorrect / tot) * 10) / 10 : 100
    const out = { winner, myHp: Math.max(0, s.myHp), oppHp: Math.max(0, s.oppHp), words: s.myWords, wpm, accuracy, xp: 0 }
    setSummary(out)
    if (s.myCorrect >= 5) {
      try {
        const r = await api('/games/records', {
          method: 'POST',
          body: {
            game_id: 'battle',
            outcome: winner === 'you' ? 'win' : 'lose',
            score: Math.max(0, Math.round(s.myWords * 100 + s.myHp)),
            correct_chars: s.myCorrect,
            incorrect_chars: s.myErrors,
            duration_sec: secs,
            opponent: level,
          },
        })
        setSummary({ ...out, xp: r.xp_earned })
        applyReward(r)
      } catch {}
    }
  }, [level, applyReward])

  const start = () => {
    stateRef.current = {
      myHp: DUEL_MAX_HP, oppHp: DUEL_MAX_HP, ended: false,
      seq: 0, myCorrect: 0, myErrors: 0, myWords: 0, startTs: Date.now(), oppWords: 0,
    }
    setMyHp(DUEL_MAX_HP); setOppHp(DUEL_MAX_HP); setTimeLeft(DUEL_DURATION_SEC)
    setOppStats({ words: 0, wpm: 0 }); setSummary(null); setPhase('play')
  }

  useEffect(() => {
    if (phase !== 'play') return
    const ai = AI_LEVELS[level] || AI_LEVELS.intermediate
    const wordIntervalMs = Math.max(900, Math.round((5.2 / ((ai.wpm * 5) / 60)) * 1000))
    const timerId = setInterval(() => {
      const s = stateRef.current
      if (s.ended) return
      const left = DUEL_DURATION_SEC - (Date.now() - s.startTs) / 1000
      setTimeLeft(Math.max(0, left))
      if (left <= 0) {
        finishMatch(s.myHp >= s.oppHp ? 'you' : 'ai')
      }
    }, 250)
    const aiId = setInterval(() => {
      const s = stateRef.current
      if (s.ended) return
      const dmg = 16 + Math.floor(Math.random() * 7)
      s.myHp = Math.max(0, s.myHp - dmg)
      s.oppWords++
      s.seq++
      setMyHp(s.myHp)
      setOppStats({ words: s.oppWords, wpm: ai.wpm })
      setAttackTick({ seq: s.seq, side: 'opp', damage: dmg, word: '' })
      if (s.myHp <= 0) finishMatch('ai')
    }, wordIntervalMs)
    return () => { clearInterval(timerId); clearInterval(aiId) }
  }, [phase, level, finishMatch])

  if (phase === 'menu') {
    return (
      <Card className="space-y-4">
        <div className="flex items-center gap-2"><Swords className="text-sun-300" /><h3 className="font-display text-xl font-bold">Practice Duel vs Computer (5:00)</h3></div>
        <p className="text-sm text-white/70">Fight a 5-minute 1v1 typing battle! Words appear one by one in a row—type faster than your opponent to deal damage and win by KO or higher HP.</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(AI_LEVELS).map(([k, v]) => (
            <button key={k} onClick={() => setLevel(k)} className={`btn ${level === k ? 'bg-sun-400 text-ink-900' : 'bg-white/10'}`}>
              {v.label} <span className="text-xs opacity-70">{v.wpm} wpm</span>
            </button>
          ))}
        </div>
        <button className="btn-primary" onClick={start}><Swords size={18} />Start 5-minute Duel</button>
      </Card>
    )
  }

  if (phase === 'over' && summary) {
    return (
      <Card className="space-y-4 text-center">
        <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${summary.winner === 'you' ? 'bg-sun-400/20 text-sun-300' : 'bg-rose-500/20 text-rose-300'}`}>
          {summary.winner === 'you' ? <Trophy size={40} /> : <Skull size={38} />}
        </div>
        <h3 className="font-display text-3xl font-extrabold">{summary.winner === 'you' ? 'Duel Victory!' : 'Defeated!'}</h3>
        <p className="text-white/70">{summary.words} words typed · {summary.wpm} WPM · {summary.accuracy}% accuracy{summary.xp ? ` · +${summary.xp} XP` : ''}</p>
        <div className="flex justify-center gap-3">
          <button className="btn-primary" onClick={start}><RotateCcw size={17} />Fight again</button>
          <button className="btn-ghost" onClick={() => setPhase('menu')}>Change difficulty</button>
        </div>
      </Card>
    )
  }

  return (
    <DuelArena
      meName={me?.username || 'You'}
      oppName={AI_LEVELS[level]?.label || 'Rival AI'}
      myHp={myHp}
      oppHp={oppHp}
      timeLeft={timeLeft}
      active={phase === 'play'}
      attackTick={attackTick}
      oppWords={oppStats.words}
      oppWpm={oppStats.wpm}
      onKeyCount={({ correct, errors }) => {
        stateRef.current.myCorrect = correct
        stateRef.current.myErrors = errors
      }}
      onWordComplete={({ damage, wordsDone, word, correct, errors }) => {
        const s = stateRef.current
        if (s.ended) return
        s.myWords = wordsDone
        s.myCorrect = correct
        s.myErrors = errors
        s.oppHp = Math.max(0, s.oppHp - damage)
        s.seq++
        setOppHp(s.oppHp)
        setAttackTick({ seq: s.seq, side: 'me', damage, word })
        if (s.oppHp <= 0) finishMatch('you')
      }}
    />
  )
}
