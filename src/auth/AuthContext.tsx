import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { AuthUser } from './auth'
import { clearSession, getSession, login as loginImpl, signup as signupImpl } from './auth'

type AuthContextValue = {
  user: AuthUser | null
  login: (email: string, password: string) => { ok: true } | { ok: false; error: string }
  signup: (email: string, password: string) => { ok: true } | { ok: false; error: string }
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getSession())

  const login = useCallback((email: string, password: string) => {
    const res = loginImpl(email, password)
    if (!res.ok) return res
    setUser(res.user)
    return { ok: true as const }
  }, [])

  const signup = useCallback((email: string, password: string) => {
    const res = signupImpl(email, password)
    if (!res.ok) return res
    setUser(res.user)
    return { ok: true as const }
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(() => ({ user, login, signup, logout }), [user, login, signup, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

