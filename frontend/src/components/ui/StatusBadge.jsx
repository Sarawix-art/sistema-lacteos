const STATUS_MAP = {
  PENDIENTE: { className: 'badge-amber', label: 'Pendiente' },
  CONFIRMADO: { className: 'badge-blue', label: 'Confirmado' },
  CANCELADO: { className: 'badge-red', label: 'Cancelado' },
  ENTREGADO: { className: 'badge-green', label: 'Entregado' },
  RECIBIDA: { className: 'badge-green', label: 'Recibida' },
  ANULADA: { className: 'badge-red', label: 'Anulada' },
  PAGADO: { className: 'badge-green', label: 'Pagado' },
  RECHAZADO: { className: 'badge-red', label: 'Rechazado' },
  EMITIDA: { className: 'badge-blue', label: 'Emitida' },
  INGRESO: { className: 'badge-blue', label: 'Ingreso' },
  SALIDA: { className: 'badge-neutral', label: 'Salida' },
  FALLO_LOGIN: { className: 'badge-red', label: 'Fallo de login' },
  ACTIVO: { className: 'badge-green', label: 'Activo' },
  INACTIVO: { className: 'badge-neutral', label: 'Inactivo' },
  STOCK_BAJO: { className: 'badge-red', label: 'Stock bajo' },
  AGOTADO: { className: 'badge-red', label: 'Agotado' },
  DISPONIBLE: { className: 'badge-green', label: 'Disponible' },
}

function normalizeStatus(status) {
  return String(status ?? '')
    .trim()
    .toUpperCase()
    .replaceAll(' ', '_')
}

export default function StatusBadge({ status, label, className = '' }) {
  const normalized = normalizeStatus(status)
  const config = STATUS_MAP[normalized] ?? {
    className: 'badge-neutral',
    label: status ? String(status) : 'Sin estado',
  }

  return (
    <span className={`badge ${config.className} ${className}`.trim()}>
      {label ?? config.label}
    </span>
  )
}
