import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { ArrowRight, LogIn, Menu, X } from 'lucide-react'
import { BrandMark, BrandText } from '../components/layout/Brand'
import { useAuth } from '../context/AuthContext'
import { homeForRole } from '../routes/ProtectedRoute'
import { AGENCY } from '../utils/agency'

const PUBLIC_LINKS = [
  { href: '#inicio', label: 'Inicio' },
  { href: '#agencia', label: 'Agencia' },
  { href: '#modulos', label: 'Módulos' },
  { href: '#productos', label: 'Productos' },
  { href: '#acceso', label: 'Acceso' },
]

const CURRENT_YEAR = new Date().getFullYear()

export default function PublicLayout() {
  const { isAuthenticated, usuario } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const panelPath = homeForRole(usuario?.rol)

  return (
    <div className="public-shell">
      <header className="public-header">
        <Link
          to="/"
          className="public-brand"
          aria-label="Lácteos Plus, ir al inicio"
        >
          <BrandMark />
          <BrandText subtitle="Agencia Distribuidora" />
        </Link>

        <nav
          className={`public-nav ${menuOpen ? 'open' : ''}`.trim()}
          aria-label="Navegación pública"
        >
          {PUBLIC_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="public-actions">
          {isAuthenticated ? (
            <Link to={panelPath} className="btn btn-primary btn-sm">
              <ArrowRight />
              Mi panel
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                <LogIn />
                Iniciar sesión
              </Link>
              <Link to="/registro" className="btn btn-primary btn-sm">
                <ArrowRight />
                Crear cuenta
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-icon public-nav-toggle"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main className="public-main">
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="public-footer-inner">
          <div className="public-brand">
            <BrandMark />
            <BrandText subtitle="Sistema de gestión láctea" />
          </div>
          <p className="public-footer-copy">
            © {CURRENT_YEAR} Lácteos Plus · Inventario, ventas y distribución.
          </p>
          <div className="public-footer-links">
            <a href="#agencia">Agencia</a>
            <a href="#productos">Productos</a>
            <a href={AGENCY.phoneHref}>{AGENCY.phoneDisplay}</a>
            <a
              href={AGENCY.mapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              Google Maps
            </a>
            <Link to="/login">Iniciar sesión</Link>
            <Link to="/registro">Crear cuenta</Link>
            <Link to="/recuperar-password">Recuperar contraseña</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
