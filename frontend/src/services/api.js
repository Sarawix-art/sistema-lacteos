import axios from 'axios'
import { clearSession, getToken } from '../utils/storage'

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url = error?.config?.url ?? ''
    const isAuthAttempt =
      url.includes('/usuarios/login') ||
      url.includes('/usuarios/recuperar-password') ||
      url.includes('/usuarios/restablecer-password')

    if (status === 401 && !isAuthAttempt) {
      clearSession()
      window.dispatchEvent(new CustomEvent('lacteos:session-expired'))
    }

    return Promise.reject(error)
  },
)

export function getErrorMessage(error, fallback = 'Ocurrió un error inesperado') {
  if (!error) return fallback
  const data = error.response?.data
  if (typeof data === 'string' && data.trim()) return data
  if (data?.mensaje) {
    return Array.isArray(data.mensaje) ? data.mensaje.join('. ') : data.mensaje
  }
  if (data?.message) {
    return Array.isArray(data.message) ? data.message.join('. ') : data.message
  }
  if (data?.error) return String(data.error)
  if (error.code === 'ERR_NETWORK') {
    return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.'
  }
  if (error.code === 'ECONNABORTED') {
    return 'La solicitud tardó demasiado. Intenta nuevamente.'
  }
  return error.message || fallback
}
