import { Cloud, Birds, Chibi } from './parts'

export default function Beach({ motion }) {
  return (
    <div className="scene-root">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="bc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7e84c9" /><stop offset=".45" stopColor="#f0a6a8" /><stop offset=".8" stopColor="#ffc98a" /><stop offset="1" stopColor="#ffe0a8" /></linearGradient>
          <linearGradient id="bc-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6b79c" /><stop offset=".5" stopColor="#c493b5" /><stop offset="1" stopColor="#8a82c0" /></linearGradient>
          <linearGradient id="bc-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3b6a0" /><stop offset="1" stopColor="#d79a8e" /></linearGradient>
          <radialGradient id="bc-sun"><stop offset="0" stopColor="#fffbe0" /><stop offset=".35" stopColor="#ffe9a0" stopOpacity=".95" /><stop offset="1" stopColor="#ffb870" stopOpacity="0" /></radialGradient>
          <linearGradient id="bc-glint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2c0" stopOpacity=".95" /><stop offset="1" stopColor="#fff2c0" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#bc-sky)" />
        <circle className="pulse" style={{ '--d': '6s' }} cx="800" cy="410" r="260" fill="url(#bc-sun)" />
        <circle cx="800" cy="410" r="44" fill="#fff6c8" />
        <Cloud x={260} y={150} s={1.6} fill="#f3a4b4" op={0.85} d={170} /><Cloud x={900} y={90} s={1.9} fill="#e690aa" op={0.8} d={210} delay={-60} />
        <Cloud x={1300} y={230} s={1.2} fill="#ffc4a0" op={0.85} d={150} delay={-30} /><Cloud x={560} y={280} s={0.9} fill="#ffd4a8" op={0.8} d={190} delay={-100} />
        <path d="M1180 470 Q1380 430 1600 462 L1600 480 L1180 480Z" fill="#6c5a86" opacity=".65" />
        <path d="M0 470 Q240 440 420 472 L420 480 L0 480Z" fill="#6c5a86" opacity=".5" />
        <rect y="470" width="1600" height="270" fill="url(#bc-sea)" />
        <rect className="pulse" style={{ '--d': '3s' }} x="745" y="470" width="110" height="250" fill="url(#bc-glint)" />
        {/* waves */}
        {[0, 1, 2, 3, 4].map(i => (
          <path key={i} className="waveX" style={{ '--d': (7 + i * 1.3) + 's', '--delay': -i * 1.4 + 's' }}
            d={`M-60 ${510 + i * 42} q60 -${8 + i * 2} 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0`} stroke="#fff" strokeOpacity={0.35 + i * 0.07} strokeWidth={2 + i * 0.5} fill="none" />
        ))}
        {/* sand + foam */}
        <path d="M0 700 Q400 650 800 690 T1600 660 L1600 900 L0 900Z" fill="url(#bc-sand)" />
        <g className="shore"><path d="M0 700 Q400 650 800 690 T1600 660" stroke="#fff" strokeWidth="9" fill="none" opacity=".75" strokeLinecap="round" /><path d="M0 716 Q400 666 800 706 T1600 676" stroke="#fff" strokeWidth="4" fill="none" opacity=".5" /></g>
        <path d="M0 760 Q500 730 900 760 T1600 750" stroke="#c98b84" strokeWidth="2" fill="none" opacity=".5" /><path d="M0 830 Q500 800 900 830 T1600 820" stroke="#c98b84" strokeWidth="2" fill="none" opacity=".4" />
        <path d="M1480 900 Q1500 850 1470 810 M1500 900 Q1530 860 1540 820" stroke="#7a8a5a" strokeWidth="5" fill="none" strokeLinecap="round" />
        <Chibi x={1290} y={800} scale={0.66} pose="back" hair="#a8582f" top="#fff" bottom="#7a7fb5" /><Chibi x={1395} y={804} scale={0.66} pose="back" hair="#27223a" top="#fffaf0" bottom="#5b5f9c" />
        {/* golden hour wash */}
        <rect className="pulse" style={{ '--d': '8s' }} width="1600" height="900" fill="#ffb26b" opacity=".08" />
      </svg>
      <Birds y={160} n={4} color="#4a3a6a" motion={motion} />
    </div>
  )
}
