import { AlertCircle } from 'lucide-react'

export default function FormField({
  label,
  htmlFor,
  error,
  hint,
  required = false,
  children,
  className = '',
}) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && (
        <label htmlFor={htmlFor}>
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && (
        <span className="field-error">
          <AlertCircle size={12} style={{ display: 'inline', marginRight: 4 }} />
          {error}
        </span>
      )}
    </div>
  )
}
