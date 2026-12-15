import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  UserPlus,
  UserRound,
} from 'lucide-react'
import AuthLayout from '../../layouts/AuthLayout'
import Button from '../../components/ui/Button'
import CaptchaField from '../../components/ui/CaptchaField'
import FormField from '../../components/ui/FormField'
import PasswordStrength from '../../components/ui/PasswordStrength'
import { useAuth } from '../../context/AuthContext'
import { registrarCliente } from '../../services/authService'
import { getErrorMessage } from '../../services/api'
import { homeForRole } from '../../routes/ProtectedRoute'
import { evaluatePasswordStrength } from '../../utils/passwordStrength'

const FORM_INICIAL = {
  nombre: '',
  apellido: '',
  correo: '',
  ci: '',
  telefono: '',
  direccion: '',
  password: '',
  confirm: '',
}

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CI = /^[A-Za-z0-9-]{5,20}$/
const TELEFONO = /^[0-9+\-\s()]{7,20}$/

export default function Registro() {
  const { isAuthenticated, usuario } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(FORM_INICIAL)
  const [captcha, setCaptcha] = useState({
    captcha_id: '',
    captcha_respuesta: '',
  })
  const [captchaError, setCaptchaError] = useState('')
  const [captchaRefresh, setCaptchaRefresh] = useState(0)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [created, setCreated] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    document.title = 'Crear cuenta | Lácteos Plus'
  }, [])

  if (isAuthenticated) {
    return <Navigate to={homeForRole(usuario?.rol)} replace />
  }

  const update = (campo, valor) => {
    setForm((current) => ({ ...current, [campo]: valor }))
    setErrors((current) => ({ ...current, [campo]: '' }))
    setServerError('')
  }

  const validate = () => {
    const next = {}
    const nombre = form.nombre.trim()
    const apellido = form.apellido.trim()
    const correo = form.correo.trim()
    const ci = form.ci.trim()
    const telefono = form.telefono.trim()
    const direccion = form.direccion.trim()
    const strength = evaluatePasswordStrength(form.password, correo)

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

    if (!correo) next.correo = 'El correo electrónico es obligatorio'
    else if (!CORREO.test(correo)) {
      next.correo = 'Ingresa un correo electrónico válido'
    } else if (correo.length > 150) {
      next.correo = 'El correo no puede superar los 150 caracteres'
    }

    if (!ci) next.ci = 'El CI es obligatorio'
    else if (!CI.test(ci)) {
      next.ci = 'El CI debe tener entre 5 y 20 caracteres alfanuméricos'
    }

    if (!telefono) next.telefono = 'El teléfono es obligatorio'
    else if (!TELEFONO.test(telefono)) {
      next.telefono = 'Ingresa un teléfono válido de 7 a 20 caracteres'
    }

    if (direccion.length > 200) {
      next.direccion = 'La dirección no puede superar los 200 caracteres'
    }

    if (!form.password) {
      next.password = 'La contraseña es obligatoria'
    } else if (!strength.valida) {
      next.password =
        'La contraseña debe alcanzar al menos el nivel Intermedia (8 caracteres, mayúscula, minúscula, número y símbolo)'
    } else if (strength.requisitos.maximo === false) {
      next.password = 'La contraseña no puede superar los 72 bytes'
    }

    if (!form.confirm) {
      next.confirm = 'Confirma tu contraseña'
    } else if (form.confirm !== form.password) {
      next.confirm = 'Las contraseñas no coinciden'
    }

    const captchaOk = Boolean(
      captcha.captcha_id && captcha.captcha_respuesta.trim(),
    )
    setCaptchaError(
      captchaOk ? '' : 'Resuelve el CAPTCHA de seguridad para continuar',
    )

    setErrors(next)
    return Object.keys(next).length === 0 && captchaOk
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')
    if (!validate()) return

    setLoading(true)
    try {
      const respuesta = await registrarCliente({
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        correo: form.correo.trim(),
        password: form.password,
        ci: form.ci.trim(),
        telefono: form.telefono.trim(),
        direccion: form.direccion.trim() || undefined,
        captcha_id: captcha.captcha_id,
        captcha_respuesta: captcha.captcha_respuesta,
      })
      setCreated(respuesta)
    } catch (error) {
      setServerError(
        getErrorMessage(error, 'No se pudo crear la cuenta de cliente'),
      )
      setCaptcha({ captcha_id: '', captcha_respuesta: '' })
      setCaptchaRefresh((current) => current + 1)
    } finally {
      setLoading(false)
    }
  }

  if (created) {
    return (
      <AuthLayout
        heading="Cuenta creada"
        description="Tu cuenta de cliente quedó registrada correctamente."
      >
        <div className="stack">
          <div className="success-box">
            <CheckCircle2 />
            <div>
              <strong>{created.mensaje}</strong>
              <p>
                Correo: {created.usuario?.correo}. Ya puedes iniciar sesión con
                tu contraseña y el CAPTCHA de seguridad.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            block
            onClick={() => navigate('/login', { replace: true })}
          >
            Ir al inicio de sesión
          </Button>

          <Link to="/" className="btn btn-secondary btn-block">
            Volver al inicio
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      heading="Crear cuenta"
      description="Regístrate como cliente para consultar el catálogo y tu historial."
    >
      {serverError && (
        <div className="error-box" style={{ marginBottom: 18 }} role="alert">
          <AlertCircle />
          <div>
            <strong>No se pudo crear la cuenta</strong>
            <p>{serverError}</p>
          </div>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form-row">
          <FormField
            label="Nombre"
            htmlFor="nombre"
            error={errors.nombre}
            required
          >
            <div className="input-group">
              <UserRound />
              <input
                id="nombre"
                name="nombre"
                type="text"
                autoComplete="given-name"
                className={`input ${errors.nombre ? 'is-invalid' : ''}`.trim()}
                placeholder="María"
                value={form.nombre}
                onChange={(event) => update('nombre', event.target.value)}
              />
            </div>
          </FormField>

          <FormField
            label="Apellido"
            htmlFor="apellido"
            error={errors.apellido}
            required
          >
            <div className="input-group">
              <UserRound />
              <input
                id="apellido"
                name="apellido"
                type="text"
                autoComplete="family-name"
                className={`input ${errors.apellido ? 'is-invalid' : ''}`.trim()}
                placeholder="Quispe"
                value={form.apellido}
                onChange={(event) => update('apellido', event.target.value)}
              />
            </div>
          </FormField>
        </div>

        <FormField
          label="Correo electrónico"
          htmlFor="correo"
          error={errors.correo}
          required
        >
          <div className="input-group">
            <Mail />
            <input
              id="correo"
              name="correo"
              type="email"
              autoComplete="email"
              className={`input ${errors.correo ? 'is-invalid' : ''}`.trim()}
              placeholder="maria.quispe@correo.com"
              value={form.correo}
              onChange={(event) => update('correo', event.target.value)}
            />
          </div>
        </FormField>

        <div className="auth-form-row">
          <FormField label="CI" htmlFor="ci" error={errors.ci} required>
            <div className="input-group">
              <CreditCard />
              <input
                id="ci"
                name="ci"
                type="text"
                className={`input ${errors.ci ? 'is-invalid' : ''}`.trim()}
                placeholder="9876543"
                value={form.ci}
                onChange={(event) => update('ci', event.target.value)}
              />
            </div>
          </FormField>

          <FormField
            label="Teléfono"
            htmlFor="telefono"
            error={errors.telefono}
            required
          >
            <div className="input-group">
              <Phone />
              <input
                id="telefono"
                name="telefono"
                type="tel"
                autoComplete="tel"
                className={`input ${errors.telefono ? 'is-invalid' : ''}`.trim()}
                placeholder="71234567"
                value={form.telefono}
                onChange={(event) => update('telefono', event.target.value)}
              />
            </div>
          </FormField>
        </div>

        <FormField
          label="Dirección"
          htmlFor="direccion"
          error={errors.direccion}
          hint="Opcional, máximo 200 caracteres."
        >
          <div className="input-group">
            <MapPin />
            <input
              id="direccion"
              name="direccion"
              type="text"
              autoComplete="street-address"
              className={`input ${errors.direccion ? 'is-invalid' : ''}`.trim()}
              placeholder="Av. América #123, Cochabamba"
              value={form.direccion}
              onChange={(event) => update('direccion', event.target.value)}
            />
          </div>
        </FormField>

        <FormField
          label="Contraseña"
          htmlFor="password"
          error={errors.password}
          hint="Mínimo 8 caracteres, mayúscula, minúscula, número y símbolo."
          required
        >
          <div className="input-group input-group-right">
            <LockKeyhole style={{ left: 12 }} />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`input ${errors.password ? 'is-invalid' : ''}`.trim()}
              placeholder="Crea una contraseña segura"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={
                showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </FormField>

        <PasswordStrength password={form.password} correo={form.correo} />

        <FormField
          label="Confirmar contraseña"
          htmlFor="confirm"
          error={errors.confirm}
          required
        >
          <div className="input-group">
            <LockKeyhole />
            <input
              id="confirm"
              name="confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`input ${errors.confirm ? 'is-invalid' : ''}`.trim()}
              placeholder="Repite la contraseña"
              value={form.confirm}
              onChange={(event) => update('confirm', event.target.value)}
            />
          </div>
        </FormField>

        <CaptchaField
          onChange={setCaptcha}
          refreshTrigger={captchaRefresh}
          error={captchaError}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={loading}
        >
          <UserPlus />
          {loading ? 'Registrando...' : 'Crear cuenta de cliente'}
        </Button>
      </form>

      <div className="auth-links" style={{ marginTop: 20 }}>
        <span className="auth-muted">¿Ya tienes una cuenta?</span>
        <Link to="/login" className="btn-link">
          Iniciar sesión
        </Link>
      </div>
    </AuthLayout>
  )
}
