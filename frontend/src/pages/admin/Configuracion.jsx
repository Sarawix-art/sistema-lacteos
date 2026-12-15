import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  KeyRound,
  Link2,
  Mail,
  RefreshCw,
  Server,
  Settings,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Button from '../../components/ui/Button'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { API_BASE_URL, getErrorMessage } from '../../services/api'
import { solicitarRecuperacion } from '../../services/authService'
import { verificarSalud } from '../../services/sistemaService'
import { formatDateTime, fullName } from '../../utils/format'

const ENV_KEYS = [
  'DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE',
  'JWT_SECRET',
  'PORT (por defecto 3000)',
  'PASSWORD_RESET_URL, PASSWORD_RESET_TTL_MINUTES',
  'SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM',
]

function decodeToken(token) {
  try {
    const base64 = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

export default function Configuracion() {
  const { usuario, session, token } = useAuth()
  const toast = useToast()

  const { data: health, loading, error, reload } = useApiResource(
    verificarSalud,
    [],
  )

  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    document.title = 'Configuración | Lácteos Plus'
  }, [])

  const payload = token ? decodeToken(token) : null
  const expira = payload?.exp ? new Date(payload.exp * 1000) : null

  const handleCheck = async () => {
    const result = await reload({ silent: true })
    if (result) toast.success('Conexión con el backend verificada')
  }

  const handleSendReset = async () => {
    if (!usuario?.correo) {
      toast.warning('La sesión no tiene un correo asociado.')
      return
    }
    setSending(true)
    try {
      const response = await solicitarRecuperacion(usuario.correo)
      setSent(true)
      toast.success(
        response?.mensaje ??
          'Si el correo está registrado, recibirás un enlace de recuperación.',
      )
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Configuración"
        subtitle="Información real de la conexión, la sesión y las opciones de seguridad disponibles. El backend no expone configuración editable."
        actions={
          <Button variant="secondary" onClick={handleCheck} loading={loading}>
            <RefreshCw />
            Verificar conexión
          </Button>
        }
      />

      <section className="stat-grid">
        <StatCard
          icon={Server}
          label="Estado del backend"
          value={loading ? 'Verificando...' : error ? 'No disponible' : 'Conectado'}
          hint={
            error
              ? 'No se pudo consultar /api/health/db'
              : 'Verificado con /api/health/db'
          }
          tone={error ? 'red' : 'green'}
        />
        <StatCard
          icon={Database}
          label="Base de datos"
          value={health?.database ?? (loading ? '...' : 'Sin datos')}
          hint={health?.message ?? 'PostgreSQL reportado por el backend'}
          tone="blue"
        />
        <StatCard
          icon={Clock}
          label="Hora del servidor"
          value={health?.serverTime ? formatDateTime(health.serverTime) : '—'}
          hint="Current timestamp devuelto por PostgreSQL"
          tone="amber"
        />
        <StatCard
          icon={Link2}
          label="URL base de la API"
          value={API_BASE_URL}
          hint="Configurada con VITE_API_URL o /api por defecto"
          tone="violet"
        />
      </section>

      {error && (
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudo verificar la conexión"
        />
      )}

      {loading && (
        <div className="card card-pad">
          <Loading message="Consultando el estado de la base de datos..." />
        </div>
      )}

      <section className="dashboard-grid-equal">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Conexión con la API</h3>
              <p>Rutas y valores reales usados por el frontend.</p>
            </div>
            <span
              className={`badge ${error ? 'badge-red' : 'badge-green'}`}
            >
              {error ? 'Sin conexión' : 'Disponible'}
            </span>
          </div>
          <div className="card-body">
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>URL base configurada</strong>
                <span>
                  <code className="code-inline">{API_BASE_URL}</code>
                </span>
              </div>
              <span className="badge badge-neutral">VITE_API_URL</span>
            </div>
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>Proxy de desarrollo</strong>
                <span>
                  <code className="code-inline">/api</code> se redirige a{' '}
                  <code className="code-inline">http://localhost:3000</code> y se
                  elimina el prefijo.
                </span>
              </div>
              <span className="badge badge-blue">Vite</span>
            </div>
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>Salud de PostgreSQL</strong>
                <span>
                  {error
                    ? error
                    : health?.message ?? 'Sin respuesta del endpoint de salud.'}
                </span>
              </div>
              <span className={`badge ${error ? 'badge-red' : 'badge-green'}`}>
                {error ? 'Error' : 'OK'}
              </span>
            </div>
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>Documentación interactiva</strong>
                <span>Swagger UI servido por el backend.</span>
              </div>
              <a
                href="http://localhost:3000/api/docs"
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm btn-soft"
              >
                <ExternalLink />
                Abrir Swagger
              </a>
            </div>

            <div className="info-box" style={{ marginTop: 16 }}>
              <Terminal />
              <div>
                <strong>Requisito para ver datos reales</strong>
                <p>
                  El backend debe estar en ejecución con su base de datos
                  PostgreSQL accesible. Si se abre el frontend sin el backend, las
                  pantallas muestran errores de conexión, no datos de ejemplo.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Sesión actual</h3>
              <p>Datos del JWT almacenado en este navegador.</p>
            </div>
            <span className="badge badge-green">Sesión activa</span>
          </div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Usuario</span>
                <strong>{fullName(usuario)}</strong>
              </div>
              <div className="detail-item">
                <span>Correo</span>
                <strong>{usuario?.correo ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Rol</span>
                <strong>{usuario?.rol ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>ID de usuario</span>
                <strong>{payload?.sub ?? usuario?.id_usuario ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Sesión iniciada</span>
                <strong>
                  {session?.iniciadaEn
                    ? formatDateTime(session.iniciadaEn)
                    : '—'}
                </strong>
              </div>
              <div className="detail-item">
                <span>Token expira</span>
                <strong>{expira ? formatDateTime(expira) : '—'}</strong>
              </div>
            </div>

            <div className="warning-box" style={{ marginTop: 16 }}>
              <ShieldCheck />
              <div>
                <strong>El token no se muestra</strong>
                <p>
                  Por seguridad, esta pantalla no imprime el JWT completo. Solo
                  se muestran los campos no sensibles de su contenido.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-grid-equal">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Seguridad y acceso</h3>
              <p>Acciones reales disponibles sobre la cuenta.</p>
            </div>
            <span className="badge badge-blue">Recuperación por correo</span>
          </div>
          <div className="card-body">
            {sent ? (
              <div className="success-box">
                <CheckCircle2 />
                <div>
                  <strong>Solicitud enviada</strong>
                  <p>
                    Si el correo está registrado, recibirás un enlace para
                    restablecer la contraseña. El backend responde siempre de
                    forma genérica para evitar revelar si la cuenta existe.
                  </p>
                </div>
              </div>
            ) : (
              <div className="settings-row">
                <div className="settings-row-text">
                  <strong>Restablecer contraseña por correo</strong>
                  <span>
                    Envía el enlace real de recuperación a{' '}
                    {usuario?.correo ?? 'el correo de la sesión'}.
                  </span>
                </div>
                <Button
                  variant="primary"
                  onClick={handleSendReset}
                  loading={sending}
                  disabled={!usuario?.correo}
                >
                  <Mail />
                  Enviar enlace
                </Button>
              </div>
            )}

            <div className="detail-list" style={{ marginTop: 16 }}>
              <div className="detail-row">
                <span>Cambio de contraseña con sesión activa</span>
                <strong className="text-danger">No disponible</strong>
              </div>
              <div className="detail-row">
                <span>Edición de correo o nombre de usuario</span>
                <strong className="text-danger">No disponible</strong>
              </div>
              <div className="detail-row">
                <span>Configuración de doble factor</span>
                <strong className="text-danger">No disponible</strong>
              </div>
            </div>

            <div className="info-box" style={{ marginTop: 16 }}>
              <KeyRound />
              <div>
                <strong>Único flujo de contraseña soportado</strong>
                <p>
                  El backend implementa recuperación por correo con token de un
                  solo uso y caducidad. No existe un endpoint autenticado de
                  cambio de contraseña.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Configuración del backend</h3>
              <p>Variables de entorno leídas por el servidor.</p>
            </div>
            <span className="badge badge-neutral">Solo lectura</span>
          </div>
          <div className="card-body">
            <div className="report-list">
              {ENV_KEYS.map((key) => (
                <div className="report-row" key={key}>
                  <span className="activity-icon amber">
                    <Settings />
                  </span>
                  <div className="grow">
                    <strong>
                      <code className="code-inline">{key}</code>
                    </strong>
                    <span>Configurada en el archivo .env del backend.</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="warning-box" style={{ marginTop: 16 }}>
              <Server />
              <div>
                <strong>Sin edición desde la interfaz</strong>
                <p>
                  No existe un endpoint de configuración. Los valores no se
                  consultan ni se exponen desde el frontend; solo se documentan
                  los nombres de las variables que el backend lee al iniciar.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="info-box">
        <Database />
        <div>
          <strong>Verificación con datos reales</strong>
          <p>
            El estado de la base de datos se obtiene de{' '}
            <code className="code-inline">GET /api/health/db</code>. La sesión se
            lee del JWT guardado por el login. No se muestran valores simulados
            ni configuraciones inventadas.
          </p>
        </div>
      </div>
    </div>
  )
}
