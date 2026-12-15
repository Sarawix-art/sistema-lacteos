import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  CircleAlert,
  Clock,
  ExternalLink,
  KeyRound,
  ListChecks,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  UserCog,
  UserRound,
  Users,
  XCircle,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Button from '../../components/ui/Button'
import StatusBadge from '../../components/ui/StatusBadge'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { obtenerPerfil } from '../../services/authService'
import { formatDateTime, fullName, initials } from '../../utils/format'

const ENDPOINTS = [
  {
    metodo: 'GET',
    ruta: '/usuarios/captcha',
    acceso: 'Público',
    descripcion: 'Genera el CAPTCHA de un solo uso para login y registro.',
  },
  {
    metodo: 'POST',
    ruta: '/usuarios/registro',
    acceso: 'Público',
    descripcion:
      'Crea la cuenta de cliente (usuario + cliente) con rol CLIENTE.',
  },
  {
    metodo: 'POST',
    ruta: '/usuarios/login',
    acceso: 'Público',
    descripcion:
      'Inicio de sesión con CAPTCHA, bloqueo por intentos y emisión del JWT.',
  },
  {
    metodo: 'POST',
    ruta: '/usuarios/logout',
    acceso: 'Autenticado',
    descripcion: 'Cierra la sesión y registra el evento SALIDA.',
  },
  {
    metodo: 'POST',
    ruta: '/usuarios/recuperar-password',
    acceso: 'Público',
    descripcion: 'Solicita el enlace de recuperación por correo.',
  },
  {
    metodo: 'POST',
    ruta: '/usuarios/restablecer-password',
    acceso: 'Público',
    descripcion: 'Restablece la contraseña con el token del correo.',
  },
  {
    metodo: 'PATCH',
    ruta: '/usuarios/cambiar-password',
    acceso: 'Autenticado',
    descripcion:
      'Cambia la contraseña validando la actual y la fortaleza de la nueva.',
  },
  {
    metodo: 'GET',
    ruta: '/usuarios/perfil',
    acceso: 'Autenticado',
    descripcion: 'Devuelve el contenido del token en sesión.',
  },
  {
    metodo: 'GET',
    ruta: '/usuarios/zona-cliente',
    acceso: 'CLIENTE',
    descripcion: 'Comprueba el acceso con rol de cliente.',
  },
  {
    metodo: 'GET',
    ruta: '/usuarios/administracion',
    acceso: 'ADMINISTRADOR',
    descripcion: 'Comprueba el acceso con rol de administrador.',
  },
]

const PENDIENTES = [
  'Listar los usuarios registrados y sus cuentas.',
  'Crear administradores desde la interfaz.',
  'Editar correo o rol de un usuario.',
  'Activar o desactivar cuentas desde esta pantalla.',
  'Consultar intentos fallidos o bloqueos de cuenta.',
]

export default function Usuarios() {
  const { usuario: sessionUser } = useAuth()
  const toast = useToast()

  const { data, loading, error, reload } = useApiResource(obtenerPerfil, [])

  useEffect(() => {
    document.title = 'Usuarios | Lácteos Plus'
  }, [])

  const perfil = data?.usuario ?? null
  const tokenExpira = perfil?.exp ? new Date(perfil.exp * 1000) : null
  const tokenEmitido = perfil?.iat ? new Date(perfil.iat * 1000) : null

  const handleRefresh = async () => {
    const result = await reload({ silent: true })
    if (result) toast.success('Perfil verificado con el backend')
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="Usuarios" subtitle="Verificando la sesión actual..." />
        <div className="card card-pad">
          <Loading message="Consultando el perfil autenticado..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Usuarios"
          subtitle="Estado de las cuentas y roles del sistema."
        />
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudo verificar la sesión"
        />
        <div className="info-box">
          <CircleAlert />
          <div>
            <strong>El backend no expone un listado de usuarios</strong>
            <p>
              Esta pantalla solo puede mostrar la cuenta autenticada. No existe
              un endpoint para consultar, crear, editar o desactivar usuarios.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Usuarios"
        subtitle="Información real de la cuenta autenticada y de los endpoints de usuarios disponibles en el backend."
        actions={
          <Button variant="secondary" onClick={handleRefresh}>
            <RefreshCw />
            Verificar sesión
          </Button>
        }
      />

      <div className="info-box">
        <ShieldCheck />
        <div>
          <strong>El backend solo expone autenticación y perfil</strong>
          <p>
            No existe CRUD de usuarios ni asignación de roles por HTTP. Esta
            página no inventa esas funciones: muestra la sesión real y documenta
            lo que falta.
          </p>
        </div>
      </div>

      <section className="stat-grid">
        <StatCard
          icon={UserCog}
          label="Cuenta en sesión"
          value={fullName(sessionUser)}
          hint={sessionUser?.correo ?? 'Correo no disponible'}
          tone="blue"
        />
        <StatCard
          icon={ShieldCheck}
          label="Rol autenticado"
          value={sessionUser?.rol === 'ADMINISTRADOR' ? 'Administrador' : 'Cliente'}
          hint="Rol emitido por el backend en el JWT"
          tone="green"
        />
        <StatCard
          icon={ListChecks}
          label="Endpoints de usuarios"
          value={ENDPOINTS.length}
          hint="Login, recuperación, perfil y verificaciones de rol"
          tone="violet"
        />
        <StatCard
          icon={XCircle}
          label="Operaciones CRUD"
          value="No disponibles"
          hint="Sin endpoints de listado, alta, edición o baja"
          tone="red"
        />
      </section>

      <section className="dashboard-grid-equal">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Cuenta autenticada</h3>
              <p>Datos de la sesión actual entregados por el login.</p>
            </div>
            <StatusBadge status="ACTIVO" label="Sesión válida" />
          </div>
          <div className="card-body">
            <div className="selected-client" style={{ marginBottom: 16 }}>
              <span className="avatar">{initials(sessionUser)}</span>
              <div className="selected-client-text">
                <strong>{fullName(sessionUser)}</strong>
                <span>{sessionUser?.correo ?? 'Sin correo en la sesión'}</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <span>Nombre completo</span>
                <strong>{fullName(sessionUser)}</strong>
              </div>
              <div className="detail-item">
                <span>Correo</span>
                <strong>{sessionUser?.correo ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Rol</span>
                <strong>{sessionUser?.rol ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>ID de usuario (JWT)</span>
                <strong>{perfil?.sub ?? '—'}</strong>
              </div>
            </div>

            <div className="detail-list" style={{ marginTop: 16 }}>
              <div className="detail-row">
                <span>Token emitido</span>
                <strong>{tokenEmitido ? formatDateTime(tokenEmitido) : '—'}</strong>
              </div>
              <div className="detail-row">
                <span>Token expira</span>
                <strong>{tokenExpira ? formatDateTime(tokenExpira) : '—'}</strong>
              </div>
              <div className="detail-row">
                <span>Respuesta del backend</span>
                <strong>{data?.mensaje ?? 'Acceso autorizado'}</strong>
              </div>
            </div>

            <div className="info-box" style={{ marginTop: 16 }}>
              <Clock />
              <div>
                <strong>Sesión verificada en el servidor</strong>
                <p>
                  Los datos anteriores provienen de <code className="code-inline">
                    GET /usuarios/perfil
                  </code>
                  , que devuelve el contenido del JWT validado.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Funciones no disponibles</h3>
              <p>Requieren endpoints que el backend todavía no expone.</p>
            </div>
            <span className="badge badge-red">Sin soporte</span>
          </div>
          <div className="card-body">
            <div className="report-list">
              {PENDIENTES.map((item) => (
                <div className="report-row" key={item}>
                  <span className="activity-icon red">
                    <ShieldX />
                  </span>
                  <div className="grow">
                    <strong>{item}</strong>
                    <span>No existe una ruta HTTP para esta operación.</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="warning-box" style={{ marginTop: 16 }}>
              <CircleAlert />
              <div>
                <strong>Sin datos ficticios</strong>
                <p>
                  No se muestran usuarios de ejemplo. Cualquier listado de
                  cuentas requeriría un cambio en el backend, que no se realizó
                  en esta fase.
                </p>
              </div>
            </div>

            <div className="row wrap" style={{ marginTop: 16 }}>
              <Link to="/admin/clientes" className="btn btn-soft btn-sm">
                <Users />
                Gestionar clientes
              </Link>
              <Link to="/admin/configuracion" className="btn btn-secondary btn-sm">
                <KeyRound />
                Ver configuración
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3>Endpoints reales de usuarios</h3>
            <p>Rutas expuestas por el controlador de usuarios del backend.</p>
          </div>
          <span className="badge badge-blue">{ENDPOINTS.length} rutas</span>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table className="data-table" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th>Método</th>
                  <th>Ruta</th>
                  <th>Acceso</th>
                  <th>Descripción</th>
                </tr>
              </thead>
              <tbody>
                {ENDPOINTS.map((endpoint) => (
                  <tr key={`${endpoint.metodo}-${endpoint.ruta}`}>
                    <td>
                      <span
                        className={`badge ${
                          endpoint.metodo === 'GET' ? 'badge-blue' : 'badge-green'
                        }`}
                      >
                        {endpoint.metodo}
                      </span>
                    </td>
                    <td>
                      <code className="code-inline">{endpoint.ruta}</code>
                    </td>
                    <td>
                      <span className="badge badge-neutral badge-plain">
                        {endpoint.acceso}
                      </span>
                    </td>
                    <td>{endpoint.descripcion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="row wrap" style={{ marginTop: 16 }}>
            <a
              href="http://localhost:3000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink />
              Abrir Swagger del backend
            </a>
            <span className="text-muted" style={{ fontSize: '0.76rem' }}>
              La documentación requiere que el backend esté en ejecución.
            </span>
          </div>
        </div>
      </section>

      <div className="info-box">
        <UserRound />
        <div>
          <strong>Alcance de esta pantalla</strong>
          <p>
            El menú de Usuarios se conserva porque forma parte del sistema, pero
            su contenido se limita a la sesión real y a la documentación de las
            rutas existentes. No se afirma que existan cuentas adicionales ni se
            muestran datos inventados.
          </p>
        </div>
      </div>
    </div>
  )
}
