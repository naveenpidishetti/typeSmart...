import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Swords, Users, Link2, Shuffle, Copy, Crown, Play, RotateCcw, Bot, Wifi, LogOut, Loader2, Gamepad2, Keyboard } from 'lucide-react'
import { api, getToken, useRealtimeMultiplayer, wsUrl } from '../lib/api'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { sfx } from '../lib/sound'
import { useTypingEngine } from '../lib/useTypingEngine'
import { makeSentences } from '../lib/texts'
import { AI_LEVELS, GAMES, GAME_BY_ID } from '../games/registry'
import { GAME_IMPLS } from '../games/impls'
import { Card, PageHeader, ErrorNote, Spinner } from '../components/ui'
import TypingArea from '../components/TypingArea'
import Avatar from '../components/Avatar'
import { DuelArena, DuelVsAI, DUEL_DURATION_SEC, DUEL_MAX_HP } from '../components/DuelArena'

const COLORS = ['#6cc5f0', '#ff9fc0', '#8fd07a', '#ffbf6b']
const place = (n) => ['1st', '2nd', '3rd', '4th'][n - 1] || n + 'th'
const KIND_LABELS = { duel: 'Duel', survive: 'Survival', race: 'Racing', runner: 'Runner', tower: 'Tower', hoops: 'Basketball', hacker: 'Hacker' }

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

/* ───────────── Online: live room (WebSocket locally, Supabase Realtime in production) ───────────── */
function Room({ code, initialMeta, onLeave }) {
  const { me, refresh, setReward } = useAuth()
  const [state, setState] = useState(null); const [err, setErr] = useState(''); const [text, setText] = useState(''); const [count, setCount] = useState(null)
  const [results, setResults] = useState(null); const [conn, setConn] = useState('connecting'); const [copied, setCopied] = useState('')
  const [gameRun, setGameRun] = useState(0); const [gameEnded, setGameEnded] = useState(null)
  const [duelTimeLeft, setDuelTimeLeft] = useState(DUEL_DURATION_SEC); const [duelAttackTick, setDuelAttackTick] = useState(0)
  const ws = useRef(null); const counts = useRef({ c: 0, e: 0 }); const lastSend = useRef(0); const sendRef = useRef(() => {})
  const gameCtrl = useRef({ paused: false, ended: false }); const duelSeqRef = useRef(0)

  useEffect(() => {
    if (!useRealtimeMultiplayer) {
      let duelTimerId = null
      let duelStartTs = 0
      const sock = new WebSocket(wsUrl(`/ws/rooms/${code}?token=${encodeURIComponent(getToken() || '')}`)); ws.current = sock
      sock.onopen = () => setConn('open')
      sock.onclose = (e) => { setConn('closed'); if (e.code >= 4400) setErr(prev => prev || 'Could not join this room.') }
      sock.onmessage = (ev) => {
        const m = JSON.parse(ev.data)
        if (m.type === 'state') {
          setState(m)
          if (m.status === 'waiting') {
            if (duelTimerId) { clearInterval(duelTimerId); duelTimerId = null }
            setResults(null); setText(''); setCount(null); setGameEnded(null); setDuelTimeLeft(DUEL_DURATION_SEC); setDuelAttackTick(0)
            gameCtrl.current = { paused: false, ended: false }
          }
        }
        else if (m.type === 'countdown') { setCount(m.n); sfx.click() }
        else if (m.type === 'start') {
          counts.current = { c: 0, e: 0 }; gameCtrl.current = { paused: false, ended: false }
          duelStartTs = Date.now()
          if (duelTimerId) clearInterval(duelTimerId)
          if (m.mode === 'duel') {
            setDuelTimeLeft(DUEL_DURATION_SEC)
            duelTimerId = setInterval(() => setDuelTimeLeft(Math.max(0, DUEL_DURATION_SEC - (Date.now() - duelStartTs) / 1000)), 250)
          }
          setGameEnded(null); setResults(null); setCount(null); setText(m.text); setGameRun(r => r + 1); sfx.big()
        }
        else if (m.type === 'duel_hit') {
          setDuelAttackTick({ seq: ++duelSeqRef.current, side: m.attacker_id === me.id ? 'me' : 'opp', damage: m.damage, word: m.word || '' })
        }
        else if (m.type === 'results') {
          if (duelTimerId) { clearInterval(duelTimerId); duelTimerId = null }
          gameCtrl.current.ended = true
          setResults(m); const mine = m.players.find(p => p.id === me.id)
          refresh().then(d => { if (mine?.award && (mine.award.leveled_up || mine.award.new_achievements?.length)) setReward({ xp_earned: mine.xp, leveled_up: mine.award.leveled_up, new_level: mine.award.new_level, level: d.level, new_achievements: mine.award.new_achievements }) }).catch(() => {})
          mine?.place === 1 ? sfx.win() : sfx.lose()
        } else if (m.type === 'error') setErr(m.message)
      }
      sendRef.current = (o) => ws.current?.readyState === 1 && ws.current.send(JSON.stringify(o))
      const ping = setInterval(() => sock.readyState === 1 && sock.send('{"type":"ping"}'), 20000)
      return () => { if (duelTimerId) clearInterval(duelTimerId); clearInterval(ping); sock.onclose = null; sock.close() }
    }

    let cancelled = false
    let channel = null
    let duelTickId = null
    const timers = new Set()
    const playersMap = new Map()
    const race = {
      status: 'waiting', hostId: me.id, text: '', startTs: 0, finalized: false, maxPlayers: 4, minPlayers: 2, isPublic: false,
      mode: initialMeta?.mode === 'game' ? 'game' : initialMeta?.mode === 'duel' ? 'duel' : 'typing',
      gameId: initialMeta?.mode === 'game' ? (initialMeta?.game_id || 'battle') : null,
      difficulty: initialMeta?.difficulty || 'intermediate',
    }
    let latestPresentCount = 1

    const addTimer = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn() }, ms); timers.add(id); return id }
    const clearTimers = () => {
      timers.forEach(clearTimeout); timers.clear()
      if (duelTickId) { clearInterval(duelTickId); duelTickId = null }
    }

    const syncSnapshot = () => {
      const textLen = race.text ? race.text.length : 1
      const list = Array.from(playersMap.values()).map(p => ({
        ...p,
        host: p.id === race.hostId,
        progress: race.status === 'waiting' ? 0
          : race.mode === 'duel' ? Math.max(0, Math.min(1, (p.hp ?? DUEL_MAX_HP) / DUEL_MAX_HP))
          : race.mode === 'game' ? (p.finished ? 1 : Math.min(0.95, (p.correct || 0) / 150))
          : Math.min(1, (p.correct || 0) / textLen),
      }))
      setState({
        type: 'state', code, status: race.status, public: race.isPublic,
        mode: race.mode, game_id: race.gameId, difficulty: race.difficulty,
        host_id: race.hostId, max_players: race.maxPlayers, min_players: race.minPlayers,
        players: list, text_length: textLen,
      })
    }

    const finalizeRace = () => {
      if (race.finalized || race.status !== 'playing') return
      race.finalized = true
      clearTimers()
      const ps = Array.from(playersMap.values())
      let ordered
      if (race.mode === 'duel') {
        ordered = [...ps].sort((a, b) =>
          ((b.hp ?? DUEL_MAX_HP) - (a.hp ?? DUEL_MAX_HP)) ||
          ((b.wordsDone || 0) - (a.wordsDone || 0)) ||
          ((b.wpm || 0) - (a.wpm || 0)) ||
          a.id - b.id
        )
      } else {
        const finished = ps.filter(p => p.finished).sort((a, b) => {
          if (race.mode === 'game') {
            const aw = a.outcome === 'win' ? 0 : 1, bw = b.outcome === 'win' ? 0 : 1
            if (aw !== bw) return aw - bw
            if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0)
          }
          return (a.finishedAt ?? 0) - (b.finishedAt ?? 0) || a.id - b.id
        })
        const rest = ps.filter(p => !p.finished).sort((a, b) => (b.correct || 0) - (a.correct || 0) || a.id - b.id)
        ordered = [...finished, ...rest]
      }
      const rankings = ordered.map((p, idx) => ({
        id: p.id, name: p.name, avatar: p.avatar, place: idx + 1,
        wpm: p.wpm || 0, accuracy: p.accuracy ?? 100, finished: race.mode === 'duel' ? true : !!p.finished,
        outcome: race.mode === 'duel' ? (idx === 0 ? 'win' : 'lose') : (p.outcome || null),
        score: p.score || 0, hp: Math.max(0, p.hp ?? DUEL_MAX_HP), wordsDone: p.wordsDone || 0,
        correct: p.correct || 0, errors: p.errors || 0,
        durationSec: Math.max(1, p.finishedAt || ((Date.now() - race.startTs) / 1000)),
      }))
      channel?.send({ type: 'broadcast', event: 'race_over', payload: { rankings } })
    }

    const init = async () => {
      try {
        const info = await api('/rooms/' + code)
        if (cancelled) return
        race.hostId = info.host_id ?? me.id
        race.text = info.text || ''
        race.maxPlayers = info.max_players || 4
        race.minPlayers = info.min_players || 2
        race.isPublic = !!info.public
        if (info.mode === 'game' && info.game_id) {
          race.mode = 'game'; race.gameId = info.game_id; race.difficulty = info.difficulty || race.difficulty
        } else if (info.mode === 'duel') {
          race.mode = 'duel'; race.gameId = null
        }
        if (info.status === 'playing' || info.status === 'done') {
          setErr('This room has already started or finished.'); setConn('closed'); return
        }

        channel = supabase.channel(`typesmart:room:${code}`, {
          config: { broadcast: { self: true }, presence: { key: String(me.id) } },
        })

        channel.on('presence', { event: 'sync' }, () => {
          if (cancelled) return
          const ps = channel.presenceState()
          const present = []
          for (const entries of Object.values(ps)) {
            if (Array.isArray(entries) && entries.length) present.push(entries[entries.length - 1])
          }
          present.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0))
          latestPresentCount = present.length
          const presentIds = new Set(present.map(p => p.id))

          for (const p of present) {
            if (p.mode === 'game' && p.gameId) {
              race.mode = 'game'; race.gameId = p.gameId; race.difficulty = p.difficulty || race.difficulty
            } else if (p.mode === 'duel') {
              race.mode = 'duel'; race.gameId = null
            }
          }

          if (race.status === 'waiting') {
            for (const key of Array.from(playersMap.keys())) {
              if (!presentIds.has(key)) playersMap.delete(key)
            }
          } else {
            for (const p of playersMap.values()) p.connected = presentIds.has(p.id)
          }
          for (const p of present) {
            const cur = playersMap.get(p.id)
            if (cur) { cur.connected = true; cur.name = p.name; cur.avatar = p.avatar }
            else playersMap.set(p.id, {
              id: p.id, name: p.name, avatar: p.avatar, joinedAt: p.joinedAt || Date.now(),
              connected: true, correct: 0, errors: 0, wpm: 0, accuracy: 100, finished: false, finishedAt: null, place: null, xp: 0, outcome: null, score: 0, hp: DUEL_MAX_HP, wordsDone: 0,
            })
          }
          if (present.length && !presentIds.has(race.hostId)) race.hostId = present[0].id
          syncSnapshot()

          if (race.status === 'playing' && race.hostId === me.id) {
            const allDone = Array.from(playersMap.values()).every(p => p.finished || !p.connected)
            if (allDone) finalizeRace()
          }
        })

        channel.on('broadcast', { event: 'countdown_start' }, ({ payload }) => {
          if (cancelled) return
          race.status = 'countdown'; race.finalized = false
          if (payload?.text) race.text = payload.text
          if (payload?.hostId) race.hostId = payload.hostId
          if (payload?.mode) race.mode = payload.mode
          if (payload?.gameId !== undefined) race.gameId = payload.gameId
          if (payload?.difficulty) race.difficulty = payload.difficulty
          for (const p of playersMap.values()) {
            Object.assign(p, { correct: 0, errors: 0, wpm: 0, accuracy: 100, finished: false, finishedAt: null, place: null, xp: 0, outcome: null, score: 0, hp: DUEL_MAX_HP, wordsDone: 0 })
          }
          setDuelTimeLeft(DUEL_DURATION_SEC); setDuelAttackTick(0)
          setGameEnded(null); setResults(null); setText(''); setCount(3); syncSnapshot()
        })

        channel.on('broadcast', { event: 'countdown' }, ({ payload }) => {
          if (cancelled) return
          setCount(payload.n); sfx.click()
        })

        channel.on('broadcast', { event: 'race_start' }, ({ payload }) => {
          if (cancelled) return
          race.status = 'playing'; race.startTs = Date.now(); race.text = payload.text; race.finalized = false
          if (payload?.mode) race.mode = payload.mode
          if (payload?.gameId !== undefined) race.gameId = payload.gameId
          if (payload?.difficulty) race.difficulty = payload.difficulty
          counts.current = { c: 0, e: 0 }
          gameCtrl.current = { paused: false, ended: false }
          if (duelTickId) clearInterval(duelTickId)
          if (race.mode === 'duel') {
            setDuelTimeLeft(DUEL_DURATION_SEC)
            duelTickId = setInterval(() => {
              const left = Math.max(0, DUEL_DURATION_SEC - (Date.now() - race.startTs) / 1000)
              setDuelTimeLeft(left)
              if (left <= 0 && race.hostId === me.id) finalizeRace()
            }, 250)
          }
          setGameEnded(null); setResults(null); setCount(null); setText(payload.text); setGameRun(r => r + 1); sfx.big(); syncSnapshot()
        })

        channel.on('broadcast', { event: 'progress' }, ({ payload }) => {
          if (cancelled || !payload) return
          const p = playersMap.get(payload.id)
          if (p) {
            p.correct = Math.max(p.correct || 0, payload.correct || 0)
            p.errors = Math.max(p.errors || 0, payload.errors || 0)
            p.wpm = payload.wpm ?? p.wpm
            p.accuracy = payload.accuracy ?? p.accuracy
            syncSnapshot()
          }
        })

        channel.on('broadcast', { event: 'duel_hit' }, ({ payload }) => {
          if (cancelled || !payload || race.status !== 'playing') return
          const dmg = Math.max(1, Number(payload.damage || 15))
          const atk = playersMap.get(payload.attackerId)
          if (atk) {
            atk.correct = Math.max(atk.correct || 0, payload.correct || 0)
            atk.errors = Math.max(atk.errors || 0, payload.errors || 0)
            atk.wpm = payload.wpm ?? atk.wpm
            atk.accuracy = payload.accuracy ?? atk.accuracy
            atk.wordsDone = Math.max(atk.wordsDone || 0, payload.wordsDone || 0)
            atk.score = (atk.score || 0) + dmg * 10
          }
          let ko = false
          for (const p of playersMap.values()) {
            if (p.id !== payload.attackerId) {
              p.hp = Math.max(0, (p.hp ?? DUEL_MAX_HP) - dmg)
              if (p.hp <= 0) ko = true
            }
          }
          setDuelAttackTick({
            seq: ++duelSeqRef.current,
            side: payload.attackerId === me.id ? 'me' : 'opp',
            damage: dmg,
            word: payload.word || '',
          })
          syncSnapshot()
          if (ko && race.hostId === me.id) finalizeRace()
        })

        channel.on('broadcast', { event: 'player_finished' }, ({ payload }) => {
          if (cancelled || !payload) return
          const p = playersMap.get(payload.id)
          if (p && !p.finished) {
            p.correct = payload.correct ?? p.correct
            p.errors = payload.errors ?? p.errors
            p.wpm = payload.wpm ?? p.wpm
            p.accuracy = payload.accuracy ?? p.accuracy
            p.outcome = payload.outcome ?? p.outcome
            p.score = payload.score ?? p.score
            p.finished = true
            p.finishedAt = payload.finishedAt ?? ((Date.now() - race.startTs) / 1000)
            const doneCount = Array.from(playersMap.values()).filter(x => x.finished).length
            p.place = doneCount
            syncSnapshot()
          }
          if (race.hostId === me.id) {
            const allDone = Array.from(playersMap.values()).every(x => x.finished || !x.connected)
            if (allDone) finalizeRace()
          }
        })

        channel.on('broadcast', { event: 'race_over' }, async ({ payload }) => {
          if (cancelled || !payload?.rankings) return
          race.status = 'done'; race.finalized = true; clearTimers()
          gameCtrl.current.ended = true
          const rankings = payload.rankings.map(r => {
            const p = playersMap.get(r.id)
            if (p) Object.assign(p, { place: r.place, wpm: r.wpm, accuracy: r.accuracy, finished: r.finished, outcome: r.outcome, score: r.score, hp: r.hp, wordsDone: r.wordsDone })
            return { ...r, xp: p?.xp || 0 }
          })
          setResults({ type: 'results', players: rankings })
          syncSnapshot()

          const mine = rankings.find(r => r.id === me.id)
          if (mine) {
            mine.place === 1 ? sfx.win() : sfx.lose()
            try {
              const saved = await api(`/rooms/${code}/finish`, {
                method: 'POST',
                body: {
                  correct_chars: mine.correct, incorrect_chars: mine.errors,
                  duration_sec: mine.durationSec, placement: mine.place,
                  total_players: rankings.length, finished: mine.finished,
                },
              })
              if (cancelled) return
              channel?.send({ type: 'broadcast', event: 'player_xp', payload: { id: me.id, xp: saved.xp } })
              refresh().then(d => {
                if (saved.award && (saved.award.leveled_up || saved.award.new_achievements?.length)) {
                  setReward({ xp_earned: saved.xp, leveled_up: saved.award.leveled_up, new_level: saved.award.new_level, level: d.level, new_achievements: saved.award.new_achievements })
                }
              }).catch(() => {})
            } catch {}
          }
          if (race.hostId === me.id) {
            api(`/rooms/${code}/status`, { method: 'POST', body: { status: 'done' } }).catch(() => {})
          }
        })

        channel.on('broadcast', { event: 'player_xp' }, ({ payload }) => {
          if (cancelled || !payload) return
          const p = playersMap.get(payload.id)
          if (p) p.xp = payload.xp || 0
          setResults(prev => prev ? { ...prev, players: prev.players.map(x => x.id === payload.id ? { ...x, xp: payload.xp || 0 } : x) } : prev)
        })

        channel.on('broadcast', { event: 'rematch' }, ({ payload }) => {
          if (cancelled) return
          clearTimers()
          race.status = 'waiting'; race.finalized = false; race.startTs = 0
          gameCtrl.current = { paused: false, ended: false }
          if (payload?.text) race.text = payload.text
          for (const [key, p] of Array.from(playersMap.entries())) {
            if (!p.connected) playersMap.delete(key)
            else Object.assign(p, { correct: 0, errors: 0, wpm: 0, accuracy: 100, finished: false, finishedAt: null, place: null, xp: 0, outcome: null, score: 0, hp: DUEL_MAX_HP, wordsDone: 0 })
          }
          setDuelTimeLeft(DUEL_DURATION_SEC); setDuelAttackTick(0)
          setGameEnded(null); setResults(null); setText(''); setCount(null); syncSnapshot()
        })

        channel.subscribe(async (status) => {
          if (cancelled) return
          if (status === 'SUBSCRIBED') {
            setConn('open')
            await channel.track({
              id: me.id, name: me.username, avatar: me.avatar, joinedAt: Date.now(),
              ...(race.hostId === me.id ? { mode: race.mode, gameId: race.gameId, difficulty: race.difficulty } : {}),
            })
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            setConn('closed'); setErr('Could not connect to multiplayer room.')
          } else if (status === 'CLOSED') {
            setConn('closed')
          }
        })

        sendRef.current = async (o) => {
          if (!channel) return
          if (o.type === 'start' && race.hostId === me.id && race.status === 'waiting') {
            const connectedCount = Array.from(playersMap.values()).filter(p => p.connected).length
            if (connectedCount < race.minPlayers) { setErr('Need at least 2 players to start'); return }
            api(`/rooms/${code}/status`, { method: 'POST', body: { status: 'playing' } }).catch(() => {})
            const cfg = { mode: race.mode, gameId: race.gameId, difficulty: race.difficulty }
            await channel.send({ type: 'broadcast', event: 'countdown_start', payload: { text: race.text, hostId: race.hostId, ...cfg } })
            await channel.send({ type: 'broadcast', event: 'countdown', payload: { n: 3 } })
            addTimer(() => channel.send({ type: 'broadcast', event: 'countdown', payload: { n: 2 } }), 1000)
            addTimer(() => channel.send({ type: 'broadcast', event: 'countdown', payload: { n: 1 } }), 2000)
            addTimer(() => {
              channel.send({ type: 'broadcast', event: 'race_start', payload: { text: race.text, ...cfg } })
              addTimer(() => finalizeRace(), race.mode === 'duel' ? DUEL_DURATION_SEC * 1000 : 180000)
            }, 3000)
          } else if (o.type === 'progress' && race.status === 'playing') {
            const sec = Math.max(0.1, (Date.now() - race.startTs) / 1000)
            const c = o.correct || 0, e = o.errors || 0, tot = c + e
            const wpm = Math.round(((c / 5) / (sec / 60)) * 10) / 10
            const accuracy = tot ? Math.round((100 * c / tot) * 10) / 10 : 100
            channel.send({ type: 'broadcast', event: 'progress', payload: { id: me.id, correct: c, errors: e, wpm, accuracy } })
          } else if (o.type === 'duel_hit' && race.status === 'playing') {
            counts.current.c = Math.max(counts.current.c, o.correct || 0)
            counts.current.e = Math.max(counts.current.e, o.errors || 0)
            channel.send({
              type: 'broadcast', event: 'duel_hit',
              payload: {
                attackerId: me.id, word: o.word, damage: o.damage, wordsDone: o.wordsDone,
                correct: o.correct, errors: o.errors, wpm: o.wpm, accuracy: o.accuracy,
              },
            })
          } else if (o.type === 'finish' && race.status === 'playing') {
            const sec = Math.max(0.5, (Date.now() - race.startTs) / 1000)
            const c = counts.current.c, e = counts.current.e, tot = c + e
            const wpm = Math.round(((c / 5) / (sec / 60)) * 10) / 10
            const accuracy = tot ? Math.round((100 * c / tot) * 10) / 10 : 100
            channel.send({
              type: 'broadcast', event: 'player_finished',
              payload: { id: me.id, correct: c, errors: e, wpm, accuracy, finishedAt: sec, outcome: o.outcome || null, score: o.score || 0 },
            })
          } else if (o.type === 'rematch' && race.hostId === me.id && race.status === 'done') {
            try {
              const updated = await api(`/rooms/${code}/status`, { method: 'POST', body: { status: 'waiting', rematch: true } })
              await channel.send({ type: 'broadcast', event: 'rematch', payload: { text: updated.text } })
            } catch (e) { setErr(e.message) }
          }
        }
      } catch (e) {
        if (!cancelled) { setErr(e.message || 'Could not join this room.'); setConn('closed') }
      }
    }

    init()
    return () => {
      cancelled = true
      clearTimers()
      if (latestPresentCount <= 1 && race.status === 'waiting') {
        api(`/rooms/${code}/status`, { method: 'POST', body: { status: 'closed' } }).catch(() => {})
      }
      if (channel) {
        channel.untrack().catch(() => {})
        supabase.removeChannel(channel)
      }
    }
  }, [code]) // eslint-disable-line

  const send = (o) => sendRef.current(o)
  const roomMode = state?.mode || initialMeta?.mode || 'typing'
  const roomGameId = state?.game_id || initialMeta?.game_id || null
  const roomDifficulty = state?.difficulty || initialMeta?.difficulty || 'intermediate'
  const isGameMode = roomMode === 'game' && !!GAME_BY_ID[roomGameId]
  const isDuelMode = roomMode === 'duel'
  const game = isGameMode ? GAME_BY_ID[roomGameId] : null
  const GameImpl = game ? GAME_IMPLS[game.kind] : null

  const playing = state?.status === 'playing' && (isGameMode || isDuelMode || !!text)
  const onKey = useCallback(({ ok }) => {
    ok ? (counts.current.c++, sfx.key()) : (counts.current.e++, sfx.error())
    const now = performance.now()
    if (now - lastSend.current > 120) { lastSend.current = now; send({ type: 'progress', correct: counts.current.c, errors: counts.current.e }) }
  }, [])
  const onComplete = useCallback(() => { send({ type: 'progress', correct: counts.current.c, errors: counts.current.e }); send({ type: 'finish' }) }, [])
  const engine = useTypingEngine({ text: (isGameMode || isDuelMode) ? '' : text, active: !isGameMode && !isDuelMode && playing && !results, onKey, onComplete })
  useEffect(() => { if (!isGameMode && !isDuelMode && playing && engine.pos > 0) { const t = setTimeout(() => send({ type: 'progress', correct: counts.current.c, errors: counts.current.e }), 160); return () => clearTimeout(t) } }, [isGameMode, isDuelMode, engine.pos, playing])

  const gameStats = useRef({
    ok: () => {
      counts.current.c++
      const now = performance.now()
      if (now - lastSend.current > 220) { lastSend.current = now; sendRef.current({ type: 'progress', correct: counts.current.c, errors: counts.current.e }) }
    },
    bad: () => {
      counts.current.e++
      const now = performance.now()
      if (now - lastSend.current > 220) { lastSend.current = now; sendRef.current({ type: 'progress', correct: counts.current.c, errors: counts.current.e }) }
    },
    get: () => ({ correct: counts.current.c, errors: counts.current.e }),
  }).current

  const onGameEnd = useCallback((outcome, score = 0) => {
    if (gameCtrl.current.ended) return
    gameCtrl.current.ended = true
    const cleanScore = Math.max(0, Math.round(score))
    setGameEnded({ outcome, score: cleanScore })
    sendRef.current({ type: 'progress', correct: counts.current.c, errors: counts.current.e })
    sendRef.current({ type: 'finish', outcome, score: cleanScore })
  }, [])

  const inviteQuery = isGameMode
    ? `&mode=game&game=${encodeURIComponent(game.id)}&diff=${encodeURIComponent(roomDifficulty)}`
    : isDuelMode ? '&mode=duel' : ''
  const link = `${location.origin}/multiplayer?join=${code}${inviteQuery}`
  const copy = (what, val) => { navigator.clipboard?.writeText(val).then(() => { setCopied(what); setTimeout(() => setCopied(''), 1800) }) }
  const players = state?.players || []; const isHost = state?.host_id === me.id; const connected = players.filter(p => p.connected).length
  const mineLive = players.find(p => p.id === me.id)
  const oppLive = players.find(p => p.id !== me.id)

  if (err && !state) return <Card className="space-y-3"><ErrorNote>{err}</ErrorNote><button className="btn-primary" onClick={onLeave}>Back</button></Card>
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-white/50">
            <span>Room code</span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-white/85">
              {isDuelMode ? '⚔️ Duel with Opponent (5:00)' : isGameMode ? `🎮 ${game.name} · ${AI_LEVELS[roomDifficulty]?.label.replace(' AI', '') || roomDifficulty}` : '⌨️ Normal Typing Mode'}
            </span>
          </div>
          <div className="font-mono text-3xl font-extrabold tracking-[0.3em] text-sun-300">{code}</div>
        </div>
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
          <span className="text-sm text-white/50">{state.status === 'waiting' ? 'Waiting room' : state.status === 'countdown' ? 'Starting…' : state.status === 'playing' ? (isDuelMode ? '5-minute Duel in progress' : isGameMode ? 'Game in progress' : 'Race in progress') : 'Finished'}</span></div>
          {players.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3"><Avatar name={p.avatar} size={40} />
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-sm"><b className="truncate">{p.name}{p.id === me.id && ' (you)'}</b>{p.host && <Crown size={14} className="text-sun-300" />}{!p.connected && <span className="text-xs text-rose-300">disconnected</span>}
                <span className="ml-auto text-white/60">{state.status !== 'waiting' ? `${isDuelMode ? `${Math.max(0, Math.ceil(p.hp ?? DUEL_MAX_HP))} HP · ` : ''}${p.wpm} WPM · ${p.accuracy}%${isGameMode && p.finished ? ` · Score ${p.score}` : ''}` : ''}</span></div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-[width] duration-150" style={{ width: p.progress * 100 + '%', background: COLORS[i % 4] }} /></div></div>
              {p.finished && !isDuelMode && <span className="rounded-full bg-leaf-500/25 px-2 py-0.5 text-xs font-bold text-leaf-300">{place(p.place || 1)}</span>}
            </div>))}
          {state.status === 'waiting' && (
            <div className="rounded-xl bg-white/5 p-4 text-center">
              {connected < state.min_players ? <div className="flex flex-col items-center gap-2 py-2 text-white/70"><Loader2 className="animate-spin text-sky-300" /><div className="font-bold">Waiting for opponents…</div><div className="text-sm">Share the code <b className="font-mono text-sun-300">{code}</b> or the invite link. The {isDuelMode ? 'duel' : isGameMode ? 'match' : 'race'} needs at least {state.min_players} players.</div></div>
                : isHost ? <button className="btn-primary" onClick={() => send({ type: 'start' })}><Play size={18} />{isDuelMode ? 'Start Duel' : isGameMode ? `Start ${game.name}` : 'Start race'} ({connected} players)</button> : <div className="text-white/70">Waiting for the host to start the {isDuelMode ? 'duel' : isGameMode ? 'game' : 'race'}…</div>}
            </div>)}
        </Card>)}

      {count !== null && state?.status === 'countdown' && <div className="py-4 text-center font-display text-8xl font-extrabold text-sun-300">{count}</div>}
      {playing && !isGameMode && !isDuelMode && (
        <Card><div className="mb-2 flex justify-between text-sm text-white/60"><span>Type the passage — first to finish wins</span><span>{engine.stats.wpm} WPM · {engine.stats.accuracy}%</span></div>
          <div className="max-h-60 overflow-y-auto rounded-xl bg-ink-900/60 p-4"><TypingArea text={text} engine={engine} /></div>
          {mineLive?.finished && <p className="mt-3 text-center font-bold text-leaf-300">You finished {place(mineLive.place || 1)}! Waiting for the others…</p>}</Card>)}

      {playing && isDuelMode && !results && (
        <DuelArena
          meName={me.username}
          oppName={oppLive?.name || 'Opponent'}
          myHp={mineLive?.hp ?? DUEL_MAX_HP}
          oppHp={oppLive?.hp ?? DUEL_MAX_HP}
          timeLeft={duelTimeLeft}
          active={playing && !results}
          attackTick={duelAttackTick}
          oppWords={oppLive?.wordsDone || 0}
          oppWpm={oppLive?.wpm || 0}
          onKeyCount={({ correct, errors }) => {
            counts.current.c = correct; counts.current.e = errors
            const now = performance.now()
            if (now - lastSend.current > 240) { lastSend.current = now; send({ type: 'progress', correct, errors }) }
          }}
          onWordComplete={(hit) => send({ type: 'duel_hit', ...hit })}
        />
      )}

      {playing && isGameMode && game && GameImpl && !results && (
        <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-soft" style={{ background: `linear-gradient(${game.sky[0]}, ${game.sky[1]})`, minHeight: 520 }}>
          <Suspense fallback={<Spinner label={`Loading ${game.name}…`} />}>
            <GameImpl key={gameRun} game={game} level={roomDifficulty} ai={AI_LEVELS[roomDifficulty] || AI_LEVELS.intermediate} stats={gameStats} ctrl={gameCtrl} end={onGameEnd} />
          </Suspense>
          {gameEnded && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-ink-900/75 p-4 text-center backdrop-blur-sm">
              <div className="glass max-w-sm space-y-2 p-6">
                <div className={`font-display text-3xl font-extrabold ${gameEnded.outcome === 'win' ? 'text-sun-300' : 'text-rose-300'}`}>
                  {gameEnded.outcome === 'win' ? 'Victory!' : 'Finished!'}
                </div>
                <div className="text-white/80">Score: <b>{gameEnded.score}</b></div>
                <p className="text-sm text-white/60">Waiting for the other players to finish…</p>
              </div>
            </div>
          )}
        </div>
      )}

      {results && (
        <Card className="space-y-3 text-center"><h3 className="font-display text-2xl font-extrabold">{isDuelMode ? 'Duel results' : 'Match results'}</h3>
          <div className="space-y-2">{results.players.map(p => <div key={p.id} className={`flex flex-wrap items-center gap-3 rounded-xl p-3 ${p.id === me.id ? 'bg-sky-400/15' : 'bg-white/5'}`}><span className="w-10 font-display text-xl font-extrabold text-sun-300">{place(p.place)}</span><Avatar name={p.avatar} size={36} /><b className="flex-1 truncate text-left">{p.name}</b><span className="text-sm text-white/70">{isDuelMode ? `${Math.max(0, Math.ceil(p.hp ?? 0))} HP · ${p.wordsDone || 0} words · ` : isGameMode ? `${p.outcome === 'win' ? 'Win' : 'Loss'} · Score ${p.score} · ` : ''}{p.wpm} WPM · {p.accuracy}%</span><span className="w-16 text-right text-sm font-bold text-sun-300">+{p.xp} XP</span></div>)}</div>
          {isHost ? <button className="btn-primary mx-auto" onClick={() => send({ type: 'rematch' })}><RotateCcw size={17} />Rematch</button> : <p className="text-sm text-white/50">The host can start a rematch.</p>}</Card>)}
    </div>
  )
}

function Online({ initialMode = 'typing', duelFocused = false }) {
  const [sp, setSp] = useSearchParams(); const [code, setCode] = useState(sp.get('join')?.toUpperCase() || ''); const [room, setRoom] = useState(null)
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(''); const [open, setOpen] = useState([])
  const [roomMode, setRoomMode] = useState(initialMode)
  const [selectedGame, setSelectedGame] = useState(GAMES[0].id)
  const [difficulty, setDifficulty] = useState('intermediate')
  const [isPublic, setIsPublic] = useState(false)

  useEffect(() => { if (!room) setRoomMode(initialMode) }, [initialMode, room])

  const loadOpen = useCallback(() => api('/rooms/public/open').then(setOpen).catch(() => {}), [])
  useEffect(() => { if (!room) { loadOpen(); const id = setInterval(loadOpen, 5000); return () => clearInterval(id) } }, [room, loadOpen])
  useEffect(() => {
    const j = sp.get('join')
    if (j) {
      const pm = sp.get('mode')
      const m = pm === 'game' ? 'game' : pm === 'duel' ? 'duel' : 'typing'
      const g = sp.get('game')
      const d = sp.get('diff')
      setRoom({ code: j.toUpperCase(), mode: m, game_id: g || null, difficulty: d || 'intermediate' })
      setSp({})
    }
  }, []) // eslint-disable-line

  const run = async (name, fn, meta = {}) => {
    setErr(''); setBusy(name)
    try { const res = await fn(); setRoom({ code: res.code, ...meta, ...(res.mode ? { mode: res.mode, game_id: res.game_id, difficulty: res.difficulty } : {}) }) }
    catch (e) { setErr(e.message) }
    finally { setBusy('') }
  }
  const join = async (targetCode = code) => {
    const clean = targetCode.trim().toUpperCase()
    if (clean.length < 3) return
    setErr('')
    try {
      const info = await api('/rooms/' + clean)
      setRoom({ code: clean, mode: info.mode || 'typing', game_id: info.game_id || null, difficulty: info.difficulty || 'intermediate' })
    } catch (e) { setErr(e.message) }
  }

  if (room) return <Room code={room.code} initialMeta={room} onLeave={() => { setRoom(null); setCode('') }} />
  const activeGame = GAME_BY_ID[selectedGame] || GAMES[0]
  const modePayload = roomMode === 'game'
    ? { mode: 'game', game_id: selectedGame, difficulty }
    : roomMode === 'duel'
      ? { mode: 'duel', difficulty: 'intermediate' }
      : { mode: 'typing', difficulty: 'intermediate' }
  const visibleOpen = duelFocused ? open.filter(r => r.mode === 'duel') : open

  return (
    <div className="space-y-4"><ErrorNote>{err}</ErrorNote>
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><Users className="text-leaf-400" /><h3 className="font-display text-xl font-bold">{duelFocused ? 'Create a Duel room (5:00)' : 'Create a room'}</h3></div>
          <div className="flex rounded-xl bg-white/5 p-1 text-xs">
            <button type="button" onClick={() => setIsPublic(false)} className={`rounded-lg px-3 py-1.5 font-semibold transition ${!isPublic ? 'bg-sky-400 text-ink-900' : 'text-white/70'}`}>Private (invite)</button>
            <button type="button" onClick={() => setIsPublic(true)} className={`rounded-lg px-3 py-1.5 font-semibold transition ${isPublic ? 'bg-sky-400 text-ink-900' : 'text-white/70'}`}>Public (open)</button>
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-white/50">1. Choose room mode</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <button type="button" onClick={() => setRoomMode('typing')}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${roomMode === 'typing' ? 'border-sky-400 bg-sky-400/15' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-400/20 text-sky-300"><Keyboard size={20} /></span>
              <div><div className="font-display text-base font-bold">Normal Typing Mode</div><div className="text-xs text-white/60">Classic head-to-head passage typing race.</div></div>
            </button>
            <button type="button" onClick={() => setRoomMode('game')}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${roomMode === 'game' ? 'border-sun-400 bg-sun-400/15' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sun-400/20 text-sun-300"><Gamepad2 size={20} /></span>
              <div><div className="font-display text-base font-bold">Game Mode</div><div className="text-xs text-white/60">Compete with friends in any of the 15 games.</div></div>
            </button>
            <button type="button" onClick={() => setRoomMode('duel')}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${roomMode === 'duel' ? 'border-rose-400 bg-rose-400/15' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-400/20 text-rose-300"><Swords size={20} /></span>
              <div><div className="font-display text-base font-bold">Duel with Opponent</div><div className="text-xs text-white/60">5-minute word-by-word 1v1 typing fight.</div></div>
            </button>
          </div>
        </div>

        {roomMode === 'game' && (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-ink-900/50 p-3.5">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white/50">
                <span>2. Select game ({GAMES.length} available)</span>
                <span className="text-sun-300">{activeGame.name}</span>
              </div>
              <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {GAMES.map(g => {
                  const sel = g.id === selectedGame
                  return (
                    <button key={g.id} type="button" onClick={() => setSelectedGame(g.id)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${sel ? 'border-sun-400 bg-sun-400/15 text-white' : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10'}`}>
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: g.color }} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold">{g.name}</div>
                        <div className="text-[11px] text-white/50">{KIND_LABELS[g.kind] || g.kind}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-xs text-white/60">{activeGame.blurb}</p>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-white/50">3. Difficulty</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(AI_LEVELS).map(([k, v]) => (
                  <button key={k} type="button" onClick={() => setDifficulty(k)}
                    className={`btn !px-3 !py-1.5 text-xs ${difficulty === k ? 'bg-sun-400 text-ink-900' : 'bg-white/10 text-white/80'}`}>
                    {v.label.replace(' AI', '')} <span className="opacity-70">{v.wpm}wpm</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {roomMode === 'duel' && (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-sm text-white/80">
            <b className="text-rose-200">5-Minute Word Duel:</b> Words appear one by one in a row. Type faster than your opponent to strike and drop their 1,000 HP—first KO or highest HP when 5:00 ends wins!
          </div>
        )}

        <button className="btn-primary w-full sm:w-auto" disabled={!!busy}
          onClick={() => run('c', () => api('/rooms', { method: 'POST', body: { public: isPublic, ...modePayload } }), modePayload)}>
          {busy === 'c' ? 'Creating…' : roomMode === 'duel' ? 'Create Duel with Opponent room' : roomMode === 'game' ? `Create ${activeGame.name} room` : 'Create Normal Typing room'}
        </button>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3"><Shuffle className="text-sky-300" /><h3 className="font-display text-lg font-bold">Random opponent</h3><p className="text-sm text-white/60">Join an open {roomMode === 'duel' ? '5-minute Duel ' : roomMode === 'game' ? `${activeGame.name} ` : 'normal typing '}room or open one and wait.</p><button className="btn-primary w-full" disabled={!!busy} onClick={() => run('q', () => api('/rooms/quick', { method: 'POST', body: { public: true, ...modePayload } }), modePayload)}>{busy === 'q' ? 'Finding…' : 'Find match'}</button></Card>
        <Card className="space-y-3"><Link2 className="text-sakura-400" /><h3 className="font-display text-lg font-bold">Join with code</h3><input className="input text-center font-mono uppercase tracking-[0.3em]" maxLength={8} placeholder="ABCDE" value={code} onChange={e => setCode(e.target.value.toUpperCase())} /><button className="btn-primary w-full" disabled={code.length < 3} onClick={() => join()}>Join room</button></Card>
      </div>

      <Card><h3 className="mb-2 font-display text-lg font-bold">{duelFocused ? 'Open Duel rooms' : 'Open public rooms'}</h3>{visibleOpen.length === 0 ? <p className="text-white/50">No open rooms right now. Use “Find match” or create a public room.</p> : <div className="space-y-2">{visibleOpen.map(r => {
        const rg = r.mode === 'game' && r.game_id ? GAME_BY_ID[r.game_id] : null
        return (
          <div key={r.code} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 p-3">
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold tracking-widest">{r.code}</span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/75">
                {r.mode === 'duel' ? '⚔️ Duel (5:00)' : rg ? `🎮 ${rg.name} · ${AI_LEVELS[r.difficulty]?.label.replace(' AI', '') || r.difficulty || 'Intermediate'}` : '⌨️ Normal Typing'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-white/60">{r.players}/{r.max_players} players</span>
              <button className="btn-ghost !py-1.5 text-sm" onClick={() => setRoom({ code: r.code, mode: r.mode || 'typing', game_id: r.game_id || null, difficulty: r.difficulty || 'intermediate' })}>Join</button>
            </div>
          </div>
        )
      })}</div>}</Card>

      {duelFocused && <DuelVsAI />}
    </div>
  )
}

export default function Multiplayer() {
  const [tab, setTab] = useState('online')
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader icon={Swords} title="Multiplayer" subtitle="Race real players, fight in a 5-minute word Duel, or train against a computer opponent." />
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          ['online', 'Online (real players)', Users],
          ['duel', 'Duel with Opponent', Swords],
          ['offline', 'Vs Computer', Bot],
        ].map(([id, l, Icon]) => (
          <button key={id} onClick={() => setTab(id)} className={`btn ${tab === id ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}>
            <Icon size={17} />{l}
          </button>
        ))}
      </div>
      {tab === 'online' ? <Online key="online" initialMode="typing" /> : tab === 'duel' ? <Online key="duel" initialMode="duel" duelFocused /> : <OfflineRace />}
    </div>
  )
}
