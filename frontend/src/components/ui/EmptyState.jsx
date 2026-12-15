import { Inbox } from 'lucide-react'

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Sin resultados',
  message = 'No hay información para mostrar.',
  action = null,
  compact = false,
}) {
  return (
    <div className="empty-state" style={compact ? { padding: '28px 16px' } : undefined}>
      <span className="empty-icon">
        <Icon />
      </span>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  )
}
