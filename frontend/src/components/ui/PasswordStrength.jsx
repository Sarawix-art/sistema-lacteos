import { Check, X } from 'lucide-react'
import {
  PASSWORD_REQUIREMENTS,
  evaluatePasswordStrength,
} from '../../utils/passwordStrength'

export default function PasswordStrength({ password = '', correo = '' }) {
  const resultado = evaluatePasswordStrength(password, correo)
  const visible = password.length > 0
  const nivel = resultado.nivel.toLowerCase()
  const barrasLlenas = !visible
    ? 0
    : resultado.nivel === 'FUERTE'
      ? 3
      : resultado.nivel === 'INTERMEDIA'
        ? 2
        : 1

  return (
    <div
      className={`password-strength ${visible ? 'is-visible' : ''}`.trim()}
      aria-live="polite"
    >
      <div className="password-strength-head">
        <span>Fortaleza de la contraseña</span>
        {visible && (
          <strong className={`password-strength-label is-${nivel}`}>
            {resultado.etiqueta}
          </strong>
        )}
      </div>

      <div className="password-strength-bars" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className={`password-strength-bar ${
              index < barrasLlenas ? `is-${nivel}` : ''
            }`.trim()}
          />
        ))}
      </div>

      <ul className="password-strength-checklist">
        {PASSWORD_REQUIREMENTS.map((requisito) => {
          const cumple = resultado.requisitos[requisito.key]
          return (
            <li key={requisito.key} className={cumple ? 'is-ok' : ''}>
              {cumple ? <Check /> : <X />}
              {requisito.label}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
