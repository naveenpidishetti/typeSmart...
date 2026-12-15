import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Swords, Users, Link2, Shuffle, Copy, Crown, Play, RotateCcw, Bot, Wifi, LogOut, Loader2 } from 'lucide-react'
import { api, getToken, wsUrl } from '../lib/api'
import { useAuth } from '../lib/auth'
import { sfx } from '../lib/sound'
import { useTypingEngine } from '../lib/useTypingEngine'
import { makeSentences } from '../lib/texts'
import { AI_LEVELS } from '../games/registry'
import { Card, PageHeader, ErrorNote } from '../components/ui'
import TypingArea from '../components/TypingArea'
import Avatar from '../components/Avatar'

const COLORS = ['#6cc5f0', '#ff9fc0', '#8fd07a', '#ffbf6b']
const place = (n) => ['1st', '2nd', '3rd', '4th'][n - 1] || n + 'th'

/* ───────────── Offline: race a computer opponent ───────────── */
function OfflineRace() {
  const { applyReward } = useAuth()
  const [level, setLevel] = useState('intermediate'); const [text, setText] = useState(''); const [phase, setPhase] = useState('menu')
  const [count, setCount] = useState(3); const [res, setRes] = useState(null); const [, tick] = useState(0)
  const R = useRef({ ai: 0, t0: 0, over: false, aiDone: null })
  const ai = AI_LEVELS[level]

  const finish = useCallback(async (winner, s) => {
    if (R.current.over) return; R.current.over = true
    const out = { winner, stats: s, aiProgress: Math.min(1, R.current.ai / text.length) }
    setRes(out); setPhase('over')
    winner === 'you' ? sfx.win() : sfx.lose()
    if (s.correct >= 5) { try { const r = await api('/results', { method: 'POST', body: { mode: 'practice', ref: 'vs-ai', correct_chars: s.correct, incorrect_chars: s.incorrect, duration_sec: Math.max(1, s.elapsed), consistency: s.consistency } }); setRes({ ...out, xp: r.xp_earned }); applyReward(r) } catch {} }
  }, [text, applyReward])
  const engine = useTypingEngine({ text, active: phase === 'run', onComplete: (s) => finish(R.current.over ? 'ai' : 'you', s), onKey: ({ ok }) => ok ? sfx.key() : sfx.error() })

  const start = () => { setText(makeSentences(2)); R.current = { ai: 0, t0: 0, over: false }; setCount(3); setPhase('count'); setRes(null) }
  useEffect(() => {
    if (phase !== 'count') return
    if (count <= 0) { setPhase('run'); R.current.t0 = performance.now(); return }
    const id = setTimeout(() => setCount(c => c - 1), 800); return () => clearTimeout(id)
  }, [phase, count])
  useEffect(() => {
    if (phase !== 'run') return
    let last = performance.now(), stall = 0
    const id = setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000; last = now
      stall = Math.max(0, stall - dt)
      if (stall <= 0 && Math.random() < (1 - ai.acc) * dt * 4) stall = 0.6        // AI mistakes cost it time
      if (stall <= 0) R.current.ai += ai.wpm * 5 / 60 * dt
      if (R.current.ai >= text.length && !R.current.over) finish('ai', engine.getStats())
      tick(n => n + 1)
    }, 80)
    return () => clearInterval(id)
  }, [phase, ai, text, finish]) // eslint-disable-line

  const mine = text ? engine.pos / text.length : 0, theirs = text ? Math.min(1, R.current.ai / text.length) : 0
  return (
    <div className="space-y-4">
      {phase === 'menu' && <Card className="space-y-4"><div className="flex items-center gap-2"><Bot className="text-sky-300" /><h2 className="font-display text-xl font-bold">Race a computer opponent</h2></div>
        <p className="text-white/70">Works offline — no server needed to race. The AI types at a fixed speed with occasional mistakes. Your result still counts toward XP when you're logged in.</p>
        <div className="flex flex-wrap gap-2">{Object.entries(AI_LEVELS).map(([k, v]) => <button key={k} onClick={() => setLevel(k)} className={`btn ${level === k ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}>{v.label}<span className="text-xs opacity-70">{v.wpm} wpm · {Math.round(v.acc * 100)}%</span></button>)}</div>
        <button className="btn-primary" onClick={start}><Play size={18} />Start race</button></Card>}
      {phase !== 'menu' && (
        <Card className="space-y-4">
          {phase === 'count' && <div className="py-6 text-center font-display text-7xl font-extrabold text-sun-300">{count > 0 ? count : 'GO!'}</div>}
          {[['You', mine, '#6cc5f0'], [`${ai.label} (${ai.wpm} wpm)`, theirs, '#ff9fc0']].map(([n, p, c]) => <div key={n}><div className="mb-1 flex justify-between text-sm font-bold"><span>{n}</span><span>{Math.round(p * 100)}%</span></div><div className="h-4 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-[width] duration-100" style={{ width: p * 100 + '%', background: c }} /></div></div>)}
          <div className="rounded-xl bg-ink-900/60 p-4">{text && <TypingArea text={text} engine={engine} />}</div>
          {phase === 'over' && res && <div className="space-y-2 text-center"><div className={`font-display text-3xl font-extrabold ${res.winner === 'you' ? 'text-sun-300' : 'text-rose-300'}`}>{res.winner === 'you' ? 'You beat the computer!' : 'The computer won this one'}</div>
            <div className="text-white/70">{res.stats.wpm} WPM · {res.stats.accuracy}% accuracy{res.xp ? ` · +${res.xp} XP` : ''}</div>
            <div className="flex justify-center gap-3"><button className="btn-primary" onClick={start}><RotateCcw size={17} />Race again</button><button className="btn-ghost" onClick={() => setPhase('menu')}>Change level</button></div></div>}
        </Card>)}
    </div>
  )
}

/* ───────────── Online: live room ───────────── */
function Room({ code, onLeave }) {
  const { me, refresh, setReward } = useAuth()
  const [state, setState] = useState(null); const [err, setErr] = useState(''); const [text, setText] = useState(''); const [count, setCount] = useState(null)
  const [results, setResults] = useState(null); const [conn, setConn] = useState('connecting'); const [copied, setCopied] = useState('')
  const ws = useRef(null); const counts = useRef({ c: 0, e: 0 }); const lastSend = useRef(0)

  useEffect(() => {
    const sock = new WebSocket(wsUrl(`/ws/rooms/${code}?token=${encodeURIComponent(getToken() || '')}`)); ws.current = sock
    sock.onopen = () => setConn('open')
    sock.onclose = (e) => { setConn('closed'); if (e.code >= 4400) setErr(prev => prev || 'Could not join this room.') }
    sock.onmessage = (ev) => {
      const m = JSON.parse(ev.data)
      if (m.type === 'state') { setState(m); if (m.status === 'waiting') { setResults(null); setText(''); setCount(null) } }
      else if (m.type === 'countdown') { setCount(m.n); sfx.click() }
      else if (m.type === 'start') { counts.current = { c: 0, e: 0 }; setResults(null); setCount(null); setText(m.text); sfx.big() }
      else if (m.type === 'results') {
        setResults(m); const mine = m.players.find(p => p.id === me.id)
        refresh().then(d => { if (mine?.award && (mine.award.leveled_up || mine.award.new_achievements?.length)) setReward({ xp_earned: mine.xp, leveled_up: mine.award.leveled_up, new_level: mine.award.new_level, level: d.level, new_achievements: mine.award.new_achievements }) }).catch(() => {})
        mine?.place === 1 ? sfx.win() : sfx.lose()
      } else if (m.type === 'error') setErr(m.message)
    }
    const ping = setInterval(() => sock.readyState === 1 && sock.send('{"type":"ping"}'), 20000)
    return () => { clearInterval(ping); sock.onclose = null; sock.close() }
  }, [code]) // eslint-disable-line

  const send = (o) => ws.current?.readyState === 1 && ws.current.send(JSON.stringify(o))
  const playing = state?.status === 'playing' && !!text
  const onKey = useCallback(({ ok }) => {
    ok ? (counts.current.c++, sfx.key()) : (counts.current.e++, sfx.error())
    const now = performance.now()
    if (now - lastSend.current > 120) { lastSend.current = now; send({ type: 'progress', correct: counts.current.c, errors: counts.current.e }) }
  }, [])
  const onComplete = useCallback(() => { send({ type: 'progress', correct: counts.current.c, errors: counts.current.e }); send({ type: 'finish' }) }, [])
  const engine = useTypingEngine({ text, active: playing && !results, onKey, onComplete })
  useEffect(() => { if (playing && engine.pos > 0) { const t = setTimeout(() => send({ type: 'progress', correct: counts.current.c, errors: counts.current.e }), 160); return () => clearTimeout(t) } }, [engine.pos, playing])

  const link = `${location.origin}/multiplayer?join=${code}`
  const copy = (what, val) => { navigator.clipboard?.writeText(val).then(() => { setCopied(what); setTimeout(() => setCopied(''), 1800) }) }
  const players = state?.players || []; const isHost = state?.host_id === me.id; const connected = players.filter(p => p.connected).length
  const mineLive = players.find(p => p.id === me.id)

  if (err && !state) return <Card className="space-y-3"><ErrorNote>{err}</ErrorNote><button className="btn-primary" onClick={onLeave}>Back</button></Card>
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="text-sm text-white/50">Room code</div><div className="font-mono text-3xl font-extrabold tracking-[0.3em] text-sun-300">{code}</div></div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost text-sm" onClick={() => copy('code', code)}><Copy size={16} />{copied === 'code' ? 'Copied!' : 'Copy code'}</button>
          <button className="btn-ghost text-sm" onClick={() => copy('link', link)}><Link2 size={16} />{copied === 'link' ? 'Copied!' : 'Copy invite link'}</button>
          <button className="btn-ghost text-sm" onClick={onLeave}><LogOut size={16} />Leave</button>
        </div>
        <div className={`flex items-center gap-1.5 text-sm ${conn === 'open' ? 'text-leaf-300' : 'text-rose-300'}`}><Wifi size={15} />{conn === 'open' ? 'Live' : conn === 'connecting' ? 'Connecting…' : 'Disconnected'}</div>
      </Card>
      <ErrorNote>{err}</ErrorNote>

      {state && (
        <Card className="space-y-3"><div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-display text-lg font-bold"><Users size={18} />Players ({players.length}/{state.max_players})</h3>
          <span className="text-sm text-white/50">{state.status === 'waiting' ? 'Waiting room' : state.status === 'countdown' ? 'Starting…' : state.status === 'playing' ? 'Race in progress' : 'Finished'}</span></div>
          {players.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3"><Avatar name={p.avatar} size={40} />
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-sm"><b className="truncate">{p.name}{p.id === me.id && ' (you)'}</b>{p.host && <Crown size={14} className="text-sun-300" />}{!p.connected && <span className="text-xs text-rose-300">disconnected</span>}
                <span className="ml-auto text-white/60">{state.status !== 'waiting' ? `${p.wpm} WPM · ${p.accuracy}%` : ''}</span></div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-[width] duration-150" style={{ width: p.progress * 100 + '%', background: COLORS[i % 4] }} /></div></div>
              {p.finished && <span className="rounded-full bg-leaf-500/25 px-2 py-0.5 text-xs font-bold text-leaf-300">{place(p.place || 1)}</span>}
            </div>))}
          {state.status === 'waiting' && (
            <div className="rounded-xl bg-white/5 p-4 text-center">
              {connected < state.min_players ? <div className="flex flex-col items-center gap-2 py-2 text-white/70"><Loader2 className="animate-spin text-sky-300" /><div className="font-bold">Waiting for opponents…</div><div className="text-sm">Share the code <b className="font-mono text-sun-300">{code}</b> or the invite link. The race needs at least {state.min_players} players.</div></div>
                : isHost ? <button className="btn-primary" onClick={() => send({ type: 'start' })}><Play size={18} />Start race ({connected} players)</button> : <div className="text-white/70">Waiting for the host to start the race…</div>}
            </div>)}
        </Card>)}

      {count !== null && state?.status === 'countdown' && <div className="py-4 text-center font-display text-8xl font-extrabold text-sun-300">{count}</div>}
      {playing && (
        <Card><div className="mb-2 flex justify-between text-sm text-white/60"><span>Type the passage — first to finish wins</span><span>{engine.stats.wpm} WPM · {engine.stats.accuracy}%</span></div>
          <div className="max-h-60 overflow-y-auto rounded-xl bg-ink-900/60 p-4"><TypingArea text={text} engine={engine} /></div>
          {mineLive?.finished && <p className="mt-3 text-center font-bold text-leaf-300">You finished {place(mineLive.place || 1)}! Waiting for the others…</p>}</Card>)}

      {results && (
        <Card className="space-y-3 text-center"><h3 className="font-display text-2xl font-extrabold">Match results</h3>
          <div className="space-y-2">{results.players.map(p => <div key={p.id} className={`flex items-center gap-3 rounded-xl p-3 ${p.id === me.id ? 'bg-sky-400/15' : 'bg-white/5'}`}><span className="w-10 font-display text-xl font-extrabold text-sun-300">{place(p.place)}</span><Avatar name={p.avatar} size={36} /><b className="flex-1 truncate text-left">{p.name}</b><span className="text-sm text-white/70">{p.wpm} WPM · {p.accuracy}%</span><span className="w-16 text-right text-sm font-bold text-sun-300">+{p.xp} XP</span></div>)}</div>
          {isHost ? <button className="btn-primary mx-auto" onClick={() => send({ type: 'rematch' })}><RotateCcw size={17} />Rematch</button> : <p className="text-sm text-white/50">The host can start a rematch.</p>}</Card>)}
    </div>
  )
}

function Online() {
  const [sp, setSp] = useSearchParams(); const [code, setCode] = useState(sp.get('join')?.toUpperCase() || ''); const [room, setRoom] = useState(null)
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(''); const [open, setOpen] = useState([])
  const loadOpen = useCallback(() => api('/rooms/public/open').then(setOpen).catch(() => {}), [])
  useEffect(() => { if (!room) { loadOpen(); const id = setInterval(loadOpen, 5000); return () => clearInterval(id) } }, [room, loadOpen])
  useEffect(() => { const j = sp.get('join'); if (j) { setRoom(j.toUpperCase()); setSp({}) } }, []) // eslint-disable-line
  const run = async (name, fn) => { setErr(''); setBusy(name); try { setRoom((await fn()).code) } catch (e) { setErr(e.message) } finally { setBusy('') } }
  const join = async () => { setErr(''); try { await api('/rooms/' + code.trim().toUpperCase()); setRoom(code.trim().toUpperCase()) } catch (e) { setErr(e.message) } }
  if (room) return <Room code={room} onLeave={() => { setRoom(null); setCode('') }} />
  return (
    <div className="space-y-4"><ErrorNote>{err}</ErrorNote>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-3"><Shuffle className="text-sky-300" /><h3 className="font-display text-lg font-bold">Random opponent</h3><p className="text-sm text-white/60">Join a public room or open one and wait for a real player to arrive.</p><button className="btn-primary w-full" disabled={!!busy} onClick={() => run('q', () => api('/rooms/quick', { method: 'POST' }))}>{busy === 'q' ? 'Finding…' : 'Find match'}</button></Card>
        <Card className="space-y-3"><Users className="text-leaf-400" /><h3 className="font-display text-lg font-bold">Create a room</h3><p className="text-sm text-white/60">Private room — invite friends with the code or link.</p><button className="btn-primary w-full" disabled={!!busy} onClick={() => run('c', () => api('/rooms', { method: 'POST', body: { public: false } }))}>Create room</button></Card>
        <Card className="space-y-3"><Link2 className="text-sakura-400" /><h3 className="font-display text-lg font-bold">Join with code</h3><input className="input text-center font-mono uppercase tracking-[0.3em]" maxLength={8} placeholder="ABCDE" value={code} onChange={e => setCode(e.target.value.toUpperCase())} /><button className="btn-primary w-full" disabled={code.length < 3} onClick={join}>Join room</button></Card>
      </div>
      <Card><h3 className="mb-2 font-display text-lg font-bold">Open public rooms</h3>{open.length === 0 ? <p className="text-white/50">No open rooms right now. Use “Find match” to open one.</p> : <div className="space-y-2">{open.map(r => <div key={r.code} className="flex items-center justify-between rounded-xl bg-white/5 p-3"><span className="font-mono font-bold tracking-widest">{r.code}</span><span className="text-sm text-white/60">{r.players}/{r.max_players} players</span><button className="btn-ghost !py-1.5 text-sm" onClick={() => setRoom(r.code)}>Join</button></div>)}</div>}</Card>
    </div>
  )
}

export default function Multiplayer() {
  const [tab, setTab] = useState('online')
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader icon={Swords} title="Multiplayer" subtitle="Race real players online, or train against a computer opponent offline." />
      <div className="mb-5 flex gap-2">{[['online', 'Online (real players)', Users], ['offline', 'Vs Computer', Bot]].map(([id, l, Icon]) => <button key={id} onClick={() => setTab(id)} className={`btn ${tab === id ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}><Icon size={17} />{l}</button>)}</div>
      {tab === 'online' ? <Online /> : <OfflineRace />}
    </div>
  )
}
