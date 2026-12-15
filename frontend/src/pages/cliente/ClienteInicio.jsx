import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  FileText,
  Images,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  ShieldCheck,
  ShoppingCart,
  UserRound,
  XCircle,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Button from '../../components/ui/Button'
import { Loading } from '../../components/ui/Feedback'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { verificarZonaCliente } from '../../services/authService'
import { getErrorMessage } from '../../services/api'
import { fullName, initials } from '../../utils/format'

const NO_DISPONIBLE = [
  {
    titulo: 'Historial de pedidos',
    detalle:
      'El backend no expone un endpoint para que un cliente consulte sus propios pedidos.',
  },
  {
    titulo: 'Historial de facturas',
    detalle:
      'Las facturas solo pueden listarse con rol ADMINISTRADOR; no existe una variante para clientes.',
  },
  {
    titulo: 'Edición del perfil',
    detalle:
      'No hay una ruta para que el cliente actualice sus datos personales.',
  },
  {
    titulo: 'Cambio de contraseña autenticado',
    detalle:
      'Solo está disponible la recuperación mediante enlace enviado por correo.',
  },
]

export default function ClienteInicio() {
  const { usuario } = useAuth()
  const toast = useToast()
  const [checking, setChecking] = useState(false)
  const [checkMessage, setCheckMessage] = useState('')

  useEffect(() => {
    document.title = 'Mi panel | Lácteos Plus'
  }, [])

  const handleVerify = async () => {
    setChecking(true)
    try {
      const response = await verificarZonaCliente()
      setCheckMessage(response?.mensaje ?? 'Acceso de cliente verificado.')
      toast.success('El backend confirmó tu acceso como cliente')
    } catch (requestError) {
      setCheckMessage('')
      toast.error(getErrorMessage(requestError))
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Mi panel"
        subtitle="Bienvenido a tu espacio de cliente en Lácteos Plus."
      />

      <section className="hero-panel">
        <div>
          <h2>Hola, {usuario?.nombre ?? 'cliente'}</h2>
          <p>
            Tu cuenta está activa. Desde aquí puedes revisar los datos de tu
            sesión, verificar tu acceso y solicitar la recuperación de tu
            contraseña.
          </p>
        </div>
        <div className="hero-actions">
          <Button variant="primary" onClick={handleVerify} loading={checking}>
            <ShieldCheck />
            Verificar acceso
          </Button>
          <Link to="/cliente/catalogo" className="btn btn-secondary">
            <Images />
            Ver catálogo
          </Link>
          <Link to="/cliente/perfil" className="btn btn-secondary">
            <UserRound />
            Mi perfil
          </Link>
        </div>
      </section>

      {checkMessage && (
        <div className="success-box">
          <CheckCircle2 />
          <div>
            <strong>Acceso confirmado por el backend</strong>
            <p>{checkMessage}</p>
          </div>
        </div>
      )}

      <section className="stat-grid">
        <StatCard
          icon={UserRound}
          label="Cuenta"
          value={fullName(usuario)}
          hint={usuario?.correo ?? 'Correo de la sesión'}
          tone="blue"
        />
        <StatCard
          icon={ShieldCheck}
          label="Rol"
          value={usuario?.rol === 'CLIENTE' ? 'Cliente' : usuario?.rol ?? '—'}
          hint="Rol emitido por el backend en el JWT"
          tone="green"
        />
        <StatCard
          icon={ShoppingCart}
          label="Mis pedidos"
          value="No disponible"
          hint="Sin endpoint para el rol CLIENTE"
          tone="amber"
        />
        <StatCard
          icon={FileText}
          label="Mis facturas"
          value="No disponible"
          hint="Sin endpoint para el rol CLIENTE"
          tone="red"
        />
      </section>

      <section className="dashboard-grid-equal">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Datos de mi cuenta</h3>
              <p>Información entregada por el proceso de inicio de sesión.</p>
            </div>
            <span className="badge badge-green">Sesión válida</span>
          </div>
          <div className="card-body">
            <div className="selected-client" style={{ marginBottom: 16 }}>
              <span className="avatar">{initials(usuario)}</span>
              <div className="selected-client-text">
                <strong>{fullName(usuario)}</strong>
                <span>{usuario?.correo ?? 'Sin correo en la sesión'}</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <span>Nombre</span>
                <strong>{usuario?.nombre ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Apellido</span>
                <strong>{usuario?.apellido ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Correo</span>
                <strong>{usuario?.correo ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Rol</span>
                <strong>{usuario?.rol ?? '—'}</strong>
              </div>
            </div>

            <div className="row wrap" style={{ marginTop: 16 }}>
              <Link to="/cliente/perfil" className="btn btn-soft btn-sm">
                <UserRound />
                Ver mi perfil
                <ArrowRight />
              </Link>
              <Link to="/recuperar-password" className="btn btn-secondary btn-sm">
                <LockKeyhole />
                Recuperar contraseña
              </Link>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Funciones pendientes en el backend</h3>
              <p>Estas secciones no pueden mostrar datos reales todavía.</p>
            </div>
            <span className="badge badge-red">No disponibles</span>
          </div>
          <div className="card-body">
            <div className="report-list">
              {NO_DISPONIBLE.map((item) => (
                <div className="report-row" key={item.titulo}>
                  <span className="activity-icon red">
                    <XCircle />
                  </span>
                  <div className="grow">
                    <strong>{item.titulo}</strong>
                    <span>{item.detalle}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="info-box" style={{ marginTop: 16 }}>
              <CircleAlert />
              <div>
                <strong>Sin datos de ejemplo</strong>
                <p>
                  Para no mostrar información falsa, las páginas de pedidos y
                  facturas explican la limitación en lugar de inventar
                  movimientos.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3>Qué puedes hacer en este portal</h3>
            <p>Acciones respaldadas por endpoints reales del backend.</p>
          </div>
          <span className="badge badge-blue">Disponible</span>
        </div>
        <div className="card-body">
          <div className="feature-grid">
            <div className="feature-card">
              <span className="feature-card-icon">
                <ShieldCheck />
              </span>
              <h3>Verificar tu acceso</h3>
              <p>
                Comprueba con el backend que tu token tiene el rol CLIENTE
                mediante <code className="code-inline">/usuarios/zona-cliente</code>.
              </p>
            </div>
            <div className="feature-card">
              <span className="feature-card-icon">
                <UserRound />
              </span>
              <h3>Consultar tu sesión</h3>
              <p>
                Revisa el correo, rol y vigencia del token en la página de Mi
                perfil.
              </p>
            </div>
            <Link to="/recuperar-password" className="feature-card">
              <span className="feature-card-icon">
                <LockKeyhole />
              </span>
              <h3>Recuperar contraseña</h3>
              <p>
                Solicita un enlace real de recuperación al correo registrado en
                tu cuenta.
              </p>
            </Link>
            <Link to="/cliente/catalogo" className="feature-card">
              <span className="feature-card-icon">
                <Images />
              </span>
              <h3>Catálogo con fotos</h3>
              <p>
                Consulta el envase físico, el contenido y el precio de cada
                presentación disponible.
              </p>
            </Link>
            <div className="feature-card">
              <span className="feature-card-icon">
                <LayoutDashboard />
              </span>
              <h3>Volver al inicio</h3>
              <p>
                Este panel resume el estado de tu cuenta y las funciones
                habilitadas para clientes.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="info-box">
        <ListChecks />
        <div>
          <strong>Alcance del portal de clientes</strong>
          <p>
            El backend actual solo expone a los clientes el perfil autenticado,
            la verificación de rol y la recuperación de contraseña. Las compras,
            pedidos y facturas se gestionan desde el panel administrador.
          </p>
        </div>
      </div>

      {checking && (
        <div className="card card-pad">
          <Loading message="Verificando el acceso de cliente..." />
        </div>
      )}
    </div>
  )
}
