import { Pine, Cloud, House, Particles, Chibi } from './parts'

export default function Winter({ motion }) {
  return (
    <div className="scene-root">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="wn-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fa6e6" /><stop offset=".5" stopColor="#c8c8f2" /><stop offset="1" stopColor="#f3e6f2" /></linearGradient>
          <linearGradient id="wn-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fdfcff" /><stop offset="1" stopColor="#d6d6f6" /></linearGradient>
          <filter id="wn-blur"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        <rect width="1600" height="900" fill="url(#wn-sky)" />
        <Cloud x={300} y={170} s={1.8} fill="#fff" op={0.85} d={190} /><Cloud x={1000} y={120} s={2.2} fill="#f6f1ff" op={0.8} d={240} delay={-80} /><Cloud x={1400} y={260} s={1.3} fill="#fff" op={0.75} d={160} delay={-40} />
        <path d="M0 470 Q300 380 600 450 T1200 420 T1600 460 L1600 560 L0 560Z" fill="#b6b8e6" opacity=".7" />
        <g opacity=".7" filter="url(#wn-blur)">{[40, 160, 290, 420, 1180, 1300, 1430, 1560].map((x, i) => <Pine key={i} x={x} y={560} h={240 + (i % 3) * 40} c1="#8fb2c8" c2="#a8c6d8" snow sway={false} />)}</g>
        <path d="M0 600 Q250 540 520 600 T1100 590 T1600 600 L1600 900 L0 900Z" fill="url(#wn-snow)" />
        <House x={430} y={660} w={190} wall="#8a6a55" smoke delay={0} />
        <House x={1130} y={640} w={150} wall="#7a5d4d" delay={2} />
        <House x={780} y={610} w={110} wall="#917363" delay={4} />
        {/* fence */}
        <g stroke="#8a6a55" strokeWidth="9" strokeLinecap="round">{Array.from({ length: 10 }).map((_, i) => <line key={i} x1={1180 + i * 44} y1="760" x2={1180 + i * 44} y2="700" />)}<line x1="1170" y1="724" x2="1620" y2="724" /><line x1="1170" y1="746" x2="1620" y2="746" /></g>
        <path d="M0 740 Q300 690 650 750 T1600 740 L1600 900 L0 900Z" fill="#f4f1ff" />
        <path d="M0 830 Q400 790 800 840 T1600 830 L1600 900 L0 900Z" fill="#e3e1fa" />
        {[{ x: 60, y: 790, h: 340 }, { x: 1530, y: 800, h: 380 }].map((p, i) => <Pine key={i} {...p} c1="#2f6f56" c2="#3f8a6a" snow delay={i * 2} />)}
        <Chibi x={1340} y={872} scale={0.82} pose="back" hair="#3a2d3f" coat="#d9473f" bottom="#2f2b3a" hat="cap" hatColor="#d9473f" scarf="#fff" />
        <g fill="#fff" opacity=".35">{[0, 1, 2, 3].map(i => <ellipse key={i} cx={200 + i * 380} cy={880} rx="130" ry="18" />)}</g>
      </svg>
      <Particles kind="snow" count={70} motion={motion} wind={1.6} size={[5, 13]} dur={[9, 18]} />
    </div>
  )
}
