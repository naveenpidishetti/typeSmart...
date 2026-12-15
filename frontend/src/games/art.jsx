// Vector characters for the games. All drawn on a 200x260 canvas with feet at y=250.
const OUT = '#1b1530'

export function Fighter({ x = 0, y = 0, s = 1, flip = false, skin = '#ffe2cc', hair = '#2a2233', suit = '#42b4e6', trim = '#fff', sword = true, pose = 'idle', aura, headband = '#ff5c8d', lunge = 0 }) {
  const atk = pose === 'attack', hurt = pose === 'hurt'
  return (
    <g transform={`translate(${x + (flip ? -lunge : lunge)} ${y}) scale(${flip ? -s : s} ${s})`}>
      {aura && <ellipse cx="100" cy="150" rx="78" ry="110" fill={aura} opacity=".28" className="pulse" style={{ '--d': '0.7s' }} />}
      <ellipse cx="100" cy="252" rx="44" ry="8" fill="#000" opacity=".25" />
      <g transform={hurt ? 'rotate(-6 100 250)' : ''}>
        <rect x="70" y="176" width="24" height="70" rx="10" fill="#2f3b66" stroke={OUT} strokeWidth="3" /><rect x="106" y="176" width="24" height="70" rx="10" fill="#2f3b66" stroke={OUT} strokeWidth="3" />
        <rect x="64" y="236" width="34" height="14" rx="7" fill={trim} stroke={OUT} strokeWidth="3" /><rect x="102" y="236" width="34" height="14" rx="7" fill={trim} stroke={OUT} strokeWidth="3" />
        <path d="M66 100 Q64 180 74 188 L126 188 Q136 180 134 100 Q100 88 66 100Z" fill={suit} stroke={OUT} strokeWidth="3" />
        <path d="M82 100 L100 140 L118 100" fill="none" stroke={trim} strokeWidth="5" strokeLinecap="round" />
        <rect x="66" y="166" width="68" height="10" fill={headband} stroke={OUT} strokeWidth="2.5" />
        {/* back arm */}
        <path d="M70 108 Q50 140 60 168" stroke={suit} strokeWidth="18" strokeLinecap="round" fill="none" /><circle cx="60" cy="170" r="9" fill={skin} stroke={OUT} strokeWidth="2.5" />
        {/* head */}
        <circle cx="100" cy="68" r="38" fill={skin} stroke={OUT} strokeWidth="3" />
        <path d="M60 64 Q56 22 100 20 Q146 22 140 64 Q132 44 112 46 Q100 36 88 46 Q68 44 60 64Z" fill={hair} stroke={OUT} strokeWidth="3" />
        <path d="M70 34 L62 8 L86 26Z M96 26 L100 0 L112 26Z M118 28 L142 10 L136 36Z" fill={hair} stroke={OUT} strokeWidth="2.5" />
        <rect x="62" y="52" width="76" height="9" fill={headband} stroke={OUT} strokeWidth="2" />
        {hurt ? <g stroke={OUT} strokeWidth="3.5" strokeLinecap="round"><path d="M80 72 L92 80 M92 72 L80 80 M108 72 L120 80 M120 72 L108 80" /></g> :
          <g><ellipse cx="86" cy="76" rx="6" ry="9" fill={OUT} /><ellipse cx="114" cy="76" rx="6" ry="9" fill={OUT} /><circle cx="88" cy="72" r="2.6" fill="#fff" /><circle cx="116" cy="72" r="2.6" fill="#fff" /></g>}
        <path d={atk ? 'M90 94 Q100 104 110 94' : 'M92 94 Q100 99 108 94'} stroke={OUT} strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* front arm + sword */}
        <g transform={atk ? 'rotate(28 126 118)' : ''} style={{ transition: 'transform .1s' }}>
          <path d="M128 108 Q158 126 162 150" stroke={suit} strokeWidth="18" strokeLinecap="round" fill="none" /><circle cx="162" cy="152" r="9" fill={skin} stroke={OUT} strokeWidth="2.5" />
          {sword && <g transform="rotate(-30 162 152)"><rect x="158" y="60" width="9" height="96" rx="3" fill="#e8eeff" stroke={OUT} strokeWidth="2.5" /><rect x="148" y="150" width="29" height="8" rx="3" fill="#ffbf6b" stroke={OUT} strokeWidth="2.5" /></g>}
        </g>
      </g>
    </g>
  )
}

const Eyes = ({ cx1, cx2, cy, r = 7, color = '#ffe04b', angry = true }) => (
  <g><circle cx={cx1} cy={cy} r={r} fill={color} stroke={OUT} strokeWidth="2.5" /><circle cx={cx2} cy={cy} r={r} fill={color} stroke={OUT} strokeWidth="2.5" />
    <circle cx={cx1} cy={cy} r={r * 0.4} fill={OUT} /><circle cx={cx2} cy={cy} r={r * 0.4} fill={OUT} />
    {angry && <g stroke={OUT} strokeWidth="4" strokeLinecap="round"><path d={`M${cx1 - r - 3} ${cy - r - 4} L${cx1 + r} ${cy - r + 1}`} /><path d={`M${cx2 + r + 3} ${cy - r - 4} L${cx2 - r} ${cy - r + 1}`} /></g>}</g>
)

export function Monster({ kind = 'slime', x = 0, y = 0, s = 1, flip = false, hurt = false, lunge = 0, tint }) {
  const t = `translate(${x + (flip ? -lunge : lunge)} ${y}) scale(${flip ? -s : s} ${s})`
  const wob = { transformBox: 'fill-box', transformOrigin: '50% 100%' }
  const inner = {
    slime: <g className="bob" style={{ '--d': '1.2s' }}><path d="M30 250 Q20 160 70 130 Q100 112 130 130 Q180 160 170 250Z" fill={tint || '#6fe3a2'} stroke={OUT} strokeWidth="4" /><ellipse cx="78" cy="160" rx="16" ry="10" fill="#fff" opacity=".5" /><Eyes cx1={80} cx2={120} cy={185} color="#fff" r={9} /></g>,
    goblin: <g><rect x="76" y="170" width="20" height="78" rx="8" fill="#5a7a3a" stroke={OUT} strokeWidth="3" /><rect x="106" y="170" width="20" height="78" rx="8" fill="#5a7a3a" stroke={OUT} strokeWidth="3" />
      <path d="M62 110 Q60 180 76 190 L126 190 Q142 180 140 110Z" fill={tint || '#7a4b2a'} stroke={OUT} strokeWidth="3" /><circle cx="101" cy="84" r="38" fill="#8ccc5a" stroke={OUT} strokeWidth="3" />
      <path d="M62 84 L22 64 L64 104Z M140 84 L180 64 L138 104Z" fill="#8ccc5a" stroke={OUT} strokeWidth="3" /><Eyes cx1={88} cx2={114} cy={82} r={7} /><path d="M86 106 L92 100 L100 106 L108 100 L116 106" stroke={OUT} strokeWidth="3" fill="#fff" />
      <rect x="150" y="110" width="12" height="90" rx="4" fill="#8a6a4a" stroke={OUT} strokeWidth="3" /><circle cx="156" cy="108" r="16" fill="#6b4a38" stroke={OUT} strokeWidth="3" /></g>,
    orc: <g><rect x="64" y="176" width="30" height="72" rx="10" fill="#3f5a32" stroke={OUT} strokeWidth="3" /><rect x="108" y="176" width="30" height="72" rx="10" fill="#3f5a32" stroke={OUT} strokeWidth="3" />
      <path d="M44 100 Q38 190 62 196 L140 196 Q164 190 158 100Z" fill={tint || '#8a3a3a'} stroke={OUT} strokeWidth="3" /><circle cx="101" cy="70" r="42" fill="#6a9a4a" stroke={OUT} strokeWidth="3" /><Eyes cx1={86} cx2={116} cy={66} r={8} color="#ff5c5c" />
      <path d="M80 96 L84 80 M122 96 L118 80" stroke="#fff" strokeWidth="7" strokeLinecap="round" /><path d="M30 110 Q16 150 40 164" stroke="#6a9a4a" strokeWidth="26" strokeLinecap="round" fill="none" /><path d="M172 110 Q186 150 162 164" stroke="#6a9a4a" strokeWidth="26" strokeLinecap="round" fill="none" /></g>,
    wolf: <g><path d="M30 190 Q30 120 90 120 L150 130 Q190 140 180 190 L180 246 L150 246 L146 200 L70 200 L66 246 L36 246Z" fill={tint || '#8a94b8'} stroke={OUT} strokeWidth="3.5" /><path d="M140 130 L160 90 L186 100 L190 140Z" fill={tint || '#8a94b8'} stroke={OUT} strokeWidth="3.5" /><path d="M146 100 L148 70 L162 92Z M170 94 L180 66 L186 100Z" fill="#6c7599" stroke={OUT} strokeWidth="3" /><circle cx="170" cy="116" r="6" fill="#ffe04b" stroke={OUT} strokeWidth="2.5" /><path d="M30 150 Q0 120 10 90" stroke={tint || '#8a94b8'} strokeWidth="18" strokeLinecap="round" fill="none" /></g>,
    golem: <g><rect x="54" y="170" width="38" height="78" rx="8" fill="#7a7488" stroke={OUT} strokeWidth="4" /><rect x="110" y="170" width="38" height="78" rx="8" fill="#7a7488" stroke={OUT} strokeWidth="4" /><rect x="40" y="76" width="122" height="112" rx="14" fill={tint || '#8d87a0'} stroke={OUT} strokeWidth="4" /><rect x="76" y="40" width="50" height="48" rx="10" fill="#9a94ad" stroke={OUT} strokeWidth="4" />
      <rect x="86" y="56" width="12" height="9" fill="#ffbf6b" className="pulse" /><rect x="106" y="56" width="12" height="9" fill="#ffbf6b" className="pulse" /><path d="M60 100 L80 120 L66 150 M140 96 L124 130" stroke="#5a5470" strokeWidth="4" fill="none" /><rect x="14" y="90" width="30" height="80" rx="12" fill="#7a7488" stroke={OUT} strokeWidth="4" /><rect x="158" y="90" width="30" height="80" rx="12" fill="#7a7488" stroke={OUT} strokeWidth="4" /></g>,
    demon: <g><path d="M30 60 Q10 20 40 6 Q38 40 60 54Z M170 60 Q190 20 160 6 Q162 40 140 54Z" fill="#3a1030" stroke={OUT} strokeWidth="3.5" /><rect x="64" y="176" width="28" height="72" rx="10" fill="#5a1a3a" stroke={OUT} strokeWidth="3" /><rect x="108" y="176" width="28" height="72" rx="10" fill="#5a1a3a" stroke={OUT} strokeWidth="3" />
      <path d="M42 96 Q34 190 62 198 L140 198 Q168 190 160 96Z" fill={tint || '#8a1f4a'} stroke={OUT} strokeWidth="3.5" /><circle cx="101" cy="70" r="42" fill="#c43a6a" stroke={OUT} strokeWidth="3.5" /><Eyes cx1={86} cx2={116} cy={66} r={8} color="#ffe04b" /><path d="M78 96 Q100 116 124 96" stroke={OUT} strokeWidth="4" fill="#2a0a1a" /><path d="M86 98 L90 108 L96 100 M106 100 L112 108 L116 98" stroke="#fff" strokeWidth="3" fill="none" />
      <path d="M40 100 Q-6 80 -4 140 Q14 120 36 130Z M162 100 Q208 80 206 140 Q188 120 166 130Z" fill="#4a1038" stroke={OUT} strokeWidth="3" /></g>,
    boss: <g><path d="M10 150 Q-30 60 30 10 Q30 70 66 90Z M190 150 Q230 60 170 10 Q170 70 134 90Z" fill="#2a0a1a" stroke={OUT} strokeWidth="4" />
      <rect x="56" y="176" width="36" height="72" rx="12" fill="#3a0f2a" stroke={OUT} strokeWidth="4" /><rect x="110" y="176" width="36" height="72" rx="12" fill="#3a0f2a" stroke={OUT} strokeWidth="4" />
      <path d="M32 92 Q20 196 56 206 L146 206 Q182 196 170 92Z" fill={tint || '#5a1236'} stroke={OUT} strokeWidth="4" /><circle cx="101" cy="64" r="46" fill="#8a2a5a" stroke={OUT} strokeWidth="4" />
      <path d="M62 38 L48 -6 L84 28Z M140 38 L154 -6 L118 28Z M94 22 L101 -10 L108 22Z" fill="#ffd9a0" stroke={OUT} strokeWidth="3" /><Eyes cx1={84} cx2={118} cy={62} r={10} color="#ff3b3b" /><path d="M72 92 Q101 118 130 92" stroke={OUT} strokeWidth="4" fill="#1a0510" /><path d="M80 94 L85 106 M96 98 L98 110 M110 98 L112 110 M120 94 L117 106" stroke="#fff" strokeWidth="4" />
      <circle cx="101" cy="140" r="16" fill="#ff5c5c" className="pulse" style={{ '--d': '1s' }} stroke={OUT} strokeWidth="3" /></g>,
    crystal: <g className="bob" style={{ '--d': '2s' }}><path d="M100 10 L150 90 L130 220 L100 250 L70 220 L50 90Z" fill={tint || '#b57bff'} stroke={OUT} strokeWidth="4" /><path d="M100 10 L100 250 M50 90 L150 90" stroke="#fff" strokeOpacity=".5" strokeWidth="3" /><path d="M70 60 L90 90 L82 180" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" /></g>,
    samurai: null,
  }[kind]
  return <g transform={t} style={hurt ? { filter: 'brightness(2.2) saturate(.4)' } : undefined}><ellipse cx="100" cy="252" rx="52" ry="8" fill="#000" opacity=".25" />{inner}</g>
}

export function Ship({ x, y, s = 1, color = '#6cc5f0', enemy = false, boss = false, fire = false }) {
  const f = enemy ? '#ff6a88' : color
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) ${enemy ? 'rotate(180)' : ''}`}>
      <path d={boss ? 'M0 -34 L60 20 L30 34 L0 24 L-30 34 L-60 20Z' : 'M0 -30 L26 20 L10 14 L0 26 L-10 14 L-26 20Z'} fill={f} stroke={OUT} strokeWidth="3" />
      <ellipse cx="0" cy="-4" rx="8" ry="12" fill="#cfefff" stroke={OUT} strokeWidth="2.5" />
      {!enemy && <path className="pulse" style={{ '--d': '.18s' }} d="M-6 26 L0 46 L6 26Z" fill="#ffbf6b" />}
      {fire && <circle r="10" cy="-36" fill="#fff" opacity=".8" />}
    </g>
  )
}

export function Zombie({ x, y, s = 1, step = 0, color = '#7fb06a' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="22" ry="5" fill="#000" opacity=".3" />
      <g transform={`rotate(${Math.sin(step) * 4})`}>
        <rect x="-14" y="-40" width="10" height="38" rx="4" fill="#3a4a6a" /><rect x="4" y="-40" width="10" height="38" rx="4" fill="#3a4a6a" transform={`translate(0 ${Math.sin(step) * 2})`} />
        <rect x="-18" y="-84" width="36" height="48" rx="8" fill="#7a5a4a" stroke={OUT} strokeWidth="2.5" />
        <path d="M-18 -70 Q-46 -66 -50 -58 M18 -70 Q46 -66 50 -58" stroke={color} strokeWidth="9" strokeLinecap="round" fill="none" />
        <circle cx="0" cy="-100" r="19" fill={color} stroke={OUT} strokeWidth="2.5" /><circle cx="-7" cy="-102" r="4.5" fill="#fff" /><circle cx="7" cy="-102" r="4.5" fill="#fff" /><circle cx="-7" cy="-102" r="1.8" fill={OUT} /><circle cx="7" cy="-101" r="1.8" fill={OUT} /><path d="M-7 -92 L7 -92" stroke={OUT} strokeWidth="2.5" />
      </g>
    </g>
  )
}

export function Shadow({ x, y, s = 1, flip = false, run = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx="0" cy="2" rx="20" ry="4.5" fill="#000" opacity=".3" />
      <g transform={`skewX(${Math.sin(run) * 4})`}>
        <path d="M-14 -4 L-8 -44 L8 -44 L14 -4Z" fill="#14122a" stroke="#6a5fd8" strokeWidth="1.5" /><rect x="-16" y="-82" width="32" height="44" rx="10" fill="#1c1a3a" stroke="#6a5fd8" strokeWidth="1.5" />
        <circle cx="0" cy="-96" r="17" fill="#1c1a3a" stroke="#6a5fd8" strokeWidth="1.5" /><rect x="-14" y="-102" width="28" height="9" rx="3" fill="#ff4d6d" /><circle cx="6" cy="-98" r="2.5" fill="#fff" /><path d="M16 -70 L40 -76" stroke="#ccd" strokeWidth="3" />
      </g>
    </g>
  )
}

export function Car({ x, y, s = 1, color = '#35e0ff', boost = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {boost && <path d="M-12 30 L0 90 L12 30Z" fill="#ffbf6b" opacity=".9" className="pulse" style={{ '--d': '.1s' }} />}
      <rect x="-22" y="-44" width="44" height="82" rx="14" fill={color} stroke={OUT} strokeWidth="3" /><rect x="-15" y="-24" width="30" height="26" rx="8" fill="#0f1a2e" stroke={OUT} strokeWidth="2" /><rect x="-30" y="-36" width="9" height="22" rx="3" fill={OUT} /><rect x="21" y="-36" width="9" height="22" rx="3" fill={OUT} /><rect x="-30" y="14" width="9" height="24" rx="3" fill={OUT} /><rect x="21" y="14" width="9" height="24" rx="3" fill={OUT} />
      <rect x="-6" y="-40" width="12" height="64" fill="#fff" opacity=".35" />
    </g>
  )
}

export function Runner({ x, y, s = 1, pose = 'run', t = 0, color = '#ffbf6b' }) {
  const slide = pose === 'slide', jump = pose === 'jump'
  const l = Math.sin(t * 14) * 26
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) ${slide ? 'rotate(-70 0 -40) translate(10 20)' : ''}`}>
      <ellipse cx="0" cy="2" rx="22" ry="5" fill="#000" opacity=".25" transform={jump ? 'scale(.7)' : ''} />
      <g transform={`rotate(${jump ? -8 : 6} 0 -40)`}>
        <rect x="-8" y="-46" width="11" height="44" rx="5" fill="#2f3b66" transform={`rotate(${jump ? -40 : l} -3 -46)`} /><rect x="-3" y="-46" width="11" height="44" rx="5" fill="#2f3b66" transform={`rotate(${jump ? 30 : -l} 3 -46)`} />
        <rect x="-16" y="-96" width="32" height="54" rx="10" fill={color} stroke={OUT} strokeWidth="2.5" />
        <path d="M-14 -80 Q-34 -66 -34 -44" stroke={color} strokeWidth="9" strokeLinecap="round" fill="none" transform={`rotate(${-l * .6} -14 -80)`} /><path d="M14 -80 Q34 -66 34 -44" stroke={color} strokeWidth="9" strokeLinecap="round" fill="none" transform={`rotate(${l * .6} 14 -80)`} />
        <circle cx="0" cy="-112" r="19" fill="#ffe2cc" stroke={OUT} strokeWidth="2.5" /><path d="M-20 -112 Q-22 -136 2 -134 Q22 -134 20 -112 Q8 -124 -4 -122 Q-14 -124 -20 -112Z" fill="#2a2233" stroke={OUT} strokeWidth="2" />
        <path d="M-20 -118 L-40 -110 L-26 -104Z" fill="#ff5c8d" /><circle cx="8" cy="-110" r="2.8" fill={OUT} />
      </g>
    </g>
  )
}
