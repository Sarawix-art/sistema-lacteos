import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import * as authService from '../services/authService'
import {
  clearSession,
  getSession,
  getToken,
  saveSession,
} from '../utils/storage'

const AuthContext = createContext(null)

function decodePayload(token) {
  try {
    const base64 = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

function isExpired(token) {
  const payload = decodePayload(token)
  if (!payload?.exp) return false
  return payload.exp * 1000 <= Date.now()
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const stored = getSession()
    if (stored && isExpired(stored.token)) {
      clearSession()
      return null
    }
    return stored
  })
  const [expired, setExpired] = useState(false)

  const logout = useCallback((notificarBackend = true) => {
    const token = getToken()
    if (notificarBackend && token) {
      authService.cerrarSesion(token).catch(() => {
        // El cierre local no debe depender de la red.
      })
    }
    clearSession()
    setSession(null)
  }, [])

  const updateUsuario = useCallback((cambios) => {
    setSession((current) => {
      if (!current?.usuario) return current
      const nextSession = {
        ...current,
        usuario: { ...current.usuario, ...cambios },
      }
      saveSession(nextSession)
      return nextSession
    })
  }, [])

  const login = useCallback(async (correo, password, captcha) => {
    const data = await authService.login(correo, password, captcha)
    if (!data?.access_token || !data?.usuario) {
      throw new Error('La respuesta de autenticación no es válida')
    }
    const nextSession = {
      token: data.access_token,
      usuario: data.usuario,
      iniciadaEn: new Date().toISOString(),
    }
    saveSession(nextSession)
    setSession(nextSession)
    setExpired(false)
    return data.usuario
  }, [])

  useEffect(() => {
    const handleExpired = () => {
      setExpired(true)
      setSession(null)
    }
    window.addEventListener('lacteos:session-expired', handleExpired)
    return () => {
      window.removeEventListener('lacteos:session-expired', handleExpired)
    }
  }, [])

  useEffect(() => {
    if (!session?.token) return undefined
    const payload = decodePayload(session.token)
    if (!payload?.exp) return undefined
    const remaining = payload.exp * 1000 - Date.now()
    if (remaining <= 0) {
      setExpired(true)
      logout(false)
      return undefined
    }
    const timer = window.setTimeout(() => {
      setExpired(true)
      logout(false)
    }, remaining)
    return () => window.clearTimeout(timer)
  }, [session, logout])

  const value = useMemo(
    () => ({
      session,
      usuario: session?.usuario ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session?.token),
      expired,
      login,
      logout,
      updateUsuario,
      clearExpiredFlag: () => setExpired(false),
    }),
    [session, expired, login, logout, updateUsuario],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return context
}
