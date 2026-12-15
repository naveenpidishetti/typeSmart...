import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Gauge, Target, Clock, Flame, Gift, Play, GraduationCap, Gamepad2, Swords, CalendarCheck, Trophy } from 'lucide-react'
import SceneStage, { SEASON_ENV, autoSeason } from '../scenes'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Card, StatTile, XPBar, ErrorNote } from '../components/ui'
import Avatar from '../components/Avatar'

export default function Dashboard() {
  const { me, applyReward } = useAuth(); const nav = useNavigate()
  const [daily, setDaily] = useState(null); const [next, setNext] = useState(null); const [err, setErr] = useState('')
  useEffect(() => {
    api('/daily').then(setDaily).catch(() => {})
    api('/lessons').then(r => {
      const all = r.stages.flatMap(s => s.lessons)
      setNext(all.find(l => l.unlocked && !l.completed) || all[all.length - 1])
    }).catch(() => {})
  }, [me.completed_lessons.length])
  const claim = async () => { setErr(''); try { await applyReward(await api('/rewards/daily', { method: 'POST' })) } catch (e) { setErr(e.message) } }
  const env = SEASON_ENV[autoSeason()]
  const s = me.stats
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 shadow-soft" style={{ minHeight: 260 }}>
        <SceneStage env={env} motion={me.settings.animations} />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-900/85 via-ink-900/55 to-transparent" />
        <div className="relative z-10 flex flex-wrap items-center gap-6 p-6 sm:p-8">
          <Avatar name={me.avatar} size={96} ring />
          <div className="min-w-[240px] flex-1">
            <p className="text-sun-300">{greet},</p>
            <h1 className="font-display text-4xl font-extrabold">{me.username}!</h1>
            <div className="mt-3 max-w-md"><XPBar level={me.level} /></div>
            <div className="mt-4 flex flex-wrap gap-3">
              {next && <button className="btn-primary" onClick={() => nav(`/lessons?lesson=${next.id}`)}><GraduationCap size={18} />Continue learning</button>}
              <Link to="/arena" className="btn-ghost !bg-white/15"><Gamepad2 size={18} />Play games</Link>
              <Link to="/multiplayer" className="btn-ghost !bg-white/15"><Swords size={18} />Multiplayer</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={Gauge} label="Current speed" value={s.current_wpm} unit="WPM" color="#6cc5f0" />
        <StatTile icon={Target} label="Avg accuracy" value={s.avg_accuracy} unit="%" color="#8fd07a" />
        <StatTile icon={Clock} label="Practice time" value={s.practice_minutes} unit="min" color="#ffbf6b" />
        <StatTile icon={Flame} label="Daily streak" value={me.streak} unit="days" color="#ff9fc0" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-2 flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-xl font-bold"><CalendarCheck className="text-sun-400" size={20} />Daily typing challenge</h2>
            {daily?.completed ? <span className="rounded-full bg-leaf-500/25 px-3 py-1 text-sm font-bold text-leaf-300">Completed ✓</span> : <span className="rounded-full bg-sun-500/20 px-3 py-1 text-sm font-bold text-sun-300">+{daily?.bonus_xp ?? 60} bonus XP</span>}</div>
          <p className="mb-4 text-white/60">Type today's passage with at least {daily?.target_accuracy ?? 95}% accuracy for bonus XP.</p>
          {daily && <p className="mb-4 rounded-xl bg-ink-900/60 p-4 font-mono text-white/80">{daily.text}</p>}
          <Link to="/practice?daily=1" className="btn-primary"><Play size={18} />{daily?.completed ? 'Practice again' : 'Start challenge'}</Link>
        </Card>
        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-display text-xl font-bold"><Gift className="text-sakura-400" size={20} />Daily reward</h2>
          <p className="mb-4 text-white/60">Claim every day to grow your streak and earn XP.</p>
          <ErrorNote>{err}</ErrorNote>
          <button className="btn-primary mt-2 w-full" disabled={me.daily_claimed} onClick={claim}>{me.daily_claimed ? 'Claimed today ✓' : 'Claim reward'}</button>
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-xl font-bold"><Trophy className="text-sun-400" size={20} />Recent achievements</h2><Link to="/achievements" className="text-sm text-sky-300 hover:underline">View all</Link></div>
        {me.achievements.length === 0 ? <p className="text-white/60">Finish your first lesson or game to unlock your first badge.</p> : (
          <div className="flex flex-wrap gap-3">{[...me.achievements].sort((a, b) => b.unlocked_at.localeCompare(a.unlocked_at)).slice(0, 5).map(a => (
            <div key={a.key} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-sun-400 to-sakura-400 text-ink-900"><Trophy size={16} /></span><div><div className="font-bold leading-tight">{a.name}</div><div className="text-xs text-white/50">{a.desc}</div></div></div>))}</div>)}
      </Card>
    </div>
  )
}
