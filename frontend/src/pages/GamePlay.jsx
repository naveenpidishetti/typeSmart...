import { Suspense } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { GAME_BY_ID } from '../games/registry'
import { GAME_IMPLS } from '../games/impls'
import GameFrame from '../games/GameFrame'
import { Spinner } from '../components/ui'

export default function GamePlay() {
  const { id } = useParams(); const game = GAME_BY_ID[id]
  if (!game) return <Navigate to="/arena" replace />
  const Impl = GAME_IMPLS[game.kind]
  return <Suspense fallback={<Spinner label="Loading game…" />}><GameFrame key={id} game={game} Impl={Impl} /></Suspense>
}
