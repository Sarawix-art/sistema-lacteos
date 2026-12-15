import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import AuthLayout from '../../layouts/AuthLayout'
import Button from '../../components/ui/Button'
import { solicitarRecuperacion } from '../../services/authService'
import { getErrorMessage } from '../../services/api'

export default function ForgotPassword() {
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState('')
  const [serverError, setServerError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    document.title = 'Recuperar contraseña | Lácteos Plus'
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')
    if (!correo.trim()) {
      setError('El correo electrónico es obligatorio')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setError('Ingresa un correo electrónico válido')
      return
    }
    setError('')
    setLoading(true)
    try {
      await solicitarRecuperacion(correo.trim())
      setSent(true)
    } catch (requestError) {
      setServerError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      heading="Recuperar contraseña"
      description="Te enviaremos un enlace seguro para restablecer el acceso."
    >
      {sent ? (
        <div className="stack">
          <div className="success-box">
            <CheckCircle2 />
            <div>
              <strong>Revisa tu correo</strong>
              <p>
                Si el correo está registrado, recibirás un enlace de recuperación
                en los próximos minutos. El enlace expira según la configuración
                del sistema.
              </p>
            </div>
          </div>
          <Link to="/login" className="btn btn-primary btn-lg btn-block">
            <ArrowLeft />
            Volver al inicio de sesión
          </Link>
        </div>
      ) : (
        <>
          {serverError && (
            <div className="error-box" style={{ marginBottom: 18 }} role="alert">
              <AlertCircle />
              <div>
                <strong>No se pudo enviar la solicitud</strong>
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
                  type="email"
                  autoComplete="email"
                  className={`input ${error ? 'is-invalid' : ''}`}
                  placeholder="usuario@correo.com"
                  value={correo}
                  onChange={(event) => {
                    setCorreo(event.target.value)
                    setError('')
                    setServerError('')
                  }}
                  aria-invalid={Boolean(error)}
                />
              </div>
              {error && <span className="field-error">{error}</span>}
            </div>

            <Button type="submit" variant="primary" size="lg" block loading={loading}>
              {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
            </Button>
          </form>

          <div className="auth-links" style={{ marginTop: 20 }}>
            <Link to="/login" className="btn-link">
              <ArrowLeft size={14} style={{ display: 'inline', marginRight: 5 }} />
              Volver al inicio de sesión
            </Link>
          </div>
        </>
      )}
    </AuthLayout>
  )
}
