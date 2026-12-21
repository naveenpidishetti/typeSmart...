import { useCallback, useEffect, useId, useRef, useState } from 'react'

/**
 * Unified keyboard capture for desktop physical keyboards + mobile virtual keyboards (Android/iOS).
 * Uses a real <input data-typing="1"> so mobile browsers open the soft keypad and deliver IME/onInput characters.
 */
export function useMobileInput({ active = true, onChar } = {}) {
  const inputRef = useRef(null)
  const prevRef = useRef('')
  const cbRef = useRef(onChar)
  cbRef.current = onChar
  const [focused, setFocused] = useState(false)
  const id = useId()

  const clearBuffer = useCallback(() => {
    prevRef.current = ''
    if (inputRef.current) inputRef.current.value = ''
  }, [])

  const focus = useCallback(() => {
    try {
      inputRef.current?.focus({ preventScroll: true })
    } catch {
      inputRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    if (!active) {
      setFocused(false)
      clearBuffer()
      return
    }
    const t = setTimeout(focus, 30)
    return () => clearTimeout(t)
  }, [active, focus, clearBuffer])

  // Global keydown for desktop when user types without clicking the input
  useEffect(() => {
    if (!active) return
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key && e.key.length === 1 && e.keyCode !== 229 && !e.isComposing) {
        e.preventDefault()
        cbRef.current?.(e.key)
      } else if (e.key === 'Backspace' || e.key === 'Tab') {
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])

  const emitAdded = useCallback((val, isComposing) => {
    const prev = prevRef.current
    let i = 0
    while (i < prev.length && i < val.length && prev[i] === val[i]) i++
    const added = val.slice(i)
    prevRef.current = val
    for (const ch of added) {
      if (ch !== '\n' && ch !== '\r') cbRef.current?.(ch)
    }
    if (!isComposing && val.length > 0 && (val.endsWith(' ') || val.length > 32)) {
      clearBuffer()
    }
  }, [clearBuffer])

  const inputProps = {
    id,
    ref: inputRef,
    type: 'text',
    inputMode: 'text',
    autoCapitalize: 'off',
    autoCorrect: 'off',
    autoComplete: 'off',
    spellCheck: false,
    enterKeyHint: 'done',
    'data-typing': '1',
    'aria-label': 'Typing input',
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false)
      clearBuffer()
    },
    onKeyDown: (e) => {
      if (!active) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Backspace' || e.key === 'Tab') {
        if (!prevRef.current) e.preventDefault()
        return
      }
      if (e.key && e.key.length === 1 && e.keyCode !== 229 && !e.nativeEvent?.isComposing) {
        e.preventDefault()
        cbRef.current?.(e.key)
      }
    },
    onInput: (e) => {
      if (!active) return
      emitAdded(e.target.value, Boolean(e.nativeEvent?.isComposing))
    },
    onCompositionEnd: (e) => {
      if (!active) return
      emitAdded(e.target.value, false)
      clearBuffer()
    },
  }

  return { inputProps, inputRef, focused, focus, clearBuffer }
}
