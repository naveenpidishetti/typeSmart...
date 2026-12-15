import { Pine, Cloud, Grass, Particles, Chibi, RoundTree } from './parts'

export default function Autumn({ motion }) {
  return (
    <div className="scene-root">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="au-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd9a0" /><stop offset="1" stopColor="#fff0cf" /></linearGradient>
          <linearGradient id="au-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2b24b" /><stop offset="1" stopColor="#d9802e" /></linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#au-sky)" />
        <Cloud x={500} y={130} s={1.5} fill="#fff6e0" op={0.8} d={220} />
        <g opacity=".55">{[100, 330, 560, 780, 1020, 1240, 1480].map((x, i) => <RoundTree key={i} x={x} y={600} h={300 + (i % 3) * 40} trunk="#8a6049" leaf="#f0a24a" leaf2="#f6c36a" seed={i + 20} delay={i} />)}</g>
        <g style={{ mixBlendMode: 'screen' }}>{[0, 1, 2, 3].map(i => <polygon key={i} className="pulse" style={{ '--d': (6 + i) + 's', '--delay': -i * 1.4 + 's' }} points={`${420 + i * 90},0 ${500 + i * 90},0 ${100 + i * 120},900 ${-40 + i * 120},900`} fill="#fff2b0" opacity=".2" />)}</g>
        <path d="M0 620 Q400 580 800 630 T1600 610 L1600 900 L0 900Z" fill="url(#au-ground)" />
        {/* path */}
        <path d="M560 900 Q700 760 820 650 L900 650 Q860 780 1040 900Z" fill="#f8e4b8" />
        {/* fence */}
        <g stroke="#8a6a55" strokeWidth="8" strokeLinecap="round">{Array.from({ length: 9 }).map((_, i) => <line key={i} x1={80 + i * 60} y1={720 - i * 6} x2={80 + i * 60} y2={662 - i * 6} />)}<line x1="70" y1="690" x2="620" y2="660" /><line x1="70" y1="712" x2="620" y2="682" /></g>
        {/* canopy maples */}
        <g className="sway-t" style={{ '--d': '11s' }}>
          <path d="M-20 -20 L1600 -20 L1600 150 Q1300 260 1000 170 Q800 100 600 210 Q300 300 -20 170Z" fill="#e8782a" />
          {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={30 + i * 105} cy={170 + ((i * 53) % 90)} r={70 + (i % 4) * 14} fill={['#f4a23c', '#e8782a', '#f6c36a', '#c9561e'][i % 4]} />)}
        </g>
        <path d="M1260 900 Q1320 600 1240 220 L1440 220 Q1400 600 1500 900Z" fill="#6b4a38" /><path d="M1340 900 Q1370 600 1330 220 L1370 220 Q1380 600 1400 900Z" fill="#8a6049" opacity=".5" />
        <path d="M-40 900 Q60 560 40 200 L220 200 Q190 560 290 900Z" fill="#6b4a38" />
        <g fill="#e8782a" opacity=".9">{Array.from({ length: 40 }).map((_, i) => <ellipse key={i} cx={(i * 197) % 1600} cy={840 + (i * 37) % 60} rx="16" ry="6" fill={['#f4a23c', '#e8782a', '#c9561e', '#f6c36a'][i % 4]} />)}</g>
        <Grass x={400} y={895} n={20} w={800} h={36} c="#b8a043" seed={3} />
        <Chibi x={1340} y={872} scale={0.86} pose="front" hair="#3a2d2a" top="#fff" bottom="#f1ede4" hat="beanie" hatColor="#fff" look={-1} />
      </svg>
      <Particles kind="maple" count={26} motion={motion} colors={['#e8782a', '#f4a23c', '#c9561e', '#f6c36a']} size={[14, 26]} wind={1} />
    </div>
  )
}
