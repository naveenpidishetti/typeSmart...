// Shared vector building blocks for Nature Escape scenes. Everything is SVG/CSS, so it stays crisp at 4K.
import React, { useMemo } from 'react'

export function rng(seed) {
  let a = seed >>> 0
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const st = (o) => o

export const Cloud = ({ x, y, s = 1, fill = '#fff', op = 0.9, d = 120, delay = 0 }) => (
  <g className="drift" style={st({ '--d': d + 's', '--delay': delay + 's', '--fx': -(x + 260 * s) + 'px', '--tx': (1860 - x) + 'px' })} opacity={op}>
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <ellipse cx="0" cy="0" rx="120" ry="34" /><ellipse cx="-60" cy="-18" rx="56" ry="36" />
      <ellipse cx="20" cy="-34" rx="66" ry="44" /><ellipse cx="80" cy="-12" rx="50" ry="30" />
    </g>
  </g>
)

export const Pine = ({ x, y, h = 300, c1 = '#2f7d4f', c2 = '#3f9b63', trunk = '#5b4636', snow, sway = true, delay = 0 }) => {
  const w = h * 0.42, tiers = 5
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-h * 0.025} y={-h * 0.14} width={h * 0.05} height={h * 0.14} fill={trunk} />
      <g className={sway ? 'sway' : ''} style={st({ '--d': (6 + (delay % 4)) + 's', '--delay': -delay + 's' })}>
        {Array.from({ length: tiers }).map((_, i) => {
          const t = i / tiers, ty = -h * 0.12 - t * h * 0.82, tw = w * (1 - t * 0.78) , th = h * 0.3
          return (<g key={i}>
            <path d={`M0 ${ty - th} L${tw / 2} ${ty} Q0 ${ty + th * 0.18} ${-tw / 2} ${ty} Z`} fill={i % 2 ? c1 : c2} />
            {snow && <path d={`M0 ${ty - th} L${tw * 0.32} ${ty - th * 0.38} Q0 ${ty - th * 0.5} ${-tw * 0.32} ${ty - th * 0.38} Z`} fill="#fff" opacity=".95" />}
          </g>)
        })}
      </g>
    </g>
  )
}

export const RoundTree = ({ x, y, h = 300, trunk = '#6b4a35', leaf = '#4faa57', leaf2 = '#7cc66a', seed = 1, delay = 0, blobs = 9 }) => {
  const r = useMemo(() => {
    const rd = rng(seed); return Array.from({ length: blobs }, () => ({ dx: (rd() - 0.5) * h * 0.7, dy: -h * 0.62 - rd() * h * 0.38, rr: h * (0.14 + rd() * 0.11), alt: rd() > 0.5 }))
  }, [seed, h, blobs])
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-h * 0.045} 0 Q${-h * 0.03} ${-h * 0.4} ${-h * 0.02} ${-h * 0.66} L${h * 0.02} ${-h * 0.66} Q${h * 0.03} ${-h * 0.4} ${h * 0.045} 0 Z`} fill={trunk} />
      <g className="sway" style={st({ '--d': (7 + (delay % 3)) + 's', '--delay': -delay + 's' })}>
        {r.map((b, i) => <circle key={i} cx={b.dx} cy={b.dy} r={b.rr} fill={b.alt ? leaf2 : leaf} />)}
        {r.slice(0, 4).map((b, i) => <circle key={'h' + i} cx={b.dx - b.rr * 0.25} cy={b.dy - b.rr * 0.25} r={b.rr * 0.55} fill={leaf2} opacity=".55" />)}
      </g>
    </g>
  )
}

export const Blossom = (p) => <RoundTree trunk="#5a4048" leaf="#ffb6cf" leaf2="#ffd9e6" {...p} />

export const Grass = ({ x, y, n = 14, w = 280, h = 36, c = '#5fb35a', seed = 3 }) => {
  const g = useMemo(() => { const rd = rng(seed); return Array.from({ length: n }, () => ({ dx: rd() * w, hh: h * (0.5 + rd() * 0.8), lean: (rd() - 0.5) * 12, d: 3 + rd() * 3, dl: rd() * 3 })) }, [n, w, h, seed])
  return (
    <g transform={`translate(${x} ${y})`} stroke={c} strokeWidth="3" strokeLinecap="round" fill="none">
      {g.map((b, i) => (
        <path key={i} className="sway" style={st({ '--d': b.d + 's', '--delay': -b.dl + 's' })} d={`M${b.dx} 0 Q${b.dx + b.lean * 0.4} ${-b.hh * 0.5} ${b.dx + b.lean} ${-b.hh}`} />
      ))}
    </g>
  )
}

export const Flowers = ({ x, y, n = 10, w = 300, colors = ['#fff', '#ffc4d9', '#ffe49a'], seed = 7 }) => {
  const f = useMemo(() => { const rd = rng(seed); return Array.from({ length: n }, () => ({ dx: rd() * w, hh: 20 + rd() * 26, c: colors[Math.floor(rd() * colors.length)], d: 3 + rd() * 3, dl: rd() * 3 })) }, [n, w, seed, colors])
  return (
    <g transform={`translate(${x} ${y})`}>
      {f.map((a, i) => (
        <g key={i} className="sway" style={st({ '--d': a.d + 's', '--delay': -a.dl + 's' })}>
          <path d={`M${a.dx} 0 Q${a.dx + 3} ${-a.hh * 0.5} ${a.dx} ${-a.hh}`} stroke="#4c9a4d" strokeWidth="2.5" fill="none" />
          <circle cx={a.dx} cy={-a.hh} r="7" fill={a.c} /><circle cx={a.dx} cy={-a.hh} r="2.5" fill="#f2b84b" />
        </g>
      ))}
    </g>
  )
}

export const House = ({ x, y, w = 150, wall = '#8a6a55', roof = '#f4f4fb', snow = true, lit = true, smoke = false, delay = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-w * 0.52} width={w} height={w * 0.52} fill={wall} />
    <path d={`M${-w * 0.6} ${-w * 0.5} L0 ${-w * 0.95} L${w * 0.6} ${-w * 0.5} Z`} fill={roof} />
    {snow && <path d={`M${-w * 0.62} ${-w * 0.5} Q0 ${-w * 0.62} ${w * 0.62} ${-w * 0.5} L${w * 0.6} ${-w * 0.46} L${-w * 0.6} ${-w * 0.46} Z`} fill="#fff" />}
    <rect x={-w * 0.3} y={-w * 0.4} width={w * 0.22} height={w * 0.2} rx="3" fill={lit ? '#ffd27a' : '#6b7a99'} className={lit ? 'pulse' : ''} style={st({ '--delay': -delay + 's', '--d': '3.5s' })} />
    <rect x={w * 0.1} y={-w * 0.4} width={w * 0.22} height={w * 0.2} rx="3" fill={lit ? '#ffc35c' : '#6b7a99'} className={lit ? 'pulse' : ''} style={st({ '--delay': -delay - 1.3 + 's', '--d': '4.2s' })} />
    {lit && <ellipse cx={-w * 0.19} cy={-w * 0.3} rx={w * 0.2} ry={w * 0.14} fill="#ffd27a" opacity=".25" className="pulse" />}
    {smoke && [0, 1, 2].map(i => <circle key={i} className="rise" cx={w * 0.3} cy={-w * 0.95} r="9" fill="#fff" style={st({ '--delay': i * 3 + 's', '--d': '9s' })} />)}
  </g>
)

export const Butterfly = ({ x, y, color = '#ffd36b', delay = 0, d = 14 }) => (
  <div className="fly-b" style={st({ '--x': x, '--y': y, '--d': d + 's', '--delay': -delay + 's' })}>
    <svg viewBox="0 0 26 20"><g className="flap"><ellipse cx="8" cy="8" rx="8" ry="6" fill={color} /><ellipse cx="18" cy="8" rx="8" ry="6" fill={color} /><ellipse cx="9" cy="15" rx="5" ry="4" fill={color} opacity=".8" /><ellipse cx="17" cy="15" rx="5" ry="4" fill={color} opacity=".8" /></g><rect x="12" y="4" width="2" height="13" rx="1" fill="#5a3b2e" /></svg>
  </div>
)

export const Birds = ({ y = 90, n = 3, d = 34, color = '#33405a', delay = 0 }) => (
  <>{Array.from({ length: n }).map((_, i) => (
    <g key={i} className="fly" style={st({ '--d': (d + i * 3) + 's', '--delay': -(delay + i * 2.2) + 's' })}>
      <g transform={`translate(${-80 + i * 26} ${y + (i % 2) * 22 - i * 6})`}>
        <path className="flap" d="M-12 0 Q-6 -9 0 0 Q6 -9 12 0" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </g>
    </g>))}</>
)

export const Rays = ({ x = 900, color = '#fff6c9', op = 0.1, n = 6, spread = 360, top = 0 }) => (
  <g style={{ mixBlendMode: 'screen' }} filter="url(#rays-blur)">
    <defs><filter id="rays-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14" /></filter></defs>
    {Array.from({ length: n }).map((_, i) => (
      <polygon key={i} className="pulse" points={`${x + i * 70},${top} ${x + i * 70 + 26},${top} ${x + i * 70 - spread + i * 90},900 ${x + i * 70 - spread - 40 + i * 90},900`} fill={color} opacity={op * (0.6 + (i % 3) * 0.3)} style={st({ '--d': (5 + i) + 's', '--delay': -i * 1.4 + 's' })} />
    ))}
  </g>
)

/** Small decorative chibi child. Kept tiny by the caller so nature stays the star. */
export function Chibi({ x, y, scale = 1, pose = 'back', skin = '#ffe2cc', hair = '#2a2233', top = '#fff', bottom = '#3b4a73',
  hat = null, hatColor = '#fff', scarf = null, book = false, leaf = false, look = 0, flip = false, coat = null }) {
  const face = pose !== 'back'
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <ellipse cx="0" cy="2" rx="34" ry="6" fill="#000" opacity=".16" />
      {/* legs (sitting) */}
      <ellipse cx="-17" cy="-8" rx="13" ry="8" fill={bottom} /><ellipse cx="17" cy="-8" rx="13" ry="8" fill={bottom} />
      <ellipse cx="-26" cy="-4" rx="8" ry="5" fill="#f4eee6" /><ellipse cx="26" cy="-4" rx="8" ry="5" fill="#f4eee6" />
      {/* body */}
      <path d="M-20 -14 Q-22 -50 -12 -60 L12 -60 Q22 -50 20 -14 Z" fill={coat || top} />
      {coat && <path d="M-20 -14 L20 -14 L18 -22 L-18 -22Z" fill="#fff" opacity=".9" />}
      {scarf && <rect x="-14" y="-66" width="28" height="9" rx="4.5" fill={scarf} />}
      {/* arms */}
      <ellipse cx="-21" cy="-38" rx="6" ry="14" fill={coat || top} transform="rotate(8 -21 -38)" />
      <ellipse cx="21" cy="-38" rx="6" ry="14" fill={coat || top} transform="rotate(-8 21 -38)" />
      {book && <g transform="translate(0 -34)"><rect x="-14" y="-8" width="28" height="18" rx="2" fill="#c9553d" /><rect x="-1" y="-8" width="2" height="18" fill="#7a2f1f" /><rect x="-12" y="-6" width="11" height="14" fill="#fff6e6" /><rect x="1" y="-6" width="11" height="14" fill="#fff6e6" /></g>}
      {/* head */}
      <circle cx="0" cy="-82" r="25" fill={face ? skin : hair} />
      {face ? (<g>
        <path d={`M-26 -84 Q-24 -112 0 -110 Q24 -112 26 -84 Q14 -96 0 -94 Q-14 -96 -26 -84Z`} fill={hair} />
        <path d="M-26 -84 Q-30 -70 -22 -62 L-20 -80Z" fill={hair} /><path d="M26 -84 Q30 -70 22 -62 L20 -80Z" fill={hair} />
        {[-9, 9].map(ex => (<g key={ex}><ellipse cx={ex + look * 4} cy="-80" rx="4.6" ry="6.4" fill="#2a2233" /><circle cx={ex + look * 4 + 1.5} cy="-82.5" r="1.8" fill="#fff" /></g>))}
        <ellipse cx={-15 + look * 3} cy="-72" rx="4" ry="2.4" fill="#ff9fb0" opacity=".6" /><ellipse cx={15 + look * 3} cy="-72" rx="4" ry="2.4" fill="#ff9fb0" opacity=".6" />
        <path d={`M${-3 + look * 4} -70 Q${look * 4} -67 ${3 + look * 4} -70`} stroke="#b3604f" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>) : (<g>
        <path d="M-25 -84 Q-26 -108 0 -108 Q26 -108 25 -84" fill={hair} /><ellipse cx="-24" cy="-80" rx="3.4" ry="5" fill={skin} /><ellipse cx="24" cy="-80" rx="3.4" ry="5" fill={skin} />
        <path d="M-6 -62 Q0 -56 6 -62" fill={skin} />
      </g>)}
      {hat === 'beanie' && <g><path d="M-27 -88 Q-28 -118 0 -118 Q28 -118 27 -88 Q0 -96 -27 -88Z" fill={hatColor} /><circle cx="0" cy="-120" r="6" fill="#ffc4d9" /></g>}
      {hat === 'cap' && <g><path d="M-27 -90 Q-28 -118 0 -118 Q28 -118 27 -90 Q0 -98 -27 -90Z" fill={hatColor} /><path d="M-28 -90 Q-40 -90 -42 -86 Q-32 -84 -22 -88Z" fill={hatColor} /></g>}
      {hat === 'hood' && <path d="M-30 -80 Q-32 -122 0 -122 Q32 -122 30 -80 Q26 -100 0 -102 Q-26 -100 -30 -80Z" fill={hatColor} opacity=".9" />}
      {hat === 'bow' && <g transform="translate(14 -106)"><path d="M0 0 L-12 -8 L-12 8Z M0 0 L12 -8 L12 8Z" fill="#ff7aa6" /><circle r="3.5" fill="#ff5c8d" /></g>}
      {leaf && <g><path d="M4 -64 Q8 -150 26 -170" stroke="#4a9a4a" strokeWidth="4" fill="none" /><path d="M-90 -160 Q-30 -240 70 -190 Q60 -150 10 -142 Q-50 -138 -90 -160Z" fill="#5cb85c" /><path d="M-86 -160 Q-20 -176 62 -190" stroke="#3b8a45" strokeWidth="2.5" fill="none" /></g>}
    </g>
  )
}

/** HTML particle layer: leaves, petals, snow, rain. Counts are scaled by the motion setting. */
export function Particles({ kind, count = 24, motion = 'full', wind = 1, colors, seed = 11, size = [10, 22], dur = [10, 18] }) {
  const n = motion === 'reduced' ? Math.ceil(count * 0.35) : count
  const items = useMemo(() => {
    const rd = rng(seed + kind.length * 17)
    return Array.from({ length: n }, (_, i) => ({
      x: rd() * 100, s: size[0] + rd() * (size[1] - size[0]), d: dur[0] + rd() * (dur[1] - dur[0]), delay: -rd() * dur[1],
      w: (6 + rd() * 14) * wind, sd: 2 + rd() * 3, c: colors ? colors[Math.floor(rd() * colors.length)] : '#fff', i,
    }))
  }, [n, kind, seed, wind, colors, size, dur])
  if (motion === 'off') return null
  if (kind === 'rain') return (
    <div className="particles">{items.map(p => <i key={p.i} className="rain-line" style={st({ '--x': p.x + '%', '--s': (p.s * 2.4) + 'px', '--d': (0.7 + (p.d % 6) / 10) + 's', '--delay': p.delay / 10 + 's', '--w': (-3 * wind) + 'vw' })} />)}</div>)
  return (
    <div className="particles">{items.map(p => (
      <span key={p.i} className="pt" style={st({ '--x': p.x + '%', '--s': p.s + 'px', '--d': p.d + 's', '--delay': p.delay + 's', '--w': p.w + 'vw', '--sd': p.sd + 's' })}>
        {kind === 'snow' && <svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.2" fill={p.c} opacity=".9" /></svg>}
        {kind === 'petal' && <svg viewBox="0 0 20 20"><path d="M10 1 Q19 8 10 19 Q1 8 10 1Z" fill={p.c} opacity=".92" /></svg>}
        {kind === 'leaf' && <svg viewBox="0 0 20 20"><path d="M10 1 Q19 7 16 13 Q12 19 10 19 Q8 19 4 13 Q1 7 10 1Z" fill={p.c} /><path d="M10 3 L10 19" stroke="rgba(0,0,0,.25)" strokeWidth="1" /></svg>}
        {kind === 'maple' && <svg viewBox="0 0 20 20"><path d="M10 1 L12 6 L18 5 L14 10 L17 14 L11 13 L10 19 L9 13 L3 14 L6 10 L2 5 L8 6Z" fill={p.c} /></svg>}
        {kind === 'sparkle' && <svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="2" fill={p.c} /></svg>}
      </span>))}</div>)
}
