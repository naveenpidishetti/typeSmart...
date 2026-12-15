import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Trophy, Sparkles, Star } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { sfx } from '../lib/sound'

/** XP toast + celebratory level-up / achievement overlay. Driven by the last API reward. */
export default function RewardOverlay() {
  const { reward, setReward } = useAuth()
  const big = reward && (reward.leveled_up || reward.new_achievements?.length)
  useEffect(() => {
    if (!reward) return
    if (reward.leveled_up) sfx.levelUp(); else if (reward.new_achievements?.length) sfx.win()
    if (!big) { const t = setTimeout(() => setReward(null), 3200); return () => clearTimeout(t) }
  }, [reward, big, setReward])
  return (
    <AnimatePresence>
      {reward && !big && reward.xp_earned > 0 && (
        <motion.div key="xp" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-sun-400/50 bg-ink-800/95 px-5 py-3 shadow-glow">
          <Star className="text-sun-400" size={20} /><span className="font-display text-xl font-bold text-sun-300">+{reward.xp_earned} XP</span>
        </motion.div>
      )}
      {big && (
        <motion.div key="big" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={() => setReward(null)}>
          <motion.div initial={{ scale: 0.6, y: 40 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="glass relative w-full max-w-md overflow-hidden p-8 text-center" onClick={e => e.stopPropagation()}>
            {Array.from({ length: 14 }).map((_, i) => (
              <motion.span key={i} className="absolute text-sun-300" style={{ left: `${(i * 37) % 100}%`, top: '50%' }}
                initial={{ opacity: 0, y: 0 }} animate={{ opacity: [0, 1, 0], y: -160 - (i % 4) * 30, x: (i % 2 ? 1 : -1) * 30 }} transition={{ duration: 1.8, delay: i * 0.06 }}><Sparkles size={16} /></motion.span>
            ))}
            {reward.leveled_up && (<>
              <motion.div animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 2.5 }} className="mx-auto mb-3 grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-sun-400 to-sakura-400 text-ink-900"><Trophy size={40} /></motion.div>
              <div className="font-display text-sm font-bold uppercase tracking-widest text-sun-300">Level up!</div>
              <div className="font-display text-5xl font-extrabold">Level {reward.new_level}</div>
              <div className="mt-1 text-lg text-leaf-300">{reward.level.title}</div>
            </>)}
            {reward.new_achievements?.map(a => (
              <div key={a.key} className="mt-4 rounded-xl bg-white/10 p-3"><div className="text-xs uppercase tracking-wide text-sky-300">Achievement unlocked</div>
                <div className="font-display text-xl font-bold">{a.name}</div><div className="text-sm text-white/60">{a.desc}</div></div>))}
            <div className="mt-4 text-sun-300">+{reward.xp_earned} XP</div>
            <button className="btn-primary mt-5" onClick={() => setReward(null)}>Awesome!</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
