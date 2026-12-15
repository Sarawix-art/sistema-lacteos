import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { obtenerCaptcha } from '../../services/authService'
import { getErrorMessage } from '../../services/api'

export default function CaptchaField({
  onChange,
  refreshTrigger = 0,
  error = '',
  label = 'CAPTCHA de seguridad',
}) {
  const [captcha, setCaptcha] = useState(null)
  const [respuesta, setRespuesta] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const cargar = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    setRespuesta('')
    try {
      const data = await obtenerCaptcha()
      setCaptcha(data)
      onChangeRef.current?.({
        captcha_id: data?.captcha_id ?? '',
        captcha_respuesta: '',
      })
    } catch (requestError) {
      setCaptcha(null)
      setLoadError(
        getErrorMessage(requestError, 'No se pudo cargar el CAPTCHA'),
      )
      onChangeRef.current?.({ captcha_id: '', captcha_respuesta: '' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar, refreshTrigger])

  const handleRespuesta = (valor) => {
    setRespuesta(valor)
    onChangeRef.current?.({
      captcha_id: captcha?.captcha_id ?? '',
      captcha_respuesta: valor,
    })
  }

  return (
    <div className="field captcha-field">
      <label htmlFor="captcha_respuesta">
        {label}
        <span className="required">*</span>
      </label>

      <div className="captcha-box">
        <div className="captcha-image">
          {loading ? (
            <span className="captcha-placeholder">Generando...</span>
          ) : captcha ? (
            <img
              src={captcha.imagen}
              alt="CAPTCHA aritmético de seguridad"
              width="230"
              height="66"
            />
          ) : (
            <span className="captcha-placeholder">Sin CAPTCHA</span>
          )}
          <button
            type="button"
            className="captcha-refresh"
            onClick={cargar}
            disabled={loading}
            aria-label="Generar un CAPTCHA nuevo"
            title="Generar un CAPTCHA nuevo"
          >
            <RefreshCw />
          </button>
        </div>

        <div className="input-group">
          <ShieldCheck />
          <input
            id="captcha_respuesta"
            name="captcha_respuesta"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className={`input ${error ? 'is-invalid' : ''}`.trim()}
            placeholder="Resultado"
            value={respuesta}
            onChange={(event) => handleRespuesta(event.target.value)}
            aria-invalid={Boolean(error)}
          />
        </div>
      </div>

      <span className="field-hint">
        Resuelve la operación de la imagen. El servidor verifica la respuesta.
      </span>
      {loadError && <span className="field-error">{loadError}</span>}
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}
