import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

export const Card = ({ className = '', children, ...p }) => <div className={`glass p-5 ${className}`} {...p}>{children}</div>

export function PageHeader({ title, subtitle, icon: Icon, right }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        {Icon && <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-sky-400/30 to-leaf-400/30 text-sky-200"><Icon size={22} /></span>}
        <div><h1 className="font-display text-3xl font-extrabold leading-tight">{title}</h1>{subtitle && <p className="text-white/60">{subtitle}</p>}</div>
      </div>
      {right}
    </div>
  )
}

export function StatTile({ icon: Icon, label, value, unit, color = '#6cc5f0' }) {
  return (
    <div className="glass flex items-center gap-3 p-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: color + '26', color }}><Icon size={22} /></span>
      <div className="min-w-0"><div className="text-xs uppercase tracking-wide text-white/50">{label}</div>
        <div className="font-display text-2xl font-bold leading-none">{value}<span className="ml-1 text-sm font-semibold text-white/50">{unit}</span></div></div>
    </div>
  )
}

export function XPBar({ level, compact }) {
  const pct = Math.round(level.progress * 100)
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span className="font-display font-bold">Lv {level.level} · {level.title}</span>
        <span className="text-white/60">{level.xp - level.level_start} / {level.next_level_xp - level.level_start} XP</span></div>
      <div className={`overflow-hidden rounded-full bg-white/10 ${compact ? 'h-2' : 'h-3.5'}`}>
        <motion.div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-leaf-400 to-sun-400 shadow-glow"
          initial={{ width: 0 }} animate={{ width: pct + '%' }} transition={{ duration: 0.9, ease: 'easeOut' }} />
      </div>
    </div>
  )
}

export const Spinner = ({ label = 'Loading…' }) => <div className="flex items-center justify-center gap-2 p-10 text-white/60"><Loader2 className="animate-spin" size={20} />{label}</div>
export const ErrorNote = ({ children }) => children ? <div role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-100">{children}</div> : null
export const OkNote = ({ children }) => children ? <div className="rounded-xl border border-leaf-400/40 bg-leaf-500/15 px-4 py-2.5 text-sm text-leaf-300">{children}</div> : null

export function Field({ label, children }) { return <label className="block"><span className="mb-1 block text-sm font-semibold text-white/70">{label}</span>{children}</label> }

export function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 py-2 text-left">
      <span>{label}</span>
      <span className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-leaf-500' : 'bg-white/20'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${checked ? 'left-[22px]' : 'left-0.5'}`} /></span>
    </button>
  )
}

export const fmtTime = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
