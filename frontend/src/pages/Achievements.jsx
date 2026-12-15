import { Trophy, Lock } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Card, PageHeader } from '../components/ui'

export default function Achievements() {
  const { me } = useAuth()
  const got = new Map(me.achievements.map(a => [a.key, a]))
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon={Trophy} title="Achievements" subtitle={`${got.size} of ${me.all_achievements.length} unlocked`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {me.all_achievements.map(a => { const on = got.get(a.key); return (
          <Card key={a.key} className={`flex items-center gap-4 ${on ? 'border-sun-400/50 shadow-glow' : 'opacity-60'}`}>
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${on ? 'bg-gradient-to-br from-sun-400 to-sakura-400 text-ink-900' : 'bg-white/10 text-white/50'}`}>{on ? <Trophy size={28} /> : <Lock size={24} />}</span>
            <div><div className="font-display text-lg font-bold leading-tight">{a.name}</div><div className="text-sm text-white/60">{a.desc}</div>{on && <div className="mt-1 text-xs text-sun-300">Unlocked {new Date(on.unlocked_at + 'Z').toLocaleDateString()}</div>}</div>
          </Card>) })}
      </div>
    </div>
  )
}
