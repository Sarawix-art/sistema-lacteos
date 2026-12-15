import { Loader2, RefreshCw, TriangleAlert } from 'lucide-react'

export function Loading({ message = 'Cargando información...' }) {
  return (
    <div className="loading-box" role="status" aria-live="polite">
      <span className="spinner-lg" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export function InlineLoading({ message = 'Procesando...' }) {
  return (
    <span className="row" style={{ gap: 8, color: 'var(--muted)' }}>
      <Loader2 size={16} className="spin" />
      {message}
    </span>
  )
}

export function ErrorMessage({ message, onRetry, title = 'No se pudo cargar' }) {
  if (!message) return null
  return (
    <div className="error-box" role="alert">
      <TriangleAlert />
      <div className="grow">
        <strong>{title}</strong>
        <p>{message}</p>
        {onRetry && (
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            style={{ marginTop: 10 }}
            onClick={onRetry}
          >
            <RefreshCw />
            Reintentar
          </button>
        )}
      </div>
    </div>
  )
}
