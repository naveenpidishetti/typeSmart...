import { Pine, Grass, Rays, Particles, Chibi, Birds } from './parts'

export default function Waterfall({ motion }) {
  const streams = Array.from({ length: 22 }, (_, i) => 640 + i * 20)
  return (
    <div className="scene-root">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="wf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fc8ea" /><stop offset="1" stopColor="#cdeedd" /></linearGradient>
          <linearGradient id="wf-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5e5560" /><stop offset="1" stopColor="#2f2c3a" /></linearGradient>
          <linearGradient id="wf-fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4fbff" /><stop offset="1" stopColor="#a9dff2" /></linearGradient>
          <linearGradient id="wf-pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfeaf5" /><stop offset="1" stopColor="#6bbfd9" /></linearGradient>
          <filter id="wf-blur"><feGaussianBlur stdDeviation="14" /></filter>
        </defs>
        <rect width="1600" height="900" fill="url(#wf-sky)" />
        <g opacity=".55">{[50, 200, 380, 560, 1010, 1190, 1380, 1550].map((x, i) => <Pine key={i} x={x} y={470} h={360 + (i % 3) * 50} c1="#6bb78f" c2="#8ccfa8" sway={false} />)}</g>
        <Rays x={780} op={0.2} />
        {/* cliffs */}
        <path d="M0 160 L0 900 L300 900 Q420 640 640 560 L640 420 Q420 460 300 300Z" fill="url(#wf-rock)" />
        <path d="M1600 160 L1600 900 L1300 900 Q1180 640 960 560 L960 420 Q1180 460 1300 300Z" fill="url(#wf-rock)" />
        <path d="M640 420 L960 420 L960 560 L640 560Z" fill="#3f3b4a" />
        <path d="M0 160 Q250 120 420 330 Q250 380 0 330Z" fill="#6cb04e" /><path d="M1600 160 Q1350 120 1180 330 Q1350 380 1600 330Z" fill="#6cb04e" />
        <path d="M0 300 Q220 330 360 520 Q180 560 0 520Z" fill="#7fc15a" opacity=".9" /><path d="M1600 300 Q1380 330 1240 520 Q1420 560 1600 520Z" fill="#7fc15a" opacity=".9" />
        {/* waterfall tiers */}
        <rect x="660" y="420" width="280" height="150" fill="url(#wf-fall)" /><rect x="610" y="560" width="380" height="170" fill="url(#wf-fall)" opacity=".96" />
        <rect x="560" y="720" width="480" height="60" fill="url(#wf-fall)" opacity=".9" />
        <g stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75">
          {streams.slice(2, 16).map((x, i) => <line key={'a' + i} className="flow" style={{ '--d': (0.9 + (i % 4) * 0.15) + 's', '--delay': -i * 0.1 + 's' }} x1={x + 10} y1="430" x2={x + 10} y2="565" />)}
          {streams.map((x, i) => <line key={'b' + i} className="flow" style={{ '--d': (0.8 + (i % 5) * 0.12) + 's', '--delay': -i * 0.13 + 's' }} x1={x - 40} y1="570" x2={x - 40} y2="725" />)}
        </g>
        {/* pool */}
        <path d="M120 800 Q500 740 800 780 T1480 790 L1600 900 L0 900Z" fill="url(#wf-pool)" />
        {[0, 1, 2].map(i => <ellipse key={i} className="ripple" style={{ '--d': '2.4s', '--delay': -i * 0.8 + 's' }} cx="800" cy="786" rx="150" ry="22" fill="none" stroke="#fff" strokeWidth="3" />)}
        {[0, 1, 2, 3, 4].map(i => <g key={i} className="splash" style={{ '--d': (1.3 + i * 0.2) + 's', '--delay': -i * 0.35 + 's' }}><circle cx={640 + i * 80} cy="780" r="9" fill="#fff" /><circle cx={652 + i * 80} cy="768" r="5" fill="#fff" /></g>)}
        {/* floating leaves */}
        {[0, 1, 2].map(i => <g key={i} className="drift" style={{ '--d': (50 + i * 15) + 's', '--delay': -i * 18 + 's' }}><ellipse cx={200 + i * 60} cy={820 + i * 18} rx="12" ry="5" fill={['#8fd06a', '#e8c95a', '#6bb55c'][i]} /></g>)}
        {/* mist */}
        <g filter="url(#wf-blur)">{[0, 1, 2].map(i => <ellipse key={i} className="mist" style={{ '--d': (14 + i * 4) + 's', '--delay': -i * 3 + 's' }} cx={720 + i * 90} cy={770 - i * 10} rx="260" ry="46" fill="#fff" opacity=".6" />)}</g>
        <Grass x={40} y={880} n={20} w={420} h={50} seed={5} /><Grass x={1100} y={885} n={20} w={460} h={50} c="#4c9f52" seed={8} />
        <path d="M0 860 Q200 820 420 850 L420 900 L0 900Z" fill="#5aae55" />
        <Chibi x={300} y={858} scale={0.78} pose="back" hair="#3a2d3f" top="#ffd9a0" bottom="#4a6da0" hat="bow" />
      </svg>
      <Birds y={110} n={2} motion={motion} />
      <Particles kind="leaf" count={10} motion={motion} colors={['#8fd06a', '#e8c95a']} size={[10, 16]} wind={0.6} />
    </div>
  )
}
