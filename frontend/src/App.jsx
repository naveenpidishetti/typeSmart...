import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import { Login, Register, Verify, Forgot, Reset } from './pages/AuthPages'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Lessons = lazy(() => import('./pages/Lessons'))
const Practice = lazy(() => import('./pages/Practice'))
const Arena = lazy(() => import('./pages/Arena'))
const GamePlay = lazy(() => import('./pages/GamePlay'))
const Multiplayer = lazy(() => import('./pages/Multiplayer'))
const Nature = lazy(() => import('./pages/Nature'))
const Progress = lazy(() => import('./pages/Progress'))
const Achievements = lazy(() => import('./pages/Achievements'))
const Profile = lazy(() => import('./pages/Profile'))
const Settings = lazy(() => import('./pages/Settings'))

export function LoadingScreen({ label = 'Loading…' }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_center,#1f3354,#0f1a2e)]">
      <div className="text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 animate-bounce place-items-center rounded-2xl bg-gradient-to-br from-sun-400 to-sakura-400 font-display text-3xl font-extrabold text-ink-900">T</div>
        <div className="font-display text-xl font-bold">Type-Smart</div>
        <div className="mt-1 text-white/60">{label}</div>
        <div className="mx-auto mt-4 h-1.5 w-40 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-[pulse_1s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-sky-400 to-leaf-400" /></div>
      </div>
    </div>
  )
}

function Protected({ children }) {
  const { me, loading } = useAuth(); const loc = useLocation()
  if (loading) return <LoadingScreen />
  if (!me) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  return children
}
function Public({ children }) {
  const { me, loading } = useAuth()
  if (loading) return <LoadingScreen />
  return me ? <Navigate to="/dashboard" replace /> : children
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/login" element={<Public><Login /></Public>} />
          <Route path="/register" element={<Public><Register /></Public>} />
          <Route path="/forgot" element={<Public><Forgot /></Public>} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/reset" element={<Reset />} />
          <Route element={<Protected><Layout /></Protected>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/lessons" element={<Lessons />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/arena" element={<Arena />} />
            <Route path="/arena/:id" element={<GamePlay />} />
            <Route path="/multiplayer" element={<Multiplayer />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          {/* Nature Escape has its own full-bleed layout (supports Peaceful Typing) */}
          <Route path="/nature" element={<Protected><Nature /></Protected>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}
