import { FINGERS, FINGER_OF, KEY_ROWS, describeChar, HOME_KEYS } from '../lib/fingers'

/** Colour-coded keyboard. `target` is the next character to type; `wrongKey` flashes red; `pressed` flashes green. */
export function KeyboardViz({ target, wrongKey, pressed, onHover, compact = false, showHome = true }) {
  const t = target ? describeChar(target) : null
  const wk = wrongKey ? wrongKey.toLowerCase() : null
  const homeSet = new Set(Object.values(HOME_KEYS))
  const offsets = [0, 14, 22, 36]
  const key = compact ? 'h-7 w-7 text-[11px]' : 'h-10 w-10 sm:h-11 sm:w-11 text-sm'
  return (
    <div className="select-none overflow-x-auto" aria-label="On-screen keyboard">
      <div className="mx-auto w-max space-y-1.5">
        {KEY_ROWS.map((row, ri) => (
          <div key={ri} className="flex gap-1.5" style={{ marginLeft: offsets[ri] * (compact ? 0.8 : 1) }}>
            {row.map(k => {
              const f = FINGERS[FINGER_OF[k]]
              const isTarget = t && t.key === k
              const isShift = false
              const isWrong = wk === k
              const isOk = pressed && pressed.toLowerCase() === k
              return (
                <div key={k} onMouseEnter={() => onHover?.(k)} onMouseLeave={() => onHover?.(null)}
                  className={`relative grid ${key} place-items-center rounded-lg border font-mono font-bold uppercase transition-all duration-100 ${isTarget ? 'scale-110 ring-2 ring-white z-10' : ''}`}
                  style={{
                    background: isWrong ? '#ef4444' : isOk ? '#22c55e' : isTarget ? f.color : f.color + '33',
                    borderColor: f.color, color: isTarget || isWrong || isOk ? '#0f1a2e' : '#fff',
                    boxShadow: isTarget ? `0 0 18px ${f.color}` : undefined,
                  }}>
                  {k}
                  {showHome && homeSet.has(k) && <span className="absolute bottom-1 h-0.5 w-3 rounded bg-white/70" />}
                </div>
              )
            })}
          </div>
        ))}
        <div className="flex justify-center gap-1.5 pt-0.5">
          <div className={`grid h-9 w-16 place-items-center rounded-lg border text-[10px] font-bold ${t?.shift === 'lp' ? 'scale-105 ring-2 ring-white' : ''}`}
            style={{ borderColor: FINGERS.lp.color, background: t?.shift === 'lp' ? FINGERS.lp.color : FINGERS.lp.color + '33', color: t?.shift === 'lp' ? '#0f1a2e' : '#fff' }}>SHIFT</div>
          <div className={`grid h-9 ${compact ? 'w-32' : 'w-64'} place-items-center rounded-lg border text-[10px] font-bold ${t?.key === ' ' ? 'scale-105 ring-2 ring-white' : ''}`}
            style={{ borderColor: FINGERS.th.color, background: wk === ' ' ? '#ef4444' : t?.key === ' ' ? FINGERS.th.color : FINGERS.th.color + '33', color: t?.key === ' ' ? '#0f1a2e' : '#fff' }}>SPACE</div>
          <div className={`grid h-9 w-16 place-items-center rounded-lg border text-[10px] font-bold ${t?.shift === 'rp' ? 'scale-105 ring-2 ring-white' : ''}`}
            style={{ borderColor: FINGERS.rp.color, background: t?.shift === 'rp' ? FINGERS.rp.color : FINGERS.rp.color + '33', color: t?.shift === 'rp' ? '#0f1a2e' : '#fff' }}>SHIFT</div>
        </div>
      </div>
    </div>
  )
}

/** Two-hand guide. Highlights the finger that should press the target key (and Shift finger if needed). */
export function HandsViz({ target, wrong }) {
  const t = target ? describeChar(target) : null
  const active = new Set([t?.finger, t?.shift].filter(Boolean))
  // finger geometry: [id, x, top y, height, width]
  const left = [['lp', 14, 70, 58, 20], ['lr', 42, 40, 78, 22], ['lm', 72, 28, 90, 22], ['li', 102, 40, 78, 22], ['th', 138, 120, 52, 24]]
  const right = [['th', 8, 120, 52, 24], ['ri', 44, 40, 78, 22], ['rm', 74, 28, 90, 22], ['rr', 104, 40, 78, 22], ['rp', 132, 70, 58, 20]]
  const hand = (fingers, ox, label) => (
    <g transform={`translate(${ox} 0)`}>
      <path d="M6 150 Q6 118 22 112 L150 112 Q164 118 164 150 L160 205 Q150 236 84 238 Q26 236 12 205Z" fill="#ffe2cc" opacity=".92" />
      {fingers.map(([id, x, y, h, w]) => {
        const on = active.has(id), f = FINGERS[id]
        return <g key={id}><rect x={x} y={y} width={w} height={h} rx={w / 2} fill={on ? (wrong ? '#ef4444' : f.color) : '#ffe2cc'} stroke={on ? '#fff' : f.color} strokeWidth={on ? 3 : 2} style={on ? { filter: `drop-shadow(0 0 8px ${f.color})` } : undefined} /><circle cx={x + w / 2} cy={y + 8} r="3" fill={f.color} opacity={on ? 0 : 0.8} /></g>
      })}
      <text x="85" y="226" textAnchor="middle" fontSize="12" fontWeight="700" fill="#5a4636">{label}</text>
    </g>
  )
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 370 250" className="w-full max-w-md" role="img" aria-label="Hand position guide">
        {hand(left, 0, 'LEFT')}{hand(right, 190, 'RIGHT')}
      </svg>
      <div className="min-h-[2.5rem] text-center">
        {t ? (<>
          <span className="rounded-full px-3 py-1 font-display font-bold text-ink-900" style={{ background: FINGERS[t.finger].color }}>{FINGERS[t.finger].name}</span>
          {t.shift && <span className="ml-2 rounded-full px-3 py-1 font-display text-sm font-bold text-ink-900" style={{ background: FINGERS[t.shift].color }}>+ Shift ({FINGERS[t.shift].short})</span>}
        </>) : <span className="text-white/50">Finger guide</span>}
      </div>
    </div>
  )
}

export function FingerLegend() {
  return (
    <div className="flex flex-wrap justify-center gap-2 text-xs">
      {Object.entries(FINGERS).map(([id, f]) => <span key={id} className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1"><i className="h-2.5 w-2.5 rounded-full" style={{ background: f.color }} />{f.short}</span>)}
    </div>
  )
}
