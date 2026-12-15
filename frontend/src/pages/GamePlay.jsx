import { lazy, Suspense } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { GAME_BY_ID } from '../games/registry'
import GameFrame from '../games/GameFrame'
import { Spinner } from '../components/ui'

const IMPLS = {
  duel: lazy(() => import('../games/DuelGame')), survive: lazy(() => import('../games/SurvivalGame')),
  race: lazy(() => import('../games/RaceGame')), runner: lazy(() => import('../games/RunnerGame')),
  tower: lazy(() => import('../games/TowerGame')), hoops: lazy(() => import('../games/HoopsGame')),
  hacker: lazy(() => import('../games/HackerGame')),
}

export default function GamePlay() {
  const { id } = useParams(); const game = GAME_BY_ID[id]
  if (!game) return <Navigate to="/arena" replace />
  const Impl = IMPLS[game.kind]
  return <Suspense fallback={<Spinner label="Loading game…" />}><GameFrame key={id} game={game} Impl={Impl} /></Suspense>
}
