import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { GraduationCap, Lock, CheckCircle2, Play, RotateCcw, ArrowRight, ArrowLeft, Eye, EyeOff, Keyboard, Hand } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { sfx } from '../lib/sound'
import { useTypingEngine } from '../lib/useTypingEngine'
import { describeChar, FINGERS } from '../lib/fingers'
import { Card, PageHeader, Spinner, ErrorNote } from '../components/ui'
import TypingArea from '../components/TypingArea'
import { KeyboardViz, HandsViz, FingerLegend } from '../components/KeyboardViz'

export function LiveStats({ stats, className = '' }) {
  const items = [['WPM', stats.wpm], ['CPM', stats.cpm], ['Accuracy', stats.accuracy + '%'], ['Errors', stats.incorrect], ['Time', Math.round(stats.elapsed) + 's']]
  return <div className={`grid grid-cols-5 gap-2 text-center ${className}`}>{items.map(([l, v]) => <div key={l} className="rounded-xl bg-white/10 px-2 py-2"><div className="font-display text-xl font-bold leading-none">{v}</div><div className="mt-1 text-[11px] uppercase tracking-wide text-white/50">{l}</div></div>)}</div>
}

function LessonPlayer({ lesson, stage, nextLesson, onExit, onOpen }) {
  const { applyReward } = useAuth()
  const [phase, setPhase] = useState('intro') // intro | typing | result
  const [guide, setGuide] = useState(stage.id <= 3)
  const [pressed, setPressed] = useState(null)
  const [result, setResult] = useState(null); const [err, setErr] = useState('')
  const timer = useRef()
  const onKey = useCallback(({ ok, ch }) => {
    if (ok) { sfx.key(); setPressed(ch); clearTimeout(timer.current); timer.current = setTimeout(() => setPressed(null), 140) } else sfx.error()
  }, [])
  const onComplete = useCallback(async (s) => {
    setPhase('result'); setErr('')
    try {
      const r = await api('/results', { method: 'POST', body: { mode: 'lesson', ref: lesson.id, correct_chars: s.correct, incorrect_chars: s.incorrect, duration_sec: Math.max(1, s.elapsed), consistency: s.consistency } })
      setResult({ ...r, stats: s }); applyReward(r)
    } catch (e) { setErr(e.message); setResult({ stats: s, offline: true }) }
  }, [lesson.id, applyReward])
  const engine = useTypingEngine({ text: lesson.text, active: phase === 'typing', onKey, onComplete })
  useEffect(() => { setPhase('intro'); setResult(null) }, [lesson.id])
  useEffect(() => {
    const h = (e) => { if (e.key === 'Enter' && phase === 'intro') setPhase('typing') }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [phase])
  const cur = engine.current
  const d = cur ? describeChar(cur) : null

  if (phase === 'intro') return (
    <Card className="space-y-5">
      <button className="flex items-center gap-1 text-sm text-sky-300" onClick={onExit}><ArrowLeft size={16} />All lessons</button>
      <div><div className="text-sm font-bold uppercase tracking-wide text-sun-300">Stage {stage.id} · {stage.name}</div><h2 className="font-display text-3xl font-extrabold">{lesson.title}</h2></div>
      <p className="max-w-2xl text-white/75">{stage.explain}</p>
      {lesson.tip && <p className="rounded-xl bg-sky-400/15 px-4 py-2 text-sky-200">💡 {lesson.tip}</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <div><h3 className="mb-2 font-display font-bold">Finger placement</h3>
          <KeyboardViz target={lesson.keys?.[0] && lesson.keys.length <= 8 ? lesson.keys[0] : undefined} compact /><div className="mt-3"><FingerLegend /></div></div>
        <div><h3 className="mb-2 font-display font-bold">You'll type</h3><p className="rounded-xl bg-ink-900/60 p-4 font-mono text-white/80">{lesson.text}</p>
          <p className="mt-3 text-sm text-white/60">Pass mark: <b className="text-leaf-300">{stage.required_accuracy}% accuracy</b>. The cursor only moves when you press the right key.</p></div>
      </div>
      <button className="btn-primary" onClick={() => setPhase('typing')}><Play size={18} />Start typing <span className="text-xs opacity-70">(Enter)</span></button>
    </Card>
  )

  if (phase === 'result') {
    const s = result?.stats
    return (
      <Card className="mx-auto max-w-2xl space-y-4 text-center">
        {!result ? <Spinner label="Saving your result…" /> : (<>
          <ErrorNote>{err && `Couldn't save progress: ${err}`}</ErrorNote>
          <motion.div initial={{ scale: 0.7 }} animate={{ scale: 1 }} className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${result.passed ? 'bg-leaf-500/25 text-leaf-300' : 'bg-rose-500/20 text-rose-300'}`}>{result.passed ? <CheckCircle2 size={44} /> : <RotateCcw size={40} />}</motion.div>
          <h2 className="font-display text-3xl font-extrabold">{result.passed ? 'Lesson complete!' : result.offline ? 'Finished' : `Need ${result.required_accuracy}% accuracy`}</h2>
          <LiveStats stats={s} />
          {result.stage_completed && <p className="rounded-xl bg-sun-500/15 p-3 font-bold text-sun-300">🎓 Stage {result.stage_completed} complete! Next stage unlocked.</p>}
          {result.xp_earned > 0 && <p className="text-sun-300">+{result.xp_earned} XP</p>}
          {!result.passed && !result.offline && <p className="text-white/60">{s.accuracy < result.required_accuracy ? 'Slow down a little — accuracy matters more than speed here.' : 'Finish the whole text to pass.'}</p>}
          <div className="flex flex-wrap justify-center gap-3">
            <button className="btn-ghost" onClick={onExit}><ArrowLeft size={17} />Lessons</button>
            <button className="btn-ghost" onClick={() => { engine.reset(); setResult(null); setPhase('typing') }}><RotateCcw size={17} />Try again</button>
            {result.passed && nextLesson && <button className="btn-primary" onClick={() => onOpen(nextLesson.id)}>Next lesson<ArrowRight size={17} /></button>}
          </div></>)}
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><button className="flex items-center gap-1 text-sm text-sky-300" onClick={onExit}><ArrowLeft size={16} />Exit lesson</button>
        <button className="btn-ghost !py-1.5 text-sm" onClick={() => setGuide(!guide)}>{guide ? <EyeOff size={16} /> : <Eye size={16} />}{guide ? 'Hide' : 'Show'} finger guide</button></div>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-bold">{lesson.title}</h2>
          <div className="h-2 w-40 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-sky-400 to-leaf-400 transition-all" style={{ width: (engine.pos / lesson.text.length) * 100 + '%' }} /></div></div>
        <div className="max-h-48 overflow-y-auto rounded-xl bg-ink-900/60 p-4"><TypingArea text={lesson.text} engine={engine} /></div>
        <LiveStats stats={engine.stats} className="mt-3" />
      </Card>
      {guide && (
        <Card className="grid items-center gap-6 lg:grid-cols-2">
          <div className="text-center"><div className="mb-1 text-sm text-white/50">Next key</div>
            <motion.div key={engine.pos} initial={{ scale: 0.8 }} animate={{ scale: 1 }} className={`mx-auto mb-2 grid h-24 w-24 place-items-center rounded-2xl font-mono text-5xl font-extrabold text-ink-900 ${engine.wrong ? 'bg-rose-400' : ''}`} style={!engine.wrong && d ? { background: FINGERS[d.finger].color } : undefined}>{cur === ' ' ? '␣' : cur}</motion.div>
            {engine.wrong && <div className="font-bold text-rose-300">Wrong key — try again</div>}
            <HandsViz target={cur} wrong={!!engine.wrong} /></div>
          <KeyboardViz target={cur} wrongKey={engine.wrong?.char} pressed={pressed} compact />
        </Card>)}
    </div>
  )
}

export default function Lessons() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [tab, setTab] = useState('lessons'); const [hover, setHover] = useState(null)
  const load = useCallback(() => api('/lessons').then(setData).catch(e => setErr(e.message)), [])
  const { me } = useAuth()
  useEffect(() => { load() }, [load, me.completed_lessons.length])
  const activeId = sp.get('lesson')
  if (err) return <ErrorNote>{err}</ErrorNote>
  if (!data) return <Spinner />
  const all = data.stages.flatMap(s => s.lessons.map(l => ({ ...l, stageObj: s })))
  const active = all.find(l => l.id === activeId)
  if (active && active.unlocked) {
    const i = all.findIndex(l => l.id === active.id); const nx = all[i + 1]
    return <div className="mx-auto max-w-5xl"><LessonPlayer key={active.id} lesson={active} stage={active.stageObj} nextLesson={nx?.unlocked || true ? nx : null}
      onExit={() => { setSp({}); load() }} onOpen={(id) => { load().then(() => setSp({ lesson: id })) }} /></div>
  }
  const hd = hover ? describeChar(hover) : null
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon={GraduationCap} title="Type-Smart Academy" subtitle="Master your keyboard — learn which finger presses which key." />
      <div className="mb-5 flex gap-2">
        {[['lessons', 'Lessons', GraduationCap], ['chart', 'Finger chart', Hand]].map(([id, label, Icon]) => <button key={id} onClick={() => setTab(id)} className={`btn ${tab === id ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}><Icon size={17} />{label}</button>)}
      </div>
      {tab === 'chart' ? (
        <Card className="space-y-5"><p className="text-white/70">Hover any key to see its finger. Rest your fingers on the home row — the little bars on <b>F</b> and <b>J</b> mark where your index fingers belong.</p>
          <KeyboardViz target={hover || undefined} onHover={setHover} /><FingerLegend />
          <div className="grid items-center justify-items-center gap-3"><HandsViz target={hover || undefined} />{hd && <p className="text-white/70">Key <b className="font-mono uppercase">{hover}</b> → {FINGERS[hd.finger].name}</p>}</div></Card>
      ) : (
        <div className="space-y-5">
          {data.stages.map(st => (
            <Card key={st.id} className={st.unlocked ? '' : 'opacity-60'}>
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-sky-400/25 font-display font-bold text-sky-200">{st.id}</span><h2 className="font-display text-xl font-bold">{st.name}</h2>
                  {st.completed && <CheckCircle2 className="text-leaf-400" size={20} />}{!st.unlocked && <Lock className="text-white/50" size={18} />}</div>
                  <p className="mt-1 max-w-2xl text-sm text-white/60">{st.explain}</p></div>
                <div className="text-right text-sm text-white/60"><div>{st.completed_count}/{st.lessons.length} complete</div><div>Pass: {st.required_accuracy}% · +{st.xp_reward} XP</div></div>
              </div>
              {!st.unlocked && <p className="mb-2 text-sm text-sun-300">Finish Stage {st.id - 1} to unlock.</p>}
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {st.lessons.map(l => (
                  <button key={l.id} disabled={!l.unlocked} onClick={() => setSp({ lesson: l.id })} className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition ${l.completed ? 'border-leaf-400/50 bg-leaf-500/10' : l.unlocked ? 'border-sky-400/40 bg-sky-400/10 hover:bg-sky-400/20' : 'cursor-not-allowed border-white/10 bg-white/5'}`}>
                    <div><div className="font-bold">{l.title}</div><div className="text-xs text-white/50">{l.kind === 'test' ? 'Typing test' : 'Practice'}{l.attempts ? ` · best ${l.best_accuracy}% / ${l.best_wpm} WPM` : ''}</div></div>
                    {l.completed ? <CheckCircle2 size={20} className="shrink-0 text-leaf-400" /> : l.unlocked ? <Play size={18} className="shrink-0 text-sky-300" /> : <Lock size={16} className="shrink-0 text-white/40" />}
                  </button>))}
              </div>
            </Card>))}
        </div>)}
    </div>
  )
}
