import { Grass, Particles, Chibi, rng } from './parts'

const Hydrangea = ({ x, y, s = 1, c1 = '#8f7bd8', c2 = '#b39cf0' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 Q-60 -60 -100 -30 Q-40 -20 0 0Z M0 0 Q60 -70 110 -40 Q50 -20 0 0Z M0 0 Q-10 -90 -40 -110 Q-10 -60 0 0Z" fill="#3d8f4b" />
    {Array.from({ length: 22 }).map((_, i) => { const a = i * 2.4, r = 14 + (i % 5) * 9; return <circle key={i} cx={Math.cos(a) * r * 1.6} cy={-120 + Math.sin(a) * r} r={11} fill={i % 2 ? c1 : c2} /> })}
  </g>
)

export default function Rain({ motion }) {
  const drops = Array.from({ length: 9 }, (_, i) => ({ x: 120 + ((i * 173) % 1360), d: 8 + (i % 4) * 2.2, delay: -(i * 1.7), y: 80 + (i % 3) * 60 }))
  return (
    <div className="scene-root">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="rn-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4d8f92" /><stop offset=".6" stopColor="#2f6d6c" /><stop offset="1" stopColor="#1f4d52" /></linearGradient>
          <linearGradient id="rn-pond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a9ea6" /><stop offset="1" stopColor="#2c6870" /></linearGradient>
          <filter id="rn-blur"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>
        <rect width="1600" height="900" fill="url(#rn-bg)" />
        <g opacity=".5" filter="url(#rn-blur)">{[80, 300, 540, 760, 1000, 1220, 1440].map((x, i) => <rect key={i} x={x} y="0" width={50 + (i % 3) * 14} height="640" fill="#2c5e56" />)}</g>
        {/* cozy hut glow */}
        <g opacity=".95"><rect x="1060" y="360" width="330" height="190" fill="#6b4a3a" /><path d="M1030 372 L1225 280 L1420 372Z" fill="#4a3a35" /><rect x="1110" y="410" width="90" height="70" fill="#ffd27a" className="pulse" style={{ '--d': '4s' }} /><rect x="1230" y="410" width="90" height="70" fill="#ffc35c" className="pulse" style={{ '--d': '5s', '--delay': '-1s' }} /></g>
        {[0, 1, 2].map(i => <path key={i} d={`M${-40 + i * 580} 0 Q${140 + i * 580} 300 ${60 + i * 580} 560 L${240 + i * 580} 560 Q${340 + i * 580} 300 ${220 + i * 580} 0Z`} fill="#1f5b49" opacity=".16" className="sway-t" style={{ '--d': (10 + i) + 's' }} />)}
        {/* big leaves swaying */}
        {[{ x: 120, y: 120, r: -25 }, { x: 1450, y: 90, r: 25 }].map((l, i) => <g key={i} className="sway-t" style={{ '--d': (8 + i * 2) + 's' }} transform={`translate(${l.x} ${l.y}) rotate(${l.r})`}><path d="M0 0 Q160 -40 240 90 Q120 180 0 0Z" fill="#4faa57" /><path d="M0 0 Q120 40 235 88" stroke="#2f7a3f" strokeWidth="4" fill="none" /></g>)}
        {/* pond */}
        <path d="M-20 640 Q400 600 800 640 T1620 630 L1620 900 L-20 900Z" fill="url(#rn-pond)" />
        {[200, 520, 980, 1340].map((x, i) => <ellipse key={i} cx={x} cy={700 + (i % 2) * 70} rx="56" ry="14" fill="#4aa860" opacity=".95" />)}
        {[0, 1, 2, 3, 4, 5].map(i => <ellipse key={'r' + i} className="ripple" style={{ '--d': (2 + (i % 3) * 0.5) + 's', '--delay': -i * 0.7 + 's' }} cx={260 + i * 220} cy={690 + (i % 3) * 60} rx="46" ry="11" fill="none" stroke="#e8f8ff" strokeWidth="2" />)}
        {[0, 1, 2, 3].map(i => <g key={'s' + i} className="splash" style={{ '--d': '1.2s', '--delay': -i * 0.4 + 's' }}><circle cx={380 + i * 260} cy={730 + (i % 2) * 40} r="5" fill="#fff" /></g>)}
        <Hydrangea x={160} y={880} s={1.2} /><Hydrangea x={1480} y={890} s={1.1} c1="#e07ab0" c2="#f3a8cf" /><Hydrangea x={1340} y={900} s={0.8} />
        <Grass x={380} y={890} n={18} w={700} h={60} c="#4aa860" seed={4} />
        <Chibi x={1330} y={850} scale={0.86} pose="front" coat="#42b4e6" bottom="#5c7b4a" hat="hood" hatColor="#42b4e6" book leaf look={0} />
      </svg>
      <Particles kind="rain" count={110} motion={motion} wind={1.2} size={[18, 30]} />
      {/* glass layer with slow droplets */}
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <rect width="1600" height="900" fill="#cfe9ff" opacity=".05" />
        {drops.map((d, i) => <g key={i} className="droplet" style={{ '--d': d.d + 's', '--delay': d.delay + 's' }}><ellipse cx={d.x} cy={d.y} rx="4" ry="6" fill="#e8f6ff" opacity=".8" /><rect x={d.x - 1} y={d.y - 40} width="2" height="40" fill="#e8f6ff" opacity=".3" /></g>)}
      </svg>
    </div>
  )
}
