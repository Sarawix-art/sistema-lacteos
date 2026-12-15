import Pagination from './Pagination'
import EmptyState from './EmptyState'
import { ErrorMessage, Loading } from './Feedback'

export default function DataTable({
  columns,
  rows,
  keyField = 'id',
  loading = false,
  error = '',
  onRetry,
  emptyTitle = 'Sin resultados',
  emptyMessage = 'No hay registros para mostrar.',
  emptyIcon,
  emptyAction,
  onRowClick,
  footer,
  minWidth,
  ariaLabel = 'Tabla de datos',
}) {
  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error} onRetry={onRetry} />
  if (!rows || rows.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        message={emptyMessage}
        action={emptyAction}
      />
    )
  }

  return (
    <>
      <div className="table-wrap">
        <table
          className="data-table"
          aria-label={ariaLabel}
          style={minWidth ? { minWidth } : undefined}
        >
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={column.width ? { width: column.width } : undefined}
                  className={column.className}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row[keyField]}
                className={onRowClick ? 'clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((column) => (
                  <td key={column.key} className={column.className}>
                    {column.render
                      ? column.render(row)
                      : (row[column.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {footer}
    </>
  )
}

export { Pagination }
