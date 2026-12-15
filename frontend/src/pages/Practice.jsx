import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Keyboard, RotateCcw, CalendarCheck, Play } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { sfx } from '../lib/sound'
import { useTypingEngine } from '../lib/useTypingEngine'
import { PRACTICE_MODES } from '../lib/texts'
import { Card, PageHeader, ErrorNote } from '../components/ui'
import TypingArea from '../components/TypingArea'
import { LiveStats } from './Lessons'
import { KeyboardViz } from '../components/KeyboardViz'

export default function Practice() {
  const [sp] = useSearchParams(); const daily = sp.get('daily') === '1'
  const { applyReward } = useAuth()
  const [mode, setMode] = useState('words'); const [text, setText] = useState(''); const [result, setResult] = useState(null)
  const [err, setErr] = useState(''); const [started, setStarted] = useState(false); const [showKb, setShowKb] = useState(true)
  const [dayInfo, setDayInfo] = useState(null)

  const newText = useCallback(async (m = mode) => {
    setResult(null); setErr('')
    if (daily) { const d = dayInfo || await api('/daily'); setDayInfo(d); setText(d.text) } else setText(PRACTICE_MODES[m].make())
  }, [mode, daily, dayInfo])
  useEffect(() => { newText() }, [daily]) // eslint-disable-line

  const onComplete = useCallback(async (s) => {
    try {
      const body = daily ? { mode: 'daily', ref: dayInfo?.date } : { mode: 'practice', ref: mode }
      const r = await api('/results', { method: 'POST', body: { ...body, correct_chars: s.correct, incorrect_chars: s.incorrect, duration_sec: Math.max(1, s.elapsed), consistency: s.consistency } })
      setResult({ ...r, stats: s }); applyReward(r)
    } catch (e) { setErr(e.message); setResult({ stats: s }) }
  }, [daily, dayInfo, mode, applyReward])
  const engine = useTypingEngine({ text, active: !result, onComplete, onKey: ({ ok }) => { setStarted(true); ok ? sfx.key() : sfx.error() } })

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader icon={daily ? CalendarCheck : Keyboard} title={daily ? 'Daily challenge' : 'Typing practice'} subtitle={daily ? 'Reach 95% accuracy for bonus XP.' : 'Pick a mode and just start typing — no clicking needed.'} />
      {!daily && <div className="flex flex-wrap gap-2">{Object.entries(PRACTICE_MODES).map(([id, m]) => <button key={id} onClick={() => { setMode(id); setText(m.make()); setResult(null) }} className={`btn !py-1.5 text-sm ${mode === id ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}>{m.label}</button>)}</div>}
      <Card>
        {!started && !result && <p className="mb-3 flex items-center gap-2 text-sky-300"><Play size={16} />Start typing the first letter to begin the timer.</p>}
        <div className="max-h-64 overflow-y-auto rounded-xl bg-ink-900/60 p-4">{text && <TypingArea text={text} engine={engine} />}</div>
        <LiveStats stats={engine.stats} className="mt-3" />
      </Card>
      {result ? (
        <Card className="space-y-3 text-center"><ErrorNote>{err}</ErrorNote>
          <h2 className="font-display text-2xl font-bold">{result.daily_bonus ? '🎉 Daily challenge complete!' : 'Session complete'}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-sm">
            {[['WPM', result.stats.wpm], ['Accuracy', result.stats.accuracy + '%'], ['Consistency', result.stats.consistency + '%'], ['Peak WPM', result.stats.peakWpm]].map(([l, v]) => <div key={l} className="rounded-xl bg-white/10 p-3"><div className="font-display text-2xl font-bold">{v}</div><div className="text-white/50">{l}</div></div>)}</div>
          {daily && !result.daily_bonus && <p className="text-sun-300">Bonus needs 95%+ accuracy on a full pass (or it's already claimed today).</p>}
          {result.xp_earned !== undefined && <p className="text-sun-300">+{result.xp_earned} XP</p>}
          <button className="btn-primary mx-auto" onClick={() => { setStarted(false); newText() }}><RotateCcw size={17} />{daily ? 'Try again' : 'New text'}</button></Card>
      ) : <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="btn-ghost" onClick={() => { engine.reset(); setStarted(false) }}><RotateCcw size={17} />Restart</button>
        <button className="btn-ghost text-sm" onClick={() => setShowKb(!showKb)}>{showKb ? 'Hide' : 'Show'} keyboard</button></div>}
      {showKb && !result && <Card><KeyboardViz target={engine.current} wrongKey={engine.wrong?.char} compact /></Card>}
    </div>
  )
}
