import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, GraduationCap, Keyboard, Gamepad2, Swords, LineChart, Trophy, Leaf, User, Settings, LogOut, Menu, X, Flame } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { XPBar } from './ui'
import Avatar from './Avatar'
import RewardOverlay from './RewardOverlay'

const NAV = [
  ['/dashboard', 'Dashboard', LayoutDashboard], ['/lessons', 'Typing Lessons', GraduationCap], ['/practice', 'Typing Practice', Keyboard],
  ['/arena', 'Game Arena', Gamepad2], ['/multiplayer', 'Multiplayer', Swords], ['/nature', 'Nature Escape', Leaf],
  ['/progress', 'Progress Tracker', LineChart], ['/achievements', 'Achievements', Trophy], ['/profile', 'Profile', User], ['/settings', 'Settings', Settings],
]

export default function Layout() {
  const { me, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const loc = useLocation(), nav = useNavigate()
  const links = (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      {NAV.map(([to, label, Icon]) => (
        <NavLink key={to} to={to} onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 font-semibold transition ${isActive ? 'bg-gradient-to-r from-sky-400/25 to-leaf-400/20 text-white shadow-glow' : 'text-white/65 hover:bg-white/10 hover:text-white'}`}>
          <Icon size={19} />{label}
        </NavLink>
      ))}
    </nav>
  )
  const side = (
    <div className="flex h-full flex-col gap-5 p-4">
      <div className="flex items-center gap-2 px-1">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-leaf-400 font-display text-xl font-extrabold text-ink-900">T</span>
        <div><div className="font-display text-xl font-extrabold leading-none">Type-Smart</div><div className="text-xs text-white/50">Anime Typing Academy</div></div>
      </div>
      {links}
      <div className="mt-auto space-y-3">
        <div className="glass p-3"><div className="mb-2 flex items-center gap-3"><Avatar name={me.avatar} size={42} ring />
          <div className="min-w-0"><div className="truncate font-display font-bold">{me.username}</div><div className="flex items-center gap-1 text-xs text-sun-300"><Flame size={13} />{me.streak} day streak</div></div></div>
          <XPBar level={me.level} compact /></div>
        <button className="btn-ghost w-full" onClick={() => { logout(); nav('/login') }}><LogOut size={17} />Log out</button>
      </div>
    </div>
  )
  return (
    <div className="flex min-h-full bg-[radial-gradient(ellipse_at_top_left,#1f3354_0%,#0f1a2e_55%)]">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-white/10 bg-ink-900/60 backdrop-blur lg:block">{side}</aside>
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-white/10 bg-ink-900/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <div className="font-display text-xl font-extrabold">Type-Smart</div>
        <button className="btn-ghost !px-3 !py-2" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
      </div>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
        <div className="absolute left-0 top-0 h-full w-72 overflow-y-auto bg-ink-900"><button className="absolute right-3 top-3 text-white/70" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>{side}</div></div>}
      <main className="min-w-0 flex-1 px-4 pb-10 pt-16 sm:px-8 lg:pt-8">
        <motion.div key={loc.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}><Outlet /></motion.div>
      </main>
      <RewardOverlay />
    </div>
  )
}
