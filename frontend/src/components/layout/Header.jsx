import { CalendarDays, LogOut, Menu } from 'lucide-react'
import { formatDate, initials } from '../../utils/format'

export default function Header({ title, subtitle, usuario, rolLabel, onMenuClick, onLogout }) {
  const nombre = `${usuario?.nombre ?? ''} ${usuario?.apellido ?? ''}`.trim()

  return (
    <header className="app-header">
      <button
        type="button"
        className="btn btn-secondary btn-icon menu-toggle"
        onClick={onMenuClick}
        aria-label="Abrir menú"
      >
        <Menu />
      </button>

      <div className="header-title">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="header-actions">
        <span className="header-chip">
          <CalendarDays />
          {formatDate(new Date())}
        </span>
        <div className="header-user">
          <span className="avatar" aria-hidden="true">
            {initials(usuario)}
          </span>
          <div className="header-user-text">
            <strong>{nombre || 'Usuario'}</strong>
            <span>{rolLabel}</span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={onLogout}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
        >
          <LogOut />
        </button>
      </div>
    </header>
  )
}
