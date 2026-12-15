import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Reusable typing engine (lessons, practice, nature, games, multiplayer).
 * - Advances only on the correct key; a wrong key never advances (flagged for UI).
 * - Hot path (keystrokes) lives in refs; React state is only updated for display.
 * - WPM = (correct chars / 5) / minutes.
 */
export function computeStats(s, now = performance.now()) {
  const elapsed = s.startedAt ? Math.max(0.001, ((s.endedAt ?? now) - s.startedAt) / 1000) : 0
  const total = s.correct + s.errors
  const minutes = elapsed / 60
  const cpm = minutes > 0 ? s.correct / minutes : 0
  const wpm = cpm / 5
  const iv = s.intervals
  let consistency = 100, avgInterval = 0
  if (iv.length > 2) {
    avgInterval = iv.reduce((a, b) => a + b, 0) / iv.length
    const sd = Math.sqrt(iv.reduce((a, b) => a + (b - avgInterval) ** 2, 0) / iv.length)
    consistency = Math.max(0, Math.min(100, 100 - (sd / (avgInterval || 1)) * 35))
  }
  return {
    wpm: Math.round(wpm * 10) / 10, cpm: Math.round(cpm), correct: s.correct, incorrect: s.errors,
    total, accuracy: total ? Math.round((s.correct / total) * 1000) / 10 : 100,
    errorRate: total ? Math.round((s.errors / total) * 1000) / 10 : 0,
    elapsed, consistency: Math.round(consistency), avgInterval: Math.round(avgInterval),
    pauses: s.pauses, peakWpm: Math.max(s.peakWpm, Math.round(wpm * 10) / 10),
  }
}

export function useTypingEngine({ text, active = true, onComplete, onKey, caseSensitive = true } = {}) {
  const st = useRef(null)
  const [, force] = useState(0)
  const [wrongFlash, setWrongFlash] = useState(null)  // { char, at } of last wrong key
  const [stats, setStats] = useState(() => computeStats(fresh()))
  const cb = useRef({ onComplete, onKey })
  cb.current = { onComplete, onKey }
  const textRef = useRef(text)
  textRef.current = text

  function fresh() {
    return { pos: 0, correct: 0, errors: 0, startedAt: 0, endedAt: null, lastKeyAt: 0, intervals: [],
             pauses: 0, peakWpm: 0, done: false, errAt: new Set(), samples: [] }
  }
  if (!st.current) st.current = fresh()

  const reset = useCallback(() => {
    st.current = fresh(); setWrongFlash(null); setStats(computeStats(st.current)); force(n => n + 1)
  }, [])

  useEffect(() => { reset() }, [text, reset])

  const press = useCallback((ch) => {
    const s = st.current, t = textRef.current
    if (!t || s.done || ch.length !== 1) return
    const now = performance.now()
    if (!s.startedAt) { s.startedAt = now; s.lastKeyAt = now }
    const gap = now - s.lastKeyAt
    const expected = t[s.pos]
    const ok = caseSensitive ? ch === expected : ch.toLowerCase() === expected.toLowerCase()
    if (ok) {
      if (s.pos > 0 || s.correct > 0) { if (gap > 2500) s.pauses++; else if (gap > 0) s.intervals.push(gap) }
      s.lastKeyAt = now
      s.pos++; s.correct++
      const sec = (now - s.startedAt) / 1000
      if (sec > 2) s.peakWpm = Math.max(s.peakWpm, (s.correct / 5) / (sec / 60))
      setWrongFlash(null)
      cb.current.onKey?.({ ok: true, ch, pos: s.pos })
      if (s.pos >= t.length) {
        s.done = true; s.endedAt = now
        const final = computeStats(s, now)
        setStats(final); force(n => n + 1)
        cb.current.onComplete?.(final)
        return
      }
    } else {
      s.errors++; s.errAt.add(s.pos)
      setWrongFlash({ char: ch, at: now })
      cb.current.onKey?.({ ok: false, ch, pos: s.pos, expected })
    }
    force(n => n + 1)
  }, [caseSensitive])

  // Live stats ticker (separate from keystroke handling)
  useEffect(() => {
    const id = setInterval(() => {
      const s = st.current
      if (s.startedAt && !s.done) setStats(computeStats(s))
    }, 250)
    return () => clearInterval(id)
  }, [])

  // Global keyboard capture
  useEffect(() => {
    if (!active) return
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const tag = e.target?.tagName
      if ((tag === 'INPUT' || tag === 'TEXTAREA') && !e.target.dataset.typing) return
      if (e.key.length === 1) { e.preventDefault(); press(e.key) }
      else if (e.key === 'Backspace' || e.key === 'Tab') e.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, press])

  const s = st.current
  return {
    pos: s.pos, done: s.done, started: !!s.startedAt, wrong: wrongFlash,
    erroredAt: s.errAt, stats, press, reset, current: text?.[s.pos],
    getStats: () => computeStats(st.current),
  }
}
