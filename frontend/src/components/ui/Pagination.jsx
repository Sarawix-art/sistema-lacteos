import { ChevronLeft, ChevronRight } from 'lucide-react'

function buildPages(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1)
  }
  const pages = new Set([1, total, current, current - 1, current + 1])
  if (current <= 3) {
    pages.add(2)
    pages.add(3)
    pages.add(4)
  }
  if (current >= total - 2) {
    pages.add(total - 1)
    pages.add(total - 2)
    pages.add(total - 3)
  }
  const ordered = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  const result = []
  ordered.forEach((page, index) => {
    if (index > 0 && page - ordered[index - 1] > 1) {
      result.push(`ellipsis-${page}`)
    }
    result.push(page)
  })
  return result
}

export default function Pagination({ page, totalPages, onChange, total, pageSize }) {
  if (!totalPages || totalPages <= 1) return null
  const pages = buildPages(page, totalPages)
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  return (
    <div className="table-footer">
      <span className="table-count">
        Mostrando {start}–{end} de {total}
      </span>
      <div className="pagination" role="navigation" aria-label="Paginación">
        <button
          type="button"
          className="page-btn"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft size={15} />
        </button>
        {pages.map((item) =>
          typeof item === 'string' ? (
            <span key={item} className="page-btn" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`page-btn ${item === page ? 'active' : ''}`}
              onClick={() => onChange(item)}
              aria-current={item === page ? 'page' : undefined}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className="page-btn"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Página siguiente"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}
