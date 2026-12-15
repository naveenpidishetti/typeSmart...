import { Pine, Grass, Rays, Butterfly, Particles, Chibi, Birds } from './parts'

export default function Forest({ motion }) {
  return (
    <div className="scene-root">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="fo-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd4ef" /><stop offset=".55" stopColor="#c9efe0" /><stop offset="1" stopColor="#e9f7d4" /></linearGradient>
          <linearGradient id="fo-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#93d06a" /><stop offset="1" stopColor="#3f9b4f" /></linearGradient>
          <linearGradient id="fo-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a8e1f2" /><stop offset="1" stopColor="#6cc0dd" /></linearGradient>
          <filter id="fo-blur"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <rect width="1600" height="900" fill="url(#fo-sky)" />
        {/* far haze trees */}
        <g opacity=".5" filter="url(#fo-blur)">{[60, 190, 330, 450, 610, 760, 900, 1040, 1180, 1330, 1470, 1580].map((x, i) => <Pine key={i} x={x} y={560} h={300 + (i % 4) * 40} c1="#7fc2a0" c2="#9bd4b3" sway={false} />)}</g>
        <g opacity=".8">{[120, 420, 700, 980, 1260, 1540].map((x, i) => <Pine key={i} x={x} y={610} h={380 + (i % 3) * 50} c1="#3c8a5c" c2="#52a672" delay={i} />)}</g>
        <Rays x={640} />
        {/* rolling ground */}
        <path d="M0 640 Q300 590 640 640 T1300 620 T1600 650 L1600 900 L0 900Z" fill="url(#fo-hill)" />
        <path d="M0 730 Q400 690 800 740 T1600 720 L1600 900 L0 900Z" fill="#4aa957" />
        {/* stream */}
        <path d="M-20 800 Q400 760 760 800 T1620 790 L1620 900 L-20 900Z" fill="url(#fo-water)" />
        {[0, 1, 2, 3].map(i => <path key={i} className="waveX" style={{ '--d': (6 + i) + 's', '--delay': -i * 1.5 + 's' }} d={`M${160 + i * 340} ${815 + i * 8} q40 -8 80 0 t80 0`} stroke="#fff" strokeOpacity=".7" strokeWidth="3" fill="none" strokeLinecap="round" />)}
        {/* big foreground trunks + canopy that sways */}
        <g>
          <path d="M-40 900 Q40 500 20 -20 L190 -20 Q150 480 230 900Z" fill="#6b4a38" /><path d="M20 900 Q90 500 80 -20 L120 -20 Q110 480 150 900Z" fill="#8a6049" opacity=".5" />
          <path d="M1380 900 Q1450 500 1420 -20 L1640 -20 Q1600 480 1660 900Z" fill="#6b4a38" /><path d="M1470 900 Q1520 500 1500 -20 L1540 -20 Q1530 480 1560 900Z" fill="#8a6049" opacity=".5" />
        </g>
        <g className="sway-t" style={{ '--d': '9s' }}>
          <path d="M120 40 Q300 20 420 150 Q300 120 160 140Z" fill="#2f7d4f" /><path d="M170 110 Q320 100 450 210 Q320 190 190 200Z" fill="#3f9b63" />
          <path d="M1500 30 Q1330 20 1200 150 Q1330 120 1480 140Z" fill="#2f7d4f" /><path d="M1450 110 Q1290 100 1160 210 Q1290 190 1430 200Z" fill="#3f9b63" />
        </g>
        <Grass x={180} y={830} n={26} w={520} h={52} />
        <Grass x={940} y={845} n={30} w={620} h={56} c="#4c9f52" seed={9} />
        <Chibi x={1330} y={852} scale={0.8} pose="back" hair="#2b2236" top="#fff6e8" bottom="#5aa66a" hat="bow" />
      </svg>
      <Birds y={130} n={3} motion={motion} />
      <Particles kind="leaf" count={22} motion={motion} colors={['#8fd06a', '#b6e07a', '#e8c95a', '#6bb55c']} size={[12, 22]} />
      {motion !== 'off' && <><Butterfly x="30%" y="58%" /><Butterfly x="62%" y="64%" color="#ffb3cf" delay={6} d={18} /></>}
    </div>
  )
}
