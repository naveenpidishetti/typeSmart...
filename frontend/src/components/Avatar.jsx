import { Chibi } from '../scenes/parts'

export const AVATAR_STYLES = {
  sora:  { hair: '#2a2233', skin: '#ffe2cc', coat: '#42b4e6', bg: ['#9fdcf8', '#6cc5f0'] },
  mika:  { hair: '#a8582f', skin: '#ffe2cc', coat: '#ff9fc0', bg: ['#ffe1ec', '#ffc4d9'], hat: 'bow' },
  kaito: { hair: '#3a2d2a', skin: '#f6d2b8', coat: '#5cb85c', bg: ['#cfeec0', '#8fd07a'], hat: 'cap', hatColor: '#2c7a3f' },
  hana:  { hair: '#cdb48e', skin: '#ffe2cc', coat: '#c56cf0', bg: ['#ecd7fb', '#c9a0f0'], hat: 'beanie', hatColor: '#fff' },
  ryu:   { hair: '#1f1a2a', skin: '#f1c9aa', coat: '#e8782a', bg: ['#ffd9a0', '#ff9f4a'], hat: 'hood', hatColor: '#e8782a' },
  yuki:  { hair: '#e8ecff', skin: '#ffe9dc', coat: '#8f9be6', bg: ['#dcd9fb', '#bfbaf0'], hat: 'bow' },
}

export default function Avatar({ name = 'sora', size = 64, ring = false }) {
  const a = AVATAR_STYLES[name] || AVATAR_STYLES.sora
  const id = `av-${name}`
  return (
    <svg width={size} height={size} viewBox="-40 -128 80 80" className={`rounded-full ${ring ? 'ring-2 ring-sun-400' : ''}`} role="img" aria-label={`${name} avatar`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a.bg[0]} /><stop offset="1" stopColor={a.bg[1]} /></linearGradient></defs>
      <rect x="-40" y="-128" width="80" height="80" fill={`url(#${id})`} />
      <Chibi x={0} y={0} pose="front" hair={a.hair} skin={a.skin} coat={a.coat} hat={a.hat} hatColor={a.hatColor} />
    </svg>
  )
}
