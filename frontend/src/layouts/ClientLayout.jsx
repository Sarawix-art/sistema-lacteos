import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import Header from '../components/layout/Header'
import { useAuth } from '../context/AuthContext'
import { CLIENT_NAV, getPageMeta } from '../routes/navigation'

export default function ClientLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { usuario, logout } = useAuth()
  const meta = getPageMeta(location.pathname)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <Sidebar
        nav={CLIENT_NAV}
        open={open}
        onClose={() => setOpen(false)}
        usuario={usuario}
        rolLabel="Cliente"
        onLogout={handleLogout}
        footerNote="Portal de clientes"
      />
      {open && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Cerrar menú"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="app-main">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          usuario={usuario}
          rolLabel="Cliente"
          onMenuClick={() => setOpen(true)}
          onLogout={handleLogout}
        />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
