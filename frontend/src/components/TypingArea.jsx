import { useEffect, useRef } from 'react'
import { Keyboard } from 'lucide-react'

/** Shared transparent <input> overlay so tapping opens the virtual keypad on Android/iOS. */
export function MobileKeyOverlay({ inputProps, focused, active = true, light = false, badgeClass = 'right-1 bottom-1' }) {
  if (!active || !inputProps) return null
  return (
    <>
      <input
        {...inputProps}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0 text-[16px] caret-transparent"
      />
      {!focused && (
        <span
          className={`pointer-events-none absolute z-20 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold sm:hidden ${badgeClass} ${
            light ? 'bg-ink-900/15 text-ink-900/80' : 'bg-sky-400/25 text-sky-200'
          }`}
        >
          <Keyboard size={13} />
          Tap to type
        </span>
      )}
    </>
  )
}

/** Renders target text with green (done), red (wrong key pressed), amber (had an error), and current-char highlight. */
export default function TypingArea({ text, engine, className = '', size = 'text-2xl', light = false }) {
  const cur = useRef(null)
  useEffect(() => { cur.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [engine.pos])
  return (
    <div
      className={`typing-area relative min-h-[3.5rem] w-full font-mono leading-relaxed ${size} ${className}`}
      aria-label="Text to type"
      onClick={() => engine.focus?.()}
    >
      <MobileKeyOverlay inputProps={engine.inputProps} focused={engine.focused} active={engine.active !== false} light={light} />
      {text.split('').map((ch, i) => {
        const done = i < engine.pos, isCur = i === engine.pos, wrong = isCur && engine.wrong
        let cls = light ? 'text-ink-900/45' : 'text-white/45'
        if (done) cls = engine.erroredAt.has(i) ? 'text-sun-500' : (light ? 'text-leaf-700' : 'text-leaf-400')
        if (isCur) cls = (wrong ? 'bg-rose-500/70 text-white rounded' : (light ? 'bg-ink-900/15 text-ink-900 rounded' : 'bg-sky-400/30 text-white rounded') + ' caret')
        return <span key={i} ref={isCur ? cur : null} className={cls + ' whitespace-pre-wrap'}>{ch}</span>
      })}
    </div>
  )
}
