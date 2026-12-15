import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Volume2, VolumeX, Pause, Play, RotateCcw, Trophy, Skull, Swords } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { configureSound, sfx } from '../lib/sound'
import { AI_LEVELS } from './registry'

/** Shared shell for every game: start screen + difficulty (AI level), pause, mute, results, replay, saving. */
export default function GameFrame({ game, Impl }) {
  const { me, applyReward } = useAuth(); const nav = useNavigate()
  const [phase, setPhase] = useState('menu')           // menu | playing | over
  const [level, setLevel] = useState('intermediate')
  const [run, setRun] = useState(0)
  const [muted, setMuted] = useState(false); const [paused, setPaused] = useState(false)
  const [result, setResult] = useState(null)
  const ctrl = useRef({ paused: false, ended: false })
  const st = useRef({ correct: 0, errors: 0, t0: 0 })

  const stats = useRef({
    ok: () => { st.current.correct++ }, bad: () => { st.current.errors++ },
    get: () => ({ ...st.current }),
  }).current

  useEffect(() => { configureSound({ enabled: me.settings.sound_on && !muted }); return () => configureSound({ enabled: me.settings.sound_on }) }, [muted, me.settings.sound_on])

  const start = useCallback(() => {
    st.current = { correct: 0, errors: 0, t0: performance.now() }
    ctrl.current = { paused: false, ended: false }
    setPaused(false); setResult(null); setRun(r => r + 1); setPhase('playing')
  }, [])

  const end = useCallback(async (outcome, score = 0) => {
    if (ctrl.current.ended) return
    ctrl.current.ended = true
    const s = st.current, secs = Math.max(1, (performance.now() - s.t0) / 1000)
    outcome === 'win' ? sfx.win() : sfx.lose()
    const local = { outcome, score: Math.max(0, Math.round(score)), correct: s.correct, errors: s.errors, secs,
      wpm: Math.round(((s.correct / 5) / (secs / 60)) * 10) / 10, accuracy: s.correct + s.errors ? Math.round((s.correct / (s.correct + s.errors)) * 1000) / 10 : 0 }
    setResult({ ...local, saving: true }); setPhase('over')
    if (s.correct < 5) { setResult({ ...local, tooShort: true }); return }
    try {
      const r = await api('/games/records', { method: 'POST', body: { game_id: game.id, outcome, score: local.score, correct_chars: s.correct, incorrect_chars: s.errors, duration_sec: secs, opponent: level } })
      setResult({ ...local, xp: r.xp_earned }); applyReward(r)
    } catch (e) { setResult({ ...local, saveErr: e.message }) }
  }, [game.id, level, applyReward])

  const togglePause = useCallback(() => { if (phase !== 'playing') return; ctrl.current.paused = !ctrl.current.paused; setPaused(ctrl.current.paused) }, [phase])
  useEffect(() => {
    const h = (e) => {
      if (e.key === 'Escape') togglePause()
      if (e.key === 'Enter' && phase === 'menu') start()
      if (e.key === 'Enter' && phase === 'over') start()
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [togglePause, phase, start])

  const ai = AI_LEVELS[level]
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button className="flex items-center gap-1 text-sm text-sky-300" onClick={() => nav('/arena')}><ArrowLeft size={16} />Game Arena</button>
        <div className="font-display text-xl font-extrabold" style={{ color: game.color }}>{game.name}</div>
        <div className="flex gap-1.5">
          {phase === 'playing' && <button className="btn-ghost !px-3 !py-1.5" onClick={togglePause} aria-label={paused ? 'Resume' : 'Pause'}>{paused ? <Play size={17} /> : <Pause size={17} />}</button>}
          <button className="btn-ghost !px-3 !py-1.5" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}>{muted || !me.settings.sound_on ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-soft" style={{ background: `linear-gradient(${game.sky[0]}, ${game.sky[1]})`, minHeight: 520 }}>
        {phase === 'playing' && <Impl key={run} game={game} level={level} ai={ai} stats={stats} ctrl={ctrl} end={end} />}

        {phase === 'menu' && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-ink-900/70 p-4 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass max-w-lg p-7 text-center">
              <h2 className="font-display text-3xl font-extrabold" style={{ color: game.color }}>{game.name}</h2>
              <p className="mt-2 text-white/75">{game.blurb}</p>
              <p className="mt-3 rounded-xl bg-white/10 p-3 text-sm text-white/70"><b>How to play:</b> {game.how}</p>
              <div className="mt-4 text-sm font-semibold text-white/60">Computer opponent difficulty</div>
              <div className="mt-1.5 flex justify-center gap-2">{Object.entries(AI_LEVELS).map(([k, v]) => <button key={k} onClick={() => setLevel(k)} className={`btn !px-3 !py-1.5 text-sm ${level === k ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}>{v.label.replace(' AI', '')}<span className="text-xs opacity-70">{v.wpm}wpm</span></button>)}</div>
              <button className="btn-primary mt-5 w-full" onClick={start}><Swords size={18} />Start game <span className="text-xs opacity-70">(Enter)</span></button>
              <p className="mt-2 text-xs text-white/40">Esc pauses · mute button top right</p>
            </motion.div>
          </div>)}

        {phase === 'playing' && paused && (
          <div className="absolute inset-0 z-30 grid place-items-center bg-black/60 backdrop-blur-sm"><div className="glass p-6 text-center"><div className="font-display text-3xl font-bold">Paused</div>
            <button className="btn-primary mt-4" onClick={togglePause}><Play size={17} />Resume (Esc)</button></div></div>)}

        {phase === 'over' && result && (
          <div className="absolute inset-0 z-30 grid place-items-center bg-ink-900/80 p-4 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass w-full max-w-md p-7 text-center">
              <div className={`mx-auto mb-2 grid h-20 w-20 place-items-center rounded-full ${result.outcome === 'win' ? 'bg-sun-400/25 text-sun-300' : 'bg-rose-500/20 text-rose-300'}`}>{result.outcome === 'win' ? <Trophy size={42} /> : <Skull size={40} />}</div>
              <h2 className="font-display text-4xl font-extrabold">{result.outcome === 'win' ? 'Victory!' : 'Defeat'}</h2>
              <div className="mt-1 text-white/60">Score <b className="text-white">{result.score}</b></div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">{[['WPM', result.wpm], ['Accuracy', result.accuracy + '%'], ['Errors', result.errors]].map(([l, v]) => <div key={l} className="rounded-xl bg-white/10 p-3"><div className="font-display text-2xl font-bold">{v}</div><div className="text-white/50">{l}</div></div>)}</div>
              <div className="mt-3 min-h-[1.5rem] text-sm">{result.saving ? <span className="text-white/50">Saving…</span> : result.tooShort ? <span className="text-white/50">Too short to earn XP — type a bit more next time.</span> : result.saveErr ? <span className="text-rose-300">Not saved: {result.saveErr}</span> : <span className="font-bold text-sun-300">+{result.xp} XP</span>}</div>
              <div className="mt-4 flex justify-center gap-3"><button className="btn-ghost" onClick={() => nav('/arena')}><ArrowLeft size={17} />Arena</button><button className="btn-primary" onClick={start}><RotateCcw size={17} />Play again</button></div>
            </motion.div>
          </div>)}
      </div>
    </div>
  )
}
