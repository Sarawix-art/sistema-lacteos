import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
} from 'lucide-react'
import AuthLayout from '../../layouts/AuthLayout'
import Button from '../../components/ui/Button'
import FormField from '../../components/ui/FormField'
import PasswordStrength from '../../components/ui/PasswordStrength'
import { restablecerPassword } from '../../services/authService'
import { getErrorMessage } from '../../services/api'
import { evaluatePasswordStrength } from '../../utils/passwordStrength'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    document.title = 'Restablecer contraseña | Lácteos Plus'
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')
    const next = {}
    const strength = evaluatePasswordStrength(form.password)
    if (!form.password) {
      next.password = 'La nueva contraseña es obligatoria'
    } else if (!strength.valida) {
      next.password =
        'La contraseña debe alcanzar al menos el nivel Intermedia (8 caracteres, mayúscula, minúscula, número y símbolo)'
    } else if (!strength.requisitos.maximo) {
      next.password = 'No puede superar los 72 bytes'
    }
    if (!form.confirm) {
      next.confirm = 'Confirma la nueva contraseña'
    } else if (form.confirm !== form.password) {
      next.confirm = 'Las contraseñas no coinciden'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    try {
      await restablecerPassword(token, form.password)
      setSuccess(true)
    } catch (error) {
      setServerError(getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout
        heading="Enlace no válido"
        description="El enlace de recuperación está incompleto o ya no es válido."
      >
        <div className="error-box">
          <AlertCircle />
          <div>
            <strong>Falta el token de recuperación</strong>
            <p>
              Abre el enlace exactamente como llegó a tu correo o solicita uno
              nuevo.
            </p>
          </div>
        </div>
        <div className="stack" style={{ marginTop: 18 }}>
          <Link to="/recuperar-password" className="btn btn-primary btn-block">
            Solicitar un enlace nuevo
          </Link>
          <Link to="/login" className="btn btn-secondary btn-block">
            Volver al inicio de sesión
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      heading="Nueva contraseña"
      description="Define una contraseña segura para tu cuenta."
    >
      {success ? (
        <div className="stack">
          <div className="success-box">
            <CheckCircle2 />
            <div>
              <strong>Contraseña restablecida</strong>
              <p>Ya puedes iniciar sesión con tu nueva contraseña.</p>
            </div>
          </div>
          <Link to="/login" className="btn btn-primary btn-lg btn-block">
            Ir al inicio de sesión
          </Link>
        </div>
      ) : (
        <>
          {serverError && (
            <div className="error-box" style={{ marginBottom: 18 }} role="alert">
              <AlertCircle />
              <div>
                <strong>No se pudo restablecer la contraseña</strong>
                <p>{serverError}</p>
              </div>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <FormField
              label="Nueva contraseña"
              htmlFor="password"
              error={errors.password}
              hint="Mínimo 8 caracteres, mayúscula, minúscula, número y símbolo."
              required
            >
              <div className="input-group input-group-right">
                <LockKeyhole style={{ left: 12 }} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input ${errors.password ? 'is-invalid' : ''}`}
                  value={form.password}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, password: event.target.value }))
                    setErrors((current) => ({ ...current, password: '' }))
                  }}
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
            </FormField>

            <PasswordStrength password={form.password} />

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
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input ${errors.confirm ? 'is-invalid' : ''}`}
                  value={form.confirm}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, confirm: event.target.value }))
                    setErrors((current) => ({ ...current, confirm: '' }))
                  }}
                />
              </div>
            </FormField>

            <Button type="submit" variant="primary" size="lg" block loading={loading}>
              {loading ? 'Guardando...' : 'Restablecer contraseña'}
            </Button>
          </form>

          <div className="auth-links" style={{ marginTop: 20 }}>
            <Link to="/login" className="btn-link">
              Volver al inicio de sesión
            </Link>
          </div>
        </>
      )}
    </AuthLayout>
  )
}
