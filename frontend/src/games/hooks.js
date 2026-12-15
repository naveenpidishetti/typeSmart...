import { useEffect, useRef, useState } from 'react'

/** Fixed game loop. `ctrl.current` = { paused, ended }. The callback mutates refs; we re-render ~40fps. */
export function useRaf(cb, ctrl) {
  const [, set] = useState(0)
  const ref = useRef(cb); ref.current = cb
  useEffect(() => {
    let id, last = performance.now(), acc = 0
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (!ctrl.current.paused && !ctrl.current.ended) {
        ref.current(dt); acc += dt
        if (acc >= 1 / 40) { acc = 0; set(n => (n + 1) % 1e9) }
      }
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [ctrl])
}

/** Single-character keyboard capture (ignores shortcuts). */
export function useKeys(handler, active = true) {
  const ref = useRef(handler); ref.current = handler
  useEffect(() => {
    if (!active) return
    const on = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length === 1) { e.preventDefault(); ref.current(e.key) }
      else if (e.key === 'Backspace' || e.key === 'Tab') e.preventDefault()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [active])
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const rand = (a, b) => a + Math.random() * (b - a)
export const lerp = (a, b, t) => a + (b - a) * t
