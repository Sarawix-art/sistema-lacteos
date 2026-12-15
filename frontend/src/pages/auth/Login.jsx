import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Info, LockKeyhole, Mail } from 'lucide-react'
import AuthLayout from '../../layouts/AuthLayout'
import Button from '../../components/ui/Button'
import CaptchaField from '../../components/ui/CaptchaField'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../services/api'
import { homeForRole } from '../../routes/ProtectedRoute'

export default function Login() {
  const { login, isAuthenticated, usuario, expired } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ correo: '', password: '' })
  const [captcha, setCaptcha] = useState({
    captcha_id: '',
    captcha_respuesta: '',
  })
  const [captchaError, setCaptchaError] = useState('')
  const [captchaRefresh, setCaptchaRefresh] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    document.title = 'Iniciar sesión | Lácteos Plus'
  }, [])

  if (isAuthenticated) {
    return <Navigate to={homeForRole(usuario?.rol)} replace />
  }

  const validate = () => {
    const next = {}
    if (!form.correo.trim()) {
      next.correo = 'El correo electrónico es obligatorio'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) {
      next.correo = 'Ingresa un correo electrónico válido'
    }
    if (!form.password) {
      next.password = 'La contraseña es obligatoria'
    }
    if (!captcha.captcha_id || !captcha.captcha_respuesta.trim()) {
      setCaptchaError('Resuelve el CAPTCHA para continuar')
    } else {
      setCaptchaError('')
    }
    setErrors(next)
    return (
      Object.keys(next).length === 0 &&
      Boolean(captcha.captcha_id && captcha.captcha_respuesta.trim())
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')
    if (!validate()) return
    setLoading(true)
    try {
      const loggedUser = await login(
        form.correo.trim(),
        form.password,
        captcha,
      )
      navigate(homeForRole(loggedUser.rol), { replace: true })
    } catch (error) {
      setServerError(getErrorMessage(error, 'No se pudo iniciar sesión'))
      setCaptcha({ captcha_id: '', captcha_respuesta: '' })
      setCaptchaRefresh((current) => current + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      heading="Iniciar sesión"
      description="Accede con las credenciales registradas en el sistema."
    >
      {expired && (
        <div className="info-box" style={{ marginBottom: 18 }}>
          <Info />
          <div>
            <strong>Tu sesión expiró</strong>
            <p>Por seguridad, vuelve a iniciar sesión para continuar.</p>
          </div>
        </div>
      )}

      {serverError && (
        <div className="error-box" style={{ marginBottom: 18 }} role="alert">
          <AlertCircle />
          <div>
            <strong>No se pudo iniciar sesión</strong>
            <p>{serverError}</p>
          </div>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="correo">Correo electrónico</label>
          <div className="input-group">
            <Mail />
            <input
              id="correo"
              name="correo"
              type="email"
              autoComplete="email"
              className={`input ${errors.correo ? 'is-invalid' : ''}`}
              placeholder="usuario@correo.com"
              value={form.correo}
              onChange={(event) => {
                setForm((current) => ({ ...current, correo: event.target.value }))
                setErrors((current) => ({ ...current, correo: '' }))
                setServerError('')
              }}
              aria-invalid={Boolean(errors.correo)}
            />
          </div>
          {errors.correo && <span className="field-error">{errors.correo}</span>}
        </div>

        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <div className="input-group input-group-right">
            <LockKeyhole style={{ left: 12 }} />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`input ${errors.password ? 'is-invalid' : ''}`}
              placeholder="Tu contraseña"
              value={form.password}
              onChange={(event) => {
                setForm((current) => ({ ...current, password: event.target.value }))
                setErrors((current) => ({ ...current, password: '' }))
                setServerError('')
              }}
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>

        <CaptchaField
          onChange={setCaptcha}
          refreshTrigger={captchaRefresh}
          error={captchaError}
        />

        <div className="auth-links">
          <Link to="/recuperar-password" className="btn-link">
            ¿Olvidaste tu contraseña?
          </Link>
          <Link to="/registro" className="btn-link">
            Crear cuenta de cliente
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" block loading={loading}>
          {loading ? 'Verificando...' : 'Entrar al sistema'}
        </Button>
      </form>

      <div className="auth-footer" style={{ textAlign: 'left', marginTop: 22 }}>
        El acceso está disponible solo para cuentas activas con rol asignado.
      </div>
    </AuthLayout>
  )
}
