import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  CircleAlert,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  LogOut,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import FormField from '../../components/ui/FormField'
import PasswordStrength from '../../components/ui/PasswordStrength'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { cambiarPassword } from '../../services/authService'
import {
  actualizarMiPerfil,
  obtenerMiPerfil,
} from '../../services/clientesService'
import { getErrorMessage } from '../../services/api'
import { formatDate, fullName, initials } from '../../utils/format'
import { evaluatePasswordStrength } from '../../utils/passwordStrength'

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/
const CI = /^[A-Za-z0-9-]{5,20}$/
const TELEFONO = /^[0-9+\-\s()]{7,20}$/

export default function MiPerfil() {
  const { usuario, logout, updateUsuario } = useAuth()
  const navigate = useNavigate()

  const { data, loading, error, reload } = useApiResource(
    obtenerMiPerfil,
    [],
  )

  useEffect(() => {
    document.title = 'Mi perfil | Lácteos Plus'
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader
          title="Mi perfil"
          subtitle="Cargando los datos de tu cuenta..."
        />
        <div className="card card-pad">
          <Loading message="Consultando tu perfil en el backend..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Mi perfil"
          subtitle="Información de tu cuenta en Lácteos Plus."
          actions={
            <Button variant="secondary" onClick={handleLogout}>
              <LogOut />
              Cerrar sesión
            </Button>
          }
        />
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudo cargar tu perfil"
        />
        <div className="info-box">
          <CircleAlert />
          <div>
            <strong>No se muestran datos parciales</strong>
            <p>
              El perfil debe confirmarse con el backend antes de permitir
              cambios. Verifica tu sesión e inténtalo nuevamente.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const perfil = data
  const cliente = perfil?.cliente ?? null
  const cuenta = perfil?.usuario ?? null
  const nombreCompleto = `${cliente?.nombre ?? ''} ${cliente?.apellido ?? ''}`.trim()

  return (
    <div className="page">
      <PageHeader
        title="Mi perfil"
        subtitle="Consulta y actualiza los datos de tu cuenta de cliente."
        actions={
          <Button variant="secondary" onClick={handleLogout}>
            <LogOut />
            Cerrar sesión
          </Button>
        }
      />

      <section className="card">
        <div className="card-body">
          <div className="selected-client">
            <span className="avatar">{initials(usuario)}</span>
            <div className="selected-client-text">
              <strong>{nombreCompleto || fullName(usuario)}</strong>
              <span>
                {cuenta?.correo ?? usuario?.correo ?? 'Sin correo'} ·{' '}
                {perfil?.rol ?? 'CLIENTE'}
              </span>
            </div>
          </div>

          <div className="detail-grid" style={{ marginTop: 18 }}>
            <div className="detail-item">
              <span>Cliente</span>
              <strong>#{cliente?.id_cliente ?? '—'}</strong>
            </div>
            <div className="detail-item">
              <span>CI</span>
              <strong>{cliente?.ci ?? 'Sin CI registrado'}</strong>
            </div>
            <div className="detail-item">
              <span>Teléfono</span>
              <strong>{cliente?.telefono ?? 'Sin teléfono'}</strong>
            </div>
            <div className="detail-item">
              <span>Cuenta activa</span>
              <strong>
                {cuenta?.activo === false ? 'Desactivada' : 'Activa'}
              </strong>
            </div>
            <div className="detail-item">
              <span>Cuenta creada</span>
              <strong>
                {cuenta?.fecha_registro
                  ? formatDate(cuenta.fecha_registro)
                  : '—'}
              </strong>
            </div>
            <div className="detail-item">
              <span>Dirección</span>
              <strong>{cliente?.direccion ?? 'Sin dirección'}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-grid-equal">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Datos personales</h3>
              <p>
                Nombre, apellido, CI, teléfono y dirección. El correo y el rol
                no se modifican desde aquí.
              </p>
            </div>
            <span className="badge badge-blue">Editable</span>
          </div>
          <div className="card-body">
            {cliente && (
              <PerfilForm
                key={`${cliente.id_cliente}-${cliente.nombre}-${cliente.apellido}-${cliente.ci}-${cliente.telefono}-${cliente.direccion}`}
                cliente={cliente}
                onSaved={(respuesta) => {
                  updateUsuario({
                    nombre: respuesta.cliente.nombre,
                    apellido: respuesta.cliente.apellido,
                  })
                  reload({ silent: true })
                }}
              />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Seguridad de la cuenta</h3>
              <p>Cambia tu contraseña con la sesión activa.</p>
            </div>
            <span className="badge badge-green">Protegido</span>
          </div>
          <div className="card-body">
            <CambiarPasswordForm correo={cuenta?.correo ?? ''} />

            <div className="detail-list" style={{ marginTop: 18 }}>
              <div className="detail-row">
                <span>¿Olvidaste tu contraseña?</span>
                <Link to="/recuperar-password" className="btn-link">
                  Recuperar por correo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="info-box">
        <ShieldCheck />
        <div>
          <strong>Datos verificados con el servidor</strong>
          <p>
            El perfil se obtiene con{' '}
            <code className="code-inline">GET /clientes/mi-perfil</code> a partir
            del token JWT. Los cambios se guardan con{' '}
            <code className="code-inline">PATCH /clientes/mi-perfil</code> y la
            contraseña se actualiza con{' '}
            <code className="code-inline">PATCH /usuarios/cambiar-password</code>
            , validando la contraseña actual y la fortaleza de la nueva.
          </p>
        </div>
      </div>
    </div>
  )
}

function PerfilForm({ cliente, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(() => ({
    nombre: cliente.nombre ?? '',
    apellido: cliente.apellido ?? '',
    ci: cliente.ci ?? '',
    telefono: cliente.telefono ?? '',
    direccion: cliente.direccion ?? '',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const update = (campo, valor) => {
    setForm((current) => ({ ...current, [campo]: valor }))
    setErrors((current) => ({ ...current, [campo]: '' }))
    setSaved(false)
  }

  const validate = () => {
    const next = {}
    const nombre = form.nombre.trim()
    const apellido = form.apellido.trim()
    const ci = form.ci.trim()
    const telefono = form.telefono.trim()
    const direccion = form.direccion.trim()

    if (!nombre) next.nombre = 'El nombre es obligatorio'
    else if (nombre.length < 2 || nombre.length > 100) {
      next.nombre = 'El nombre debe tener entre 2 y 100 caracteres'
    } else if (!SOLO_LETRAS.test(nombre)) {
      next.nombre = 'El nombre solo puede contener letras y espacios'
    }

    if (!apellido) next.apellido = 'El apellido es obligatorio'
    else if (apellido.length < 2 || apellido.length > 100) {
      next.apellido = 'El apellido debe tener entre 2 y 100 caracteres'
    } else if (!SOLO_LETRAS.test(apellido)) {
      next.apellido = 'El apellido solo puede contener letras y espacios'
    }

    if (ci && !CI.test(ci)) {
      next.ci = 'El CI debe tener entre 5 y 20 caracteres alfanuméricos'
    }

    if (telefono && !TELEFONO.test(telefono)) {
      next.telefono = 'Ingresa un teléfono válido de 7 a 20 caracteres'
    }

    if (direccion.length > 200) {
      next.direccion = 'La dirección no puede superar los 200 caracteres'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaved(false)
    if (!validate()) return

    setSaving(true)
    try {
      const respuesta = await actualizarMiPerfil({
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        ci: form.ci.trim() || null,
        telefono: form.telefono.trim() || null,
        direccion: form.direccion.trim() || null,
      })
      setSaved(true)
      toast.success(
        respuesta?.mensaje ?? 'Perfil actualizado correctamente',
      )
      onSaved?.(respuesta)
    } catch (requestError) {
      toast.error(
        getErrorMessage(requestError, 'No se pudo actualizar el perfil'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="stack">
      <div className="form-grid">
        <FormField
          label="Nombre"
          htmlFor="perfilNombre"
          error={errors.nombre}
          required
        >
          <div className="input-group">
            <UserRound />
            <input
              id="perfilNombre"
              className={`input ${errors.nombre ? 'is-invalid' : ''}`.trim()}
              type="text"
              autoComplete="given-name"
              value={form.nombre}
              onChange={(event) => update('nombre', event.target.value)}
            />
          </div>
        </FormField>

        <FormField
          label="Apellido"
          htmlFor="perfilApellido"
          error={errors.apellido}
          required
        >
          <div className="input-group">
            <UserRound />
            <input
              id="perfilApellido"
              className={`input ${errors.apellido ? 'is-invalid' : ''}`.trim()}
              type="text"
              autoComplete="family-name"
              value={form.apellido}
              onChange={(event) => update('apellido', event.target.value)}
            />
          </div>
        </FormField>

        <FormField label="CI" htmlFor="perfilCi" error={errors.ci}>
          <div className="input-group">
            <CreditCard />
            <input
              id="perfilCi"
              className={`input ${errors.ci ? 'is-invalid' : ''}`.trim()}
              type="text"
              value={form.ci}
              onChange={(event) => update('ci', event.target.value)}
            />
          </div>
        </FormField>

        <FormField
          label="Teléfono"
          htmlFor="perfilTelefono"
          error={errors.telefono}
        >
          <div className="input-group">
            <Phone />
            <input
              id="perfilTelefono"
              className={`input ${errors.telefono ? 'is-invalid' : ''}`.trim()}
              type="tel"
              autoComplete="tel"
              value={form.telefono}
              onChange={(event) => update('telefono', event.target.value)}
            />
          </div>
        </FormField>

        <FormField
          label="Dirección"
          htmlFor="perfilDireccion"
          error={errors.direccion}
          className="field-full"
          hint="Opcional, máximo 200 caracteres."
        >
          <div className="input-group">
            <MapPin />
            <input
              id="perfilDireccion"
              className={`input ${errors.direccion ? 'is-invalid' : ''}`.trim()}
              type="text"
              autoComplete="street-address"
              value={form.direccion}
              onChange={(event) => update('direccion', event.target.value)}
            />
          </div>
        </FormField>
      </div>

      {saved && (
        <div className="success-box">
          <CheckCircle2 />
          <div>
            <strong>Perfil actualizado</strong>
            <p>Tus datos se guardaron correctamente en el servidor.</p>
          </div>
        </div>
      )}

      <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
        <Button type="submit" variant="primary" loading={saving}>
          <Save />
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  )
}

function CambiarPasswordForm({ correo }) {
  const toast = useToast()
  const [form, setForm] = useState({
    actual: '',
    nueva: '',
    confirmar: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const fuerza = evaluatePasswordStrength(form.nueva, correo)

  const update = (campo, valor) => {
    setForm((current) => ({ ...current, [campo]: valor }))
    setErrors((current) => ({ ...current, [campo]: '' }))
  }

  const validate = () => {
    const next = {}

    if (!form.actual) {
      next.actual = 'Ingresa tu contraseña actual'
    }

    if (!form.nueva) {
      next.nueva = 'Ingresa la nueva contraseña'
    } else if (!fuerza.valida) {
      next.nueva =
        'La contraseña debe alcanzar al menos el nivel Intermedia (8 caracteres, mayúscula, minúscula, número y símbolo)'
    } else if (!fuerza.requisitos.maximo) {
      next.nueva = 'La contraseña no puede superar los 72 bytes'
    } else if (form.nueva === form.actual) {
      next.nueva = 'La nueva contraseña debe ser distinta de la actual'
    }

    if (!form.confirmar) {
      next.confirmar = 'Confirma la nueva contraseña'
    } else if (form.confirmar !== form.nueva) {
      next.confirmar = 'Las contraseñas no coinciden'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    setSaving(true)
    try {
      const respuesta = await cambiarPassword({
        password_actual: form.actual,
        password_nueva: form.nueva,
      })
      toast.success(
        respuesta?.mensaje ?? 'Contraseña actualizada correctamente',
      )
      setForm({ actual: '', nueva: '', confirmar: '' })
      setErrors({})
    } catch (requestError) {
      toast.error(
        getErrorMessage(
          requestError,
          'No se pudo cambiar la contraseña',
        ),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="stack">
      <FormField
        label="Contraseña actual"
        htmlFor="passwordActual"
        error={errors.actual}
        required
      >
        <div className="input-group input-group-right">
          <LockKeyhole style={{ left: 12 }} />
          <input
            id="passwordActual"
            className={`input ${errors.actual ? 'is-invalid' : ''}`.trim()}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={form.actual}
            onChange={(event) => update('actual', event.target.value)}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={
              showPassword ? 'Ocultar contraseñas' : 'Mostrar contraseñas'
            }
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </FormField>

      <FormField
        label="Nueva contraseña"
        htmlFor="passwordNueva"
        error={errors.nueva}
        hint="Mínimo 8 caracteres, mayúscula, minúscula, número y símbolo."
        required
      >
        <div className="input-group">
          <KeyRound />
          <input
            id="passwordNueva"
            className={`input ${errors.nueva ? 'is-invalid' : ''}`.trim()}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.nueva}
            onChange={(event) => update('nueva', event.target.value)}
          />
        </div>
      </FormField>

      <PasswordStrength password={form.nueva} correo={correo} />

      <FormField
        label="Confirmar nueva contraseña"
        htmlFor="passwordConfirmar"
        error={errors.confirmar}
        required
      >
        <div className="input-group">
          <LockKeyhole />
          <input
            id="passwordConfirmar"
            className={`input ${errors.confirmar ? 'is-invalid' : ''}`.trim()}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.confirmar}
            onChange={(event) => update('confirmar', event.target.value)}
          />
        </div>
      </FormField>

      <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
        <Button type="submit" variant="primary" loading={saving}>
          <KeyRound />
          {saving ? 'Actualizando...' : 'Cambiar contraseña'}
        </Button>
      </div>

      <div className="detail-list">
        <div className="detail-row">
          <span>Correo de la cuenta</span>
          <strong>{correo || '—'}</strong>
        </div>
      </div>
    </form>
  )
}
