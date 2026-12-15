import { User, Mail, Gauge, Target, Clock, Gamepad2, Award, GraduationCap, Trophy, Calendar } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Card, PageHeader, XPBar, StatTile } from '../components/ui'
import Avatar from '../components/Avatar'

export default function Profile() {
  const { me } = useAuth(); const s = me.stats
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader icon={User} title="Profile" />
      <Card className="flex flex-wrap items-center gap-6">
        <Avatar name={me.avatar} size={120} ring />
        <div className="min-w-[240px] flex-1">
          <h2 className="font-display text-3xl font-extrabold">{me.username}</h2>
          <p className="flex items-center gap-1.5 text-white/60"><Mail size={15} />{me.email}</p>
          <p className="flex items-center gap-1.5 text-sm text-white/50"><Calendar size={14} />Joined {new Date(me.created_at + 'Z').toLocaleDateString()}</p>
          <div className="mt-3 max-w-md"><XPBar level={me.level} /></div>
          <p className="mt-2 text-sun-300">Total XP: {me.level.xp}</p>
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={Gauge} label="Average WPM" value={s.avg_wpm} color="#6cc5f0" />
        <StatTile icon={Award} label="Best WPM" value={s.best_wpm} color="#ffbf6b" />
        <StatTile icon={Target} label="Avg accuracy" value={s.avg_accuracy} unit="%" color="#8fd07a" />
        <StatTile icon={Clock} label="Practice time" value={s.practice_minutes} unit="min" color="#ff9fc0" />
        <StatTile icon={Gamepad2} label="Games played" value={s.games_played} color="#c56cf0" />
        <StatTile icon={Trophy} label="Games won" value={s.games_won} color="#ffbf6b" />
        <StatTile icon={GraduationCap} label="Lessons done" value={me.completed_lessons.length} unit="/ 40" color="#6cc5f0" />
        <StatTile icon={Award} label="Achievements" value={me.achievements.length} unit={`/ ${me.all_achievements.length}`} color="#ff9fc0" />
      </div>
      <Card><h3 className="mb-3 font-display text-lg font-bold">Unlocked achievements</h3>
        {me.achievements.length ? <div className="flex flex-wrap gap-2">{me.achievements.map(a => <span key={a.key} title={a.desc} className="rounded-full bg-gradient-to-r from-sun-400/30 to-sakura-400/30 px-3 py-1.5 text-sm font-bold">🏆 {a.name}</span>)}</div> : <p className="text-white/50">None yet — go earn some!</p>}</Card>
    </div>
  )
}
