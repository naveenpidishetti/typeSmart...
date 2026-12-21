import { lazy } from 'react'

export const GAME_IMPLS = {
  duel: lazy(() => import('./DuelGame')),
  survive: lazy(() => import('./SurvivalGame')),
  race: lazy(() => import('./RaceGame')),
  runner: lazy(() => import('./RunnerGame')),
  tower: lazy(() => import('./TowerGame')),
  hoops: lazy(() => import('./HoopsGame')),
  hacker: lazy(() => import('./HackerGame')),
}
