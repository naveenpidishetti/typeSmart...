import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Gamepad2, Swords, Flame, Wind, Rocket, Skull, Mountain, Zap, Trophy, Crown, Terminal, CircleDot, Car, Footprints, Bot, Sparkles } from 'lucide-react'
import { api } from '../lib/api'
import { GAMES } from '../games/registry'
import { PageHeader } from '../components/ui'

const ICONS = { battle: Swords, dragon: Flame, racing: Car, ninja: Wind, zombie: Skull, space: Rocket, sword: Zap, parkour: Footprints, monster: Bot, tower: Mountain, basketball: CircleDot, hacker: Terminal, samurai: Sparkles, runner: Footprints, boss: Crown }
const KIND = { duel: 'Duel', survive: 'Survival', race: 'Race', runner: 'Runner', tower: 'Climb', hoops: 'Sport', hacker: 'Hacking' }

export default function Arena() {
  const [rec, setRec] = useState({})
  useEffect(() => { api('/stats', { params: { range: 'all' } }).then(d => setRec(Object.fromEntries(d.games.map(g => [g.game_id, g])))).catch(() => {}) }, [])
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader icon={Gamepad2} title="Game Arena" subtitle="15 typing-controlled games. Every key you press changes the game." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map(g => { const Icon = ICONS[g.id] || Gamepad2, r = rec[g.id]; return (
          <Link key={g.id} to={`/arena/${g.id}`} className="group relative overflow-hidden rounded-2xl border border-white/10 shadow-soft transition hover:-translate-y-1 hover:shadow-glow focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">
            <div className="h-36 p-4" style={{ background: `linear-gradient(135deg, ${g.sky[0]}, ${g.sky[1]})` }}>
              <div className="flex items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-xl bg-black/30 backdrop-blur" style={{ color: g.color }}><Icon size={26} /></span><span className="rounded-full bg-black/35 px-2.5 py-1 text-xs font-bold text-white">{KIND[g.kind]}</span></div>
              <div className="absolute -bottom-6 right-2 text-8xl font-extrabold opacity-15 text-white">{g.name[0]}</div>
            </div>
            <div className="bg-ink-800 p-4"><h3 className="font-display text-lg font-bold" style={{ color: g.color }}>{g.name}</h3><p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-white/60">{g.blurb}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-white/50"><span>{r ? `${r.plays} plays · ${r.wins} wins` : 'Not played yet'}</span>{r && <span className="flex items-center gap-1 text-sun-300"><Trophy size={13} />{r.best_score}</span>}</div>
              <div className="mt-3 rounded-lg bg-white/10 py-2 text-center font-display font-bold transition group-hover:bg-gradient-to-r group-hover:from-sky-400 group-hover:to-leaf-400 group-hover:text-ink-900">Play</div></div>
          </Link>) })}
      </div>
    </div>
  )
}
