import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Leaf, Volume2, VolumeX, Maximize2, Minimize2, RotateCcw, Sprout, Sun, CloudRain, Snowflake, Flower2, Wand2, Gauge, Target } from 'lucide-react'
import SceneStage, { ENVIRONMENTS, SEASON_ENV, autoSeason } from '../scenes'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { sfx, playAmbient, stopAmbient, setAmbientVolume, AMBIENCES, AMBIENT_FOR_ENV, ambientPlaying } from '../lib/sound'
import { useTypingEngine } from '../lib/useTypingEngine'
import { makeSentences, makeParagraph } from '../lib/texts'
import TypingArea from '../components/TypingArea'
import RewardOverlay from '../components/RewardOverlay'
import { Spinner } from '../components/ui'

const SEASONS = [['auto', 'Auto', Wand2], ['spring', 'Spring', Flower2], ['summer', 'Summer', Sun], ['rainy', 'Rainy', CloudRain], ['autumn', 'Autumn', Leaf], ['winter', 'Winter', Snowflake]]
const newPassage = () => Math.random() < 0.5 ? makeSentences(3) : makeParagraph()

export default function Nature() {
  const { me, refresh, applyReward } = useAuth()
  const [env, setEnv] = useState(me.settings.nature_env)
  const [season, setSeason] = useState(me.settings.nature_season)
  const [peaceful, setPeaceful] = useState(false)
  const [text, setText] = useState(newPassage)
  const [done, setDone] = useState(null)
  const [sound, setSound] = useState({ on: false, vol: 0.35, kind: AMBIENT_FOR_ENV[env] })
  const [soundPanel, setSoundPanel] = useState(false)
  const sessions = useRef({ n: 0, correct: 0, errors: 0, secs: 0 })
  const meta = ENVIRONMENTS.find(e => e.id === env) || ENVIRONMENTS[0]
  const soundEnabled = me.settings.sound_on

  const save = useCallback((patch) => api('/me/settings', { method: 'PATCH', body: patch }).then(refresh).catch(() => {}), [refresh])

  const pickEnv = (id) => { setEnv(id); save({ nature_env: id }); if (sound.on) { const k = AMBIENT_FOR_ENV[id]; setSound(s => ({ ...s, kind: k })); playAmbient(k, sound.vol) } else setSound(s => ({ ...s, kind: AMBIENT_FOR_ENV[id] })) }
  const pickSeason = (s) => { setSeason(s); const target = s === 'auto' ? SEASON_ENV[autoSeason()] : SEASON_ENV[s]; save({ nature_season: s }); pickEnv(target) }

  // Typing results are saved; switching environment keeps the current passage and progress (engine state is independent of env)
  const onComplete = useCallback(async (s) => {
    try {
      const r = await api('/results', { method: 'POST', body: { mode: 'nature', ref: env, correct_chars: s.correct, incorrect_chars: s.incorrect, duration_sec: Math.max(1, s.elapsed), consistency: s.consistency } })
      setDone({ ...r, stats: s }); applyReward(r)
    } catch { setDone({ stats: s, offline: true }) }
  }, [env, applyReward])
  const engine = useTypingEngine({ text, active: !done, onComplete, onKey: ({ ok }) => { ok ? sfx.key() : sfx.error() } })

  const next = () => { setDone(null); setText(newPassage()) }

  // ambient sound controls (only ever started by a click)
  const toggleSound = () => {
    if (!soundEnabled) { setSoundPanel(true); return }
    if (sound.on) { stopAmbient(); setSound(s => ({ ...s, on: false })) } else { playAmbient(sound.kind, sound.vol); setSound(s => ({ ...s, on: true })) }
  }
  useEffect(() => () => stopAmbient(), [])
  useEffect(() => { const h = (e) => { if (e.key === 'Escape') setPeaceful(false) }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])

  const panelTone = ['winter', 'cherry', 'beach', 'autumn', 'forest', 'waterfall'].includes(env)
  const stats = engine.stats

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink-900">
      <SceneStage env={env} motion={me.settings.animations} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />

      {/* top bar */}
      <AnimatePresence>
        {!peaceful && (
          <motion.header initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4">
            <div className="flex items-center gap-2">
              <Link to="/dashboard" className="btn bg-white/80 !py-2 text-ink-900 hover:bg-white"><ArrowLeft size={17} />Back</Link>
              <div className="rounded-xl bg-white/80 px-3 py-2 font-display font-bold text-ink-900"><Sprout className="mr-1 inline" size={17} />Nature Escape</div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setSoundPanel(!soundPanel)} className="btn bg-white/80 !py-2 text-ink-900 hover:bg-white" aria-label="Sound settings">{sound.on ? <Volume2 size={17} /> : <VolumeX size={17} />}Sound</button>
              <button onClick={() => setPeaceful(true)} className="btn bg-gradient-to-r from-leaf-400 to-sky-400 !py-2 text-ink-900"><Maximize2 size={17} />Peaceful typing</button>
            </div>
          </motion.header>)}
      </AnimatePresence>

      {/* environment + season selectors */}
      <AnimatePresence>
        {!peaceful && (
          <motion.div initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} className="absolute left-3 top-20 z-20 hidden w-60 space-y-3 sm:left-4 md:block">
            <div className="rounded-2xl bg-white/80 p-3 text-ink-900 shadow-soft backdrop-blur">
              <div className="mb-2 font-display text-sm font-bold">Season</div>
              <div className="grid grid-cols-3 gap-1.5">{SEASONS.map(([id, label, Icon]) => <button key={id} onClick={() => pickSeason(id)} className={`flex flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-xs font-bold ${season === id ? 'bg-ink-900 text-white' : 'bg-white/70 hover:bg-white'}`}><Icon size={15} />{label}</button>)}</div>
            </div>
            <div className="rounded-2xl bg-white/80 p-3 text-ink-900 shadow-soft backdrop-blur">
              <div className="mb-2 font-display text-sm font-bold">Environments</div>
              <div className="space-y-1">{ENVIRONMENTS.map(e => <button key={e.id} onClick={() => pickEnv(e.id)} className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-semibold ${env === e.id ? 'bg-ink-900 text-white' : 'hover:bg-white'}`}><i className="h-3 w-3 shrink-0 rounded-full" style={{ background: e.accent }} />{e.name}</button>)}</div>
            </div>
          </motion.div>)}
      </AnimatePresence>
      {/* compact selector for small screens */}
      {!peaceful && <div className="absolute inset-x-3 top-[4.5rem] z-20 flex gap-1.5 overflow-x-auto md:hidden">{ENVIRONMENTS.map(e => <button key={e.id} onClick={() => pickEnv(e.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${env === e.id ? 'bg-ink-900 text-white' : 'bg-white/80 text-ink-900'}`}>{e.name.split(' ')[0]}</button>)}</div>}

      {/* sound panel */}
      <AnimatePresence>
        {soundPanel && !peaceful && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute right-3 top-16 z-30 w-72 rounded-2xl bg-white/90 p-4 text-ink-900 shadow-soft backdrop-blur sm:right-4">
            {!soundEnabled && <p className="mb-2 rounded-lg bg-sun-300/50 p-2 text-sm">Sound is turned off in Settings. Turn it on there to hear ambience.</p>}
            <button onClick={toggleSound} disabled={!soundEnabled} className="btn-primary mb-3 w-full !py-2 disabled:opacity-50">{sound.on ? <><VolumeX size={17} />Turn ambience off</> : <><Volume2 size={17} />Play ambience</>}</button>
            <label className="mb-1 block text-sm font-bold">Volume</label>
            <input type="range" min="0" max="1" step="0.05" value={sound.vol} className="mb-3 w-full accent-leaf-600" onChange={e => { const v = +e.target.value; setSound(s => ({ ...s, vol: v })); setAmbientVolume(v) }} />
            <label className="mb-1 block text-sm font-bold">Sound</label>
            <select value={sound.kind} onChange={e => { const k = e.target.value; setSound(s => ({ ...s, kind: k })); if (sound.on) playAmbient(k, sound.vol) }} className="w-full rounded-lg border border-ink-900/20 bg-white px-2 py-2 text-sm">
              {Object.entries(AMBIENCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <p className="mt-2 text-xs text-ink-900/60">Ambience never plays until you press the button. Typing clicks are controlled in Settings.</p>
          </motion.div>)}
      </AnimatePresence>

      {/* typing panel */}
      <motion.section layout className={`absolute z-10 ${peaceful ? 'inset-x-4 bottom-[8vh] mx-auto w-full max-w-4xl' : 'inset-x-3 bottom-4 mx-auto max-w-3xl sm:bottom-6'}`}>
        <div className="rounded-3xl border border-white/50 bg-white/85 p-4 text-ink-900 shadow-soft backdrop-blur-md sm:p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-4 font-display font-bold">
              <span className="flex items-center gap-1"><Gauge size={16} />{stats.wpm} WPM</span>
              <span className="flex items-center gap-1"><Target size={16} />{stats.accuracy}%</span>
              <span className="hidden text-ink-900/60 sm:inline">{meta.name}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {peaceful && <button onClick={() => setSoundPanel(!soundPanel)} className="rounded-lg bg-ink-900/10 p-1.5" aria-label="Sound">{sound.on ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>}
              <button onClick={() => { engine.reset(); setDone(null) }} className="rounded-lg bg-ink-900/10 p-1.5" aria-label="Restart passage"><RotateCcw size={16} /></button>
              {peaceful && <button onClick={() => setPeaceful(false)} className="rounded-lg bg-ink-900/10 p-1.5" aria-label="Exit peaceful typing"><Minimize2 size={16} /></button>}
            </div>
          </div>
          {done ? (
            <div className="py-3 text-center">
              <div className="font-display text-2xl font-bold text-leaf-700">Lovely session 🌿</div>
              <div className="mt-1 text-ink-900/70">{done.stats.wpm} WPM · {done.stats.accuracy}% accuracy{done.xp_earned ? ` · +${done.xp_earned} XP` : ''}{done.offline ? ' (not saved)' : ''}</div>
              <button className="btn-primary mt-3" onClick={next}>Next passage</button>
            </div>
          ) : (
            <div className={`${peaceful ? 'max-h-[34vh]' : 'max-h-36'} overflow-y-auto pr-1`}>
              <TypingArea text={text} engine={engine} light size={peaceful ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'} /></div>)}
          {!engine.started && !done && <p className="mt-2 text-xs text-ink-900/55">Just start typing — no click needed. {peaceful ? 'Press Esc to leave Peaceful typing.' : ''}</p>}
        </div>
      </motion.section>

      {peaceful && soundPanel && (
        <div className="absolute bottom-[calc(8vh+11rem)] right-4 z-30 w-64 rounded-2xl bg-white/90 p-3 text-ink-900 shadow-soft">
          <button onClick={toggleSound} disabled={!soundEnabled} className="btn-primary w-full !py-1.5 text-sm disabled:opacity-50">{sound.on ? 'Ambience off' : 'Play ambience'}</button>
          <input type="range" min="0" max="1" step="0.05" value={sound.vol} className="mt-2 w-full accent-leaf-600" onChange={e => { const v = +e.target.value; setSound(s => ({ ...s, vol: v })); setAmbientVolume(v) }} />
        </div>)}
      {peaceful && <div className="absolute right-4 top-4 z-20 flex gap-1.5">{ENVIRONMENTS.map(e => <button key={e.id} onClick={() => pickEnv(e.id)} aria-label={e.name} title={e.name} className={`h-3.5 w-3.5 rounded-full border-2 border-white/80 transition ${env === e.id ? 'scale-125' : 'opacity-70'}`} style={{ background: e.accent }} />)}</div>}
      <RewardOverlay />
    </div>
  )
}
