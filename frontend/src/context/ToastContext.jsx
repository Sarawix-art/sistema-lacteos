import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react'

const ToastContext = createContext(null)

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counter = useRef(0)

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback(
    (type, message, title) => {
      counter.current += 1
      const id = counter.current
      const toast = {
        id,
        type: ICONS[type] ? type : 'info',
        message,
        title:
          title ??
          (type === 'success'
            ? 'Operación exitosa'
            : type === 'error'
              ? 'Ocurrió un error'
              : type === 'warning'
                ? 'Atención'
                : 'Información'),
      }
      setToasts((current) => [...current, toast])
      window.setTimeout(() => remove(id), type === 'error' ? 6500 : 4200)
      return id
    },
    [remove],
  )

  const value = useMemo(
    () => ({
      notify,
      success: (message, title) => notify('success', message, title),
      error: (message, title) => notify('error', message, title),
      warning: (message, title) => notify('warning', message, title),
      info: (message, title) => notify('info', message, title),
    }),
    [notify],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type]
          return (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              <span className="toast-icon">
                <Icon />
              </span>
              <div className="toast-content">
                <strong>{toast.title}</strong>
                <p>{toast.message}</p>
              </div>
              <button
                type="button"
                className="toast-close"
                onClick={() => remove(toast.id)}
                aria-label="Cerrar notificación"
              >
                <X />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast debe usarse dentro de ToastProvider')
  }
  return context
}
