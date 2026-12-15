// Standard touch-typing finger map.
export const FINGERS = {
  lp: { name: 'Left little finger', short: 'L pinky', color: '#f27aa6', hand: 'left' },
  lr: { name: 'Left ring finger', short: 'L ring', color: '#ff9f4a', hand: 'left' },
  lm: { name: 'Left middle finger', short: 'L middle', color: '#f4d03f', hand: 'left' },
  li: { name: 'Left index finger', short: 'L index', color: '#5cb85c', hand: 'left' },
  th: { name: 'Thumb (space bar)', short: 'Thumb', color: '#9fdcf8', hand: 'both' },
  ri: { name: 'Right index finger', short: 'R index', color: '#3aa8e0', hand: 'right' },
  rm: { name: 'Right middle finger', short: 'R middle', color: '#8c7ae6', hand: 'right' },
  rr: { name: 'Right ring finger', short: 'R ring', color: '#c56cf0', hand: 'right' },
  rp: { name: 'Right little finger', short: 'R pinky', color: '#ff7675', hand: 'right' },
}

const rows = [
  { keys: '`1234567890-=', fingers: ['lp','lp','lr','lm','li','li','ri','ri','rm','rr','rp','rp','rp'] },
  { keys: 'qwertyuiop[]\\', fingers: ['lp','lr','lm','li','li','ri','ri','rm','rr','rp','rp','rp','rp'] },
  { keys: "asdfghjkl;'", fingers: ['lp','lr','lm','li','li','ri','ri','rm','rr','rp','rp'] },
  { keys: 'zxcvbnm,./', fingers: ['lp','lr','lm','li','li','ri','ri','rm','rr','rp'] },
]
export const KEY_ROWS = rows.map(r => r.keys.split(''))
export const FINGER_OF = { ' ': 'th' }
rows.forEach(r => r.keys.split('').forEach((k, i) => { FINGER_OF[k] = r.fingers[i] }))

const SHIFTED = {
  '~':'`','!':'1','@':'2','#':'3','$':'4','%':'5','^':'6','&':'7','*':'8','(':'9',')':'0','_':'-','+':'=',
  '{':'[','}':']','|':'\\',':':';','"':"'",'<':',','>':'.','?':'/',
}

/** Describe how to type a character: base key, finger, and whether Shift (and which hand's) is needed. */
export function describeChar(ch) {
  if (ch === ' ') return { key: ' ', finger: 'th', shift: null }
  let base = ch, shift = false
  if (/[A-Z]/.test(ch)) { base = ch.toLowerCase(); shift = true }
  else if (SHIFTED[ch]) { base = SHIFTED[ch]; shift = true }
  const finger = FINGER_OF[base] || 'ri'
  const shiftFinger = shift ? (FINGERS[finger].hand === 'left' ? 'rp' : 'lp') : null
  return { key: base, finger, shift: shiftFinger }
}

export const HOME_KEYS = { lp: 'a', lr: 's', lm: 'd', li: 'f', ri: 'j', rm: 'k', rr: 'l', rp: ';' }
