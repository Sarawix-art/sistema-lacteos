const moneyFormatter = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const numberFormatter = new Intl.NumberFormat('es-BO')

export function formatMoney(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return moneyFormatter.format(0)
  return moneyFormatter.format(number)
}

export function formatNumber(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '0'
  return numberFormatter.format(number)
}

export function formatDate(value, options = {}) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function toInputDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10)
}

export function todayInputDate() {
  return toInputDate(new Date())
}

export function startOfMonthInputDate() {
  const now = new Date()
  return toInputDate(new Date(now.getFullYear(), now.getMonth(), 1))
}

export function monthKey(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(date) {
  return new Intl.DateTimeFormat('es-BO', { month: 'short' }).format(date)
}

export function addMonths(date, months) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

export function lastMonths(count) {
  const now = new Date()
  const months = []
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = addMonths(now, -index)
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: monthLabel(date),
      fullLabel: new Intl.DateTimeFormat('es-BO', {
        month: 'long',
        year: 'numeric',
      }).format(date),
      year: date.getFullYear(),
      month: date.getMonth(),
    })
  }
  return months
}

export function isWithinRange(value, from, to) {
  if (!from && !to) return true
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false
  if (from) {
    const start = new Date(`${from}T00:00:00`)
    if (date < start) return false
  }
  if (to) {
    const end = new Date(`${to}T23:59:59.999`)
    if (date > end) return false
  }
  return true
}

export function fullName(person) {
  if (!person) return '—'
  return `${person.nombre ?? ''} ${person.apellido ?? ''}`.trim() || '—'
}

export function initials(person) {
  if (!person) return '?'
  const first = person.nombre?.trim()?.[0] ?? ''
  const second = person.apellido?.trim()?.[0] ?? ''
  return `${first}${second}`.toUpperCase() || '?'
}

export function buildQuery(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value)
    }
  })
  const result = search.toString()
  return result ? `?${result}` : ''
}

export function downloadCsv(filename, headers, rows) {
  const escapeCell = (cell) => {
    const text = cell === null || cell === undefined ? '' : String(cell)
    return `"${text.replaceAll('"', '""')}"`
  }
  const lines = [
    headers.map(escapeCell).join(';'),
    ...rows.map((row) => row.map(escapeCell).join(';')),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function safeArray(value) {
  return Array.isArray(value) ? value : []
}

export function paginate(items, page, pageSize) {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), totalPages)
  const start = (current - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    total,
    totalPages,
    page: current,
  }
}
