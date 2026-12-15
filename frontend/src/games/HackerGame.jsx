import { useCallback, useRef, useState } from 'react'
import { useRaf, clamp } from './hooks'
import { useTypingEngine } from '../lib/useTypingEngine'
import TypingArea from '../components/TypingArea'
import { sfx } from '../lib/sound'
import { pick } from '../lib/texts'

const TIERS = [
  ['ls -la /var/log', 'ping 10.0.0.1', 'whoami && uptime', 'cd /srv/data', 'cat access.log'],
  ['ssh root@192.168.0.7', 'chmod 755 ./exploit.sh', 'grep -i admin users.txt', 'tar -xzf backup.tar.gz', 'kill -9 4021'],
  ['nmap -sS 192.168.1.0/24', 'curl -s https://api.node/v1/keys', 'git clone git@vault:core.git', 'echo $SECRET | base64 -d', 'openssl enc -d -aes256 -in a.bin'],
  ['sudo iptables -A INPUT -p tcp --dport 22 -j DROP', 'find / -name "*.pem" -type f 2>/dev/null', 'docker exec -it core-db psql -U admin -d vault'],
]
const LEVELS = 6, PER = 3

export default function HackerGame({ ai, stats, ctrl, end }) {
  const S = useRef(null)
  const cmd = (lv) => pick(TIERS[Math.min(3, Math.floor((lv - 1) / 2) + (Math.random() < 0.3 ? 1 : 0))])
  const limit = (t) => Math.max(5, t.length / (ai.wpm * 5 / 60 * 0.8) + 2)
  if (!S.current) { const t = cmd(1); S.current = { lv: 1, n: 0, lives: 3, score: 0, t: 0, lim: limit(t), first: t, log: ['> connection established', '> firewall level 1 detected'], flash: 0, endAt: null, shake: 0 } }
  const s = S.current
  const [text, setText] = useState(s.first)

  const next = useCallback((ok) => {
    const lg = s.log
    if (ok) {
      s.n++; s.score += 100 + Math.round(s.lim - s.t) * 10; lg.push('> ACCESS GRANTED  ✓')
      if (s.n >= PER) { s.lv++; s.n = 0; if (s.lv > LEVELS) { s.endAt = { t: 1, outcome: 'win' }; lg.push('> ROOT ACHIEVED. SYSTEM COMPROMISED.'); return } lg.push(`> firewall level ${s.lv} detected`); sfx.big() }
    } else { s.lives--; s.shake = 0.3; lg.push('> TRACE DETECTED ✗'); sfx.hit(); if (s.lives <= 0) { s.endAt = { t: 1, outcome: 'lose' }; lg.push('> CONNECTION TERMINATED'); return } }
    const t = cmd(s.lv); s.lim = limit(t); s.t = 0; setText(t)
  }, [s, ai]) // eslint-disable-line

  const onComplete = useCallback(() => next(true), [next])
  const onKey = useCallback(({ ok }) => { ok ? (stats.ok(), sfx.key()) : (stats.bad(), sfx.error()) }, [stats])
  const engine = useTypingEngine({ text, active: !ctrl.current.paused && !s.endAt, onComplete, onKey })

  useRaf((dt) => {
    s.shake = Math.max(0, s.shake - dt)
    if (s.endAt) { s.endAt.t -= dt; if (s.endAt.t <= 0) end(s.endAt.outcome, s.score + s.lives * 150); return }
    s.t += dt
    if (s.t >= s.lim) next(false)
  }, ctrl)

  const pct = clamp(1 - s.t / s.lim, 0, 1)
  return (
    <div className="flex min-h-[520px] flex-col font-mono text-[#39ff88]" style={{ transform: s.shake > 0 ? `translateX(${(Math.random() - .5) * 8}px)` : undefined }}>
      <div className="flex items-center justify-between border-b border-[#39ff88]/30 bg-black/50 p-3 text-sm sm:p-4"><div>FIREWALL <b>{Math.min(s.lv, LEVELS)}/{LEVELS}</b> · node {s.n + 1}/{PER}</div><div>SCORE {s.score}</div><div>{Array.from({ length: 3 }).map((_, i) => <span key={i} className={i < s.lives ? 'text-rose-400' : 'opacity-25'}>♥</span>)}</div></div>
      <div className="flex-1 overflow-hidden bg-black/60 p-4 text-sm leading-relaxed sm:p-6">
        <div className="mb-3 flex gap-1">{Array.from({ length: LEVELS }).map((_, i) => <div key={i} className={`h-2 flex-1 rounded ${i < s.lv - 1 ? 'bg-[#39ff88]' : i === s.lv - 1 ? 'animate-pulse bg-[#39ff88]/60' : 'bg-white/10'}`} />)}</div>
        {s.log.slice(-8).map((l, i) => <div key={i} className={l.includes('✗') || l.includes('TERMINATED') ? 'text-rose-400' : 'opacity-80'}>{l}</div>)}
        <div className="mt-4"><span className="text-white/60">root@vault:~$ </span></div>
        <div className="mt-1 rounded-lg border border-[#39ff88]/30 bg-black/60 p-3"><TypingArea text={text} engine={engine} size="text-lg sm:text-2xl" /></div>
        <div className="mt-4"><div className="mb-1 flex justify-between text-xs"><span>TRACE COUNTDOWN</span><span>{Math.max(0, s.lim - s.t).toFixed(1)}s</span></div>
          <div className="h-3 overflow-hidden rounded bg-white/10"><div className="h-full" style={{ width: pct * 100 + '%', background: pct < 0.3 ? '#ff4d6d' : '#39ff88' }} /></div></div>
      </div>
    </div>
  )
}
