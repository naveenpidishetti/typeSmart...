import { useEffect, useRef } from 'react'

/** Renders target text with green (done), red (wrong key pressed), amber (had an error), and current-char highlight. */
export default function TypingArea({ text, engine, className = '', size = 'text-2xl', light = false }) {
  const cur = useRef(null)
  useEffect(() => { cur.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [engine.pos])
  return (
    <div className={`typing-area font-mono leading-relaxed ${size} ${className}`} aria-label="Text to type">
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
