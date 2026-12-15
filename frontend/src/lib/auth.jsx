import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken } from './api'
import { configureSound } from './sound'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(!!getToken())
  const [reward, setReward] = useState(null)   // last reward payload for the celebration overlay

  const refresh = useCallback(async () => {
    const data = await api('/me'); setMe(data); return data
  }, [])

  useEffect(() => {
    if (!getToken()) return
    refresh().catch(() => setToken(null)).finally(() => setLoading(false))
  }, [refresh])

  useEffect(() => {
    const out = () => { setToken(null); setMe(null) }
    window.addEventListener('typesmart:logout', out)
    return () => window.removeEventListener('typesmart:logout', out)
  }, [])

  useEffect(() => {
    if (me) configureSound({ enabled: me.settings.sound_on, keyClicks: me.settings.keyboard_sound })
  }, [me])

  const login = async (email, password, remember) => {
    const r = await api('/auth/login', { method: 'POST', body: { email, password, remember } })
    setToken(r.access_token, remember)
    await refresh()
  }
  const logout = () => { setToken(null); setMe(null) }

  /** Call with any API response that contains XP info; refreshes profile and queues celebrations. */
  const applyReward = useCallback(async (r) => {
    if (r && (r.xp_earned !== undefined)) setReward(r)
    await refresh().catch(() => {})
  }, [refresh])

  const value = useMemo(() => ({ me, loading, login, logout, refresh, reward, setReward, applyReward }),
    [me, loading, reward, refresh, applyReward])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
