import { lazy, Suspense } from 'react'

// Each environment is its own chunk — lazy-loaded the first time it's opened.
const LOADERS = {
  forest: lazy(() => import('./Forest.jsx')), waterfall: lazy(() => import('./Waterfall.jsx')),
  beach: lazy(() => import('./Beach.jsx')), rain: lazy(() => import('./Rain.jsx')),
  winter: lazy(() => import('./Winter.jsx')), cherry: lazy(() => import('./Cherry.jsx')),
  autumn: lazy(() => import('./Autumn.jsx')),
}

export const ENVIRONMENTS = [
  { id: 'forest', name: 'Green Forest Escape', season: 'summer', blurb: 'Sunlit pines, drifting leaves and fluttering butterflies.', accent: '#5cb85c', text: '#0f3a22' },
  { id: 'waterfall', name: 'Waterfall Escape', season: 'summer', blurb: 'A gentle cascade, cool mist and floating leaves.', accent: '#3aa8e0', text: '#0b3350' },
  { id: 'beach', name: 'Beach Sunset Escape', season: 'summer', blurb: 'Slow waves, drifting clouds and a golden horizon.', accent: '#ff9f4a', text: '#4a2310' },
  { id: 'rain', name: 'Rainy Day Escape', season: 'rainy', blurb: 'Soft rain, puddle ripples and a cozy book.', accent: '#42b4e6', text: '#0b2f3a' },
  { id: 'winter', name: 'Winter Wonderland', season: 'winter', blurb: 'Falling snow, quiet wind and warm glowing windows.', accent: '#8f9be6', text: '#1f2556' },
  { id: 'cherry', name: 'Cherry Blossom Escape', season: 'spring', blurb: 'Petals on the breeze beside a gentle river.', accent: '#f27aa6', text: '#4a1530' },
  { id: 'autumn', name: 'Autumn Maple Escape', season: 'autumn', blurb: 'Golden light and maple leaves under a quiet tree.', accent: '#e8782a', text: '#4a2108' },
]
export const SEASON_ENV = { spring: 'cherry', summer: 'forest', rainy: 'rain', autumn: 'autumn', winter: 'winter' }
export function autoSeason(d = new Date()) {
  const m = d.getMonth() + 1
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'
}

/** motion: 'full' | 'reduced' | 'off'. paused freezes animation (used for gallery thumbnails). */
export default function SceneStage({ env, motion = 'full', paused = false }) {
  const Scene = LOADERS[env] || LOADERS.forest
  const reduceOS = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const m = reduceOS ? 'off' : motion
  return (
    <div className={`scene-anim absolute inset-0 ${m === 'off' ? 'scene-off' : paused ? 'scene-paused' : ''}`}>
      <Suspense fallback={<div className="absolute inset-0 bg-gradient-to-b from-sky-300 to-leaf-300" />}>
        <Scene motion={paused ? 'off' : m} />
      </Suspense>
    </div>
  )
}
