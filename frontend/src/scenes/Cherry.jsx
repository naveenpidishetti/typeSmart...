import { Blossom, Cloud, Grass, Flowers, Butterfly, Particles, Chibi, RoundTree } from './parts'

export default function Cherry({ motion }) {
  return (
    <div className="scene-root">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ch-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6cc5f0" /><stop offset="1" stopColor="#d6f1fb" /></linearGradient>
          <linearGradient id="ch-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a7dc78" /><stop offset="1" stopColor="#5fb35a" /></linearGradient>
          <linearGradient id="ch-river" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d7ecf8" /><stop offset="1" stopColor="#b5c9ee" /></linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#ch-sky)" />
        <Cloud x={360} y={190} s={2} fill="#fff" op={0.95} d={200} /><Cloud x={1150} y={140} s={1.6} fill="#fff" op={0.9} d={230} delay={-90} />
        <g>{[760, 940, 1100, 1260, 1420, 560].map((x, i) => <Blossom key={i} x={x} y={560} h={240 + (i % 3) * 30} seed={i + 4} delay={i} blobs={7} />)}</g>
        <path d="M0 560 Q400 520 800 560 T1600 540 L1600 900 L0 900Z" fill="url(#ch-grass)" />
        {/* river with petals */}
        <path d="M640 570 Q540 700 760 760 Q1000 820 1180 900 L1500 900 Q1220 780 1000 720 Q820 670 900 570Z" fill="url(#ch-river)" />
        {[0, 1, 2, 3, 4, 5].map(i => <ellipse key={i} className="drift" style={{ '--d': (34 + i * 6) + 's', '--delay': -i * 7 + 's', '--tx': '900px', '--fx': '-300px' }} cx={820 + (i % 3) * 60} cy={740 + i * 20} rx="10" ry="4" fill="#ffc4d9" />)}
        {[0, 1, 2].map(i => <ellipse key={'r' + i} className="ripple" style={{ '--d': '3s', '--delay': -i + 's' }} cx={900 + i * 80} cy={780 + i * 22} rx="40" ry="8" fill="none" stroke="#fff" strokeWidth="2" />)}
        {/* small wooden bridge */}
        <g transform="translate(860 706)"><path d="M0 0 Q90 -46 190 0 L190 12 Q90 -34 0 12Z" fill="#8a5a3c" /><rect x="0" y="-22" width="6" height="30" fill="#6b4a38" /><rect x="184" y="-22" width="6" height="30" fill="#6b4a38" /><path d="M0 -20 Q90 -66 190 -20" stroke="#a87a55" strokeWidth="6" fill="none" /></g>
        {/* big sakura tree, canopy sways */}
        <path d="M70 900 Q150 500 120 260 Q300 380 330 140 L420 150 Q340 420 330 520 Q380 760 300 900Z" fill="#5a4048" />
        <g className="sway-t" style={{ '--d': '10s' }}>
          {[[200, 160, 190], [380, 80, 170], [520, 190, 150], [90, 300, 150], [290, 300, 160], [480, 330, 120], [620, 120, 120], [700, 240, 110]].map(([cx, cy, r], i) => <g key={i}><circle cx={cx} cy={cy} r={r} fill={i % 2 ? '#ffc4d9' : '#ffb0cc'} /><circle cx={cx - r * 0.2} cy={cy - r * 0.25} r={r * 0.6} fill="#ffe1ec" opacity=".8" /></g>)}
        </g>
        <Grass x={0} y={890} n={26} w={640} h={44} seed={2} /><Grass x={1000} y={895} n={26} w={600} h={44} c="#4c9f52" seed={6} />
        <Flowers x={720} y={880} n={12} w={500} /><Flowers x={30} y={870} n={8} w={260} colors={['#fff', '#ffc4d9']} seed={11} />
        <Chibi x={1290} y={862} scale={0.66} pose="front" hair="#4a3426" coat="#20304f" top="#20304f" bottom="#c97a96" look={1} />
        <Chibi x={1400} y={862} scale={0.66} pose="front" hair="#cdb48e" top="#e8e8f2" bottom="#ff9fc0" hat="bow" look={-1} />
      </svg>
      <Particles kind="petal" count={44} motion={motion} colors={['#ffc4d9', '#ffb0cc', '#fff', '#ffd9e6']} wind={1.2} size={[9, 20]} />
      {motion !== 'off' && <><Butterfly x="48%" y="62%" color="#fff" /><Butterfly x="70%" y="52%" color="#ffd36b" delay={7} d={17} /></>}
    </div>
  )
}
