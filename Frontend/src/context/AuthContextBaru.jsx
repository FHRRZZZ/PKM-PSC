import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getMe, login as loginRequest, logout as logoutRequest } from '../api/auth'
import { setCsrfToken, setUnauthorizedHandler } from '../api/client'

const AuthContext = createContext(null)

function clearLegacyToken() {
  try {
    localStorage.removeItem('token')
  } catch {
    // localStorage tidak tersedia.
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const clearSession = useCallback(() => {
    clearLegacyToken()
    setCsrfToken(null)
    setUser(null)
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } finally {
      clearSession()
    }
  }, [clearSession])

  useEffect(() => {
    let cancelled = false
    clearLegacyToken()
    setCsrfToken(null)

    getMe()
      .then((session) => {
        if (!cancelled) {
          setCsrfToken(session.csrfToken)
          setUser(session.user)
        }
      })
      .catch(() => {
        if (!cancelled) clearSession()
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [clearSession])

  useEffect(() => {
    setUnauthorizedHandler(clearSession)
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password)
    setCsrfToken(data.csrfToken)
    setUser(data.user)
    return data.user
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isSuperadmin: user?.role === 'superadmin',
      login,
      logout,
    }),
    [user, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam <AuthProvider>')
  }
  return ctx
}