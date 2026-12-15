import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function homeForRole(rol) {
  if (rol === 'ADMINISTRADOR') return '/admin'
  if (rol === 'CLIENTE') return '/cliente'
  return '/login'
}

export default function ProtectedRoute({ role }) {
  const { isAuthenticated, usuario } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (role && usuario?.rol !== role) {
    return <Navigate to={homeForRole(usuario?.rol)} replace />
  }

  return <Outlet />
}
