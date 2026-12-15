import { NavLink } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { BrandMark, BrandText } from './Brand'
import { initials } from '../../utils/format'

export default function Sidebar({
  nav,
  open,
  onClose,
  usuario,
  rolLabel,
  onLogout,
  footerNote,
}) {
  const nombre = `${usuario?.nombre ?? ''} ${usuario?.apellido ?? ''}`.trim()

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`.trim()}>
      <div className="sidebar-brand">
        <BrandMark />
        <BrandText subtitle={footerNote ?? 'Agencia Distribuidora'} />
      </div>

      <nav className="sidebar-nav" aria-label="Menú principal">
        {nav.map((group) => (
          <div key={group.label}>
            <div className="nav-group-label">{group.label}</div>
            {group.items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={onClose}
                >
                  <Icon />
                  <span>{item.label}</span>
                  {item.badge && <span className="nav-badge">{item.badge}</span>}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <span className="avatar">{initials(usuario)}</span>
          <div className="sidebar-user-text">
            <strong>{nombre || 'Usuario'}</strong>
            <span>{rolLabel}</span>
          </div>
        </div>
        <button type="button" className="btn sidebar-logout" onClick={onLogout}>
          <LogOut />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
