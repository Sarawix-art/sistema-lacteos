import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  ClipboardList,
  Eye,
  FileText,
  PackageSearch,
  ReceiptText,
  RefreshCw,
  ShoppingCart,
  Wallet,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import DataTable, { Pagination } from '../../components/ui/DataTable'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import FormField from '../../components/ui/FormField'
import StatusBadge from '../../components/ui/StatusBadge'
import StatCard from '../../components/ui/StatCard'
import Modal from '../../components/ui/Modal'
import EmptyState from '../../components/ui/EmptyState'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { listarMisPedidos } from '../../services/pedidosService'
import { ESTADOS_PEDIDO, PAGINATION_SIZE } from '../../utils/constants'
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  paginate,
  safeArray,
} from '../../utils/format'

export default function MisPedidos() {
  useEffect(() => {
    document.title = 'Mis pedidos | Lácteos Plus'
  }, [])

  const { data, loading, error, reload } = useApiResource(
    listarMisPedidos,
    [],
  )

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)

  const debouncedSearch = useDebouncedValue(search, 250)

  const pedidos = useMemo(() => safeArray(data), [data])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status])

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()

    return pedidos.filter((pedido) => {
      const detalles = safeArray(pedido.detalles)
      const matchesTerm =
        !term ||
        String(pedido.id_pedido).includes(term) ||
        (pedido.observaciones ?? '').toLowerCase().includes(term) ||
        detalles.some((detalle) =>
          `${detalle.producto ?? ''} ${detalle.presentacion ?? ''}`
            .toLowerCase()
            .includes(term),
        )
      const matchesStatus = !status || pedido.estado === status
      return matchesTerm && matchesStatus
    })
  }, [pedidos, debouncedSearch, status])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)

  const pendientes = pedidos.filter(
    (pedido) => pedido.estado === 'PENDIENTE',
  ).length
  const confirmados = pedidos.filter(
    (pedido) => pedido.estado === 'CONFIRMADO',
  ).length
  const totalComprado = pedidos
    .filter((pedido) => pedido.estado !== 'CANCELADO')
    .reduce((sum, pedido) => sum + Number(pedido.total || 0), 0)

  const columns = [
    {
      key: 'pedido',
      header: 'Pedido',
      render: (pedido) => (
        <div className="cell-main">
          <span className="cell-avatar">
            <ClipboardList size={15} />
          </span>
          <div>
            <span className="cell-title">Pedido #{pedido.id_pedido}</span>
            <span className="cell-sub">
              {formatDateTime(pedido.fecha_pedido)}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Ítems',
      render: (pedido) => {
        const detalles = safeArray(pedido.detalles)
        const unidades = detalles.reduce(
          (sum, detalle) => sum + Number(detalle.cantidad || 0),
          0,
        )
        return (
          <div>
            <span className="cell-title">{detalles.length} ítem(s)</span>
            <span className="cell-sub">
              {formatNumber(unidades)} unidad(es)
            </span>
          </div>
        )
      },
    },
    {
      key: 'total',
      header: 'Total',
      render: (pedido) => <strong>{formatMoney(pedido.total)}</strong>,
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (pedido) => <StatusBadge status={pedido.estado} />,
    },
    {
      key: 'pago',
      header: 'Pago',
      render: (pedido) =>
        pedido.pago ? (
          <StatusBadge status={pedido.pago.estado} />
        ) : (
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
            Sin pago
          </span>
        ),
    },
    {
      key: 'factura',
      header: 'Factura',
      render: (pedido) =>
        pedido.factura ? (
          <span className="badge badge-blue">
            {pedido.factura.numero_factura}
          </span>
        ) : (
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
            Sin factura
          </span>
        ),
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (pedido) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-sm btn-soft"
            onClick={(event) => {
              event.stopPropagation()
              setDetail(pedido)
            }}
          >
            <Eye />
            Ver
          </button>
        </div>
      ),
    },
  ]

  if (loading && !data) {
    return (
      <div className="page">
        <PageHeader
          title="Mis pedidos"
          subtitle="Consultando tus pedidos..."
        />
        <div className="card card-pad">
          <Loading message="Cargando pedidos propios y sus detalles..." />
        </div>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="page">
        <PageHeader
          title="Mis pedidos"
          subtitle="Consulta los pedidos asociados a tu cuenta."
        />
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudieron cargar tus pedidos"
        />
      </div>
    )
  }

  const detallePedido = detail

  return (
    <div className="page">
      <PageHeader
        title="Mis pedidos"
        subtitle="Historial real de los pedidos registrados a nombre de tu cuenta."
        actions={
          <Button
            variant="secondary"
            onClick={() => reload({ silent: true })}
          >
            <RefreshCw />
            Actualizar
          </Button>
        }
      />

      <section className="stat-grid">
        <StatCard
          icon={ShoppingCart}
          label="Pedidos registrados"
          value={formatNumber(pedidos.length)}
          hint="Solo pedidos de tu cuenta"
          tone="blue"
        />
        <StatCard
          icon={ClipboardList}
          label="Pendientes"
          value={formatNumber(pendientes)}
          hint="Esperando confirmación"
          tone="amber"
        />
        <StatCard
          icon={ReceiptText}
          label="Confirmados"
          value={formatNumber(confirmados)}
          hint="Con inventario descontado"
          tone="green"
        />
        <StatCard
          icon={Wallet}
          label="Total registrado"
          value={formatMoney(totalComprado)}
          hint="Excluye pedidos cancelados"
          tone="blue"
        />
      </section>

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por pedido, producto o presentación"
            ariaLabel="Buscar en mis pedidos"
          />
          <FilterBar>
            <FormField label="Estado" htmlFor="miPedidoStatus">
              <select
                id="miPedidoStatus"
                className="select"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">Todos</option>
                {ESTADOS_PEDIDO.map((estado) => (
                  <option key={estado} value={estado}>
                    {estado}
                  </option>
                ))}
              </select>
            </FormField>
            {(search || status) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setStatus('')
                }}
              >
                Limpiar
              </Button>
            )}
          </FilterBar>
        </div>

        <DataTable
          columns={columns}
          rows={pageData.items}
          keyField="id_pedido"
          emptyIcon={ClipboardList}
          emptyTitle="Aún no tienes pedidos"
          emptyMessage="Cuando la agencia registre un pedido a nombre de tu cuenta, aparecerá aquí con su estado, pago y factura."
          emptyAction={
            <Link to="/cliente/catalogo" className="btn btn-primary btn-sm">
              <PackageSearch />
              Ver catálogo
            </Link>
          }
          onRowClick={(pedido) => setDetail(pedido)}
          ariaLabel="Mis pedidos"
          footer={
            <Pagination
              page={pageData.page}
              totalPages={pageData.totalPages}
              onChange={setPage}
              total={pageData.total}
              pageSize={PAGINATION_SIZE}
            />
          }
        />
      </section>

      <div className="info-box">
        <FileText />
        <div>
          <strong>Pedidos y facturas propios</strong>
          <p>
            Esta vista consulta únicamente los pedidos vinculados a tu usuario
            mediante <code className="code-inline">GET /pedidos/mis-pedidos</code>.
            Los comprobantes disponibles se consultan en Mis facturas.
          </p>
        </div>
      </div>

      <Modal
        open={Boolean(detallePedido)}
        onClose={() => setDetail(null)}
        title={
          detallePedido ? `Pedido #${detallePedido.id_pedido}` : ''
        }
        subtitle={
          detallePedido
            ? `Registrado el ${formatDateTime(detallePedido.fecha_pedido)}`
            : ''
        }
        size="lg"
        footer={
          detallePedido ? (
            <div className="row-between" style={{ width: '100%' }}>
              <Button variant="secondary" onClick={() => setDetail(null)}>
                Cerrar
              </Button>
              <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
                {detallePedido.factura && (
                  <Link
                    to="/cliente/facturas"
                    className="btn btn-sm btn-soft"
                  >
                    <ReceiptText />
                    Ver mis facturas
                  </Link>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {detallePedido && (
          <div className="stack">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Estado</span>
                <StatusBadge status={detallePedido.estado} />
              </div>
              <div className="detail-item">
                <span>Total</span>
                <strong>{formatMoney(detallePedido.total)}</strong>
              </div>
              <div className="detail-item">
                <span>Pago</span>
                <strong>
                  {detallePedido.pago
                    ? `${detallePedido.pago.metodo_pago} · ${formatMoney(
                        detallePedido.pago.monto,
                      )}`
                    : 'Sin pago registrado'}
                </strong>
                {detallePedido.pago && (
                  <p style={{ marginTop: 4 }}>
                    <StatusBadge status={detallePedido.pago.estado} />
                  </p>
                )}
              </div>
              <div className="detail-item">
                <span>Factura</span>
                <strong>
                  {detallePedido.factura
                    ? detallePedido.factura.numero_factura
                    : 'Sin factura'}
                </strong>
                {detallePedido.factura && (
                  <p style={{ marginTop: 4 }}>
                    <StatusBadge status={detallePedido.factura.estado} />
                  </p>
                )}
              </div>
              <div className="detail-item full">
                <span>Observaciones</span>
                <strong>
                  {detallePedido.observaciones || 'Sin observaciones'}
                </strong>
              </div>
            </div>

            {safeArray(detallePedido.detalles).length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title="Pedido sin detalles"
                message="El pedido no tiene líneas de producto registradas."
                compact
              />
            ) : (
              <div>
                <div className="section-title">
                  <h2>Productos del pedido</h2>
                  <span className="badge badge-neutral">
                    {safeArray(detallePedido.detalles).length} ítem(s)
                  </span>
                </div>
                <div className="table-wrap">
                  <table
                    className="data-table"
                    style={{ minWidth: 560 }}
                  >
                    <thead>
                      <tr>
                        <th>Producto / presentación</th>
                        <th style={{ textAlign: 'right' }}>Cantidad</th>
                        <th style={{ textAlign: 'right' }}>P. unitario</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {safeArray(detallePedido.detalles).map((detalle) => (
                        <tr key={detalle.id_detalle_pedido}>
                          <td>
                            <strong>{detalle.producto}</strong>
                            <div
                              style={{
                                color: '#64748b',
                                fontSize: '0.75rem',
                              }}
                            >
                              {detalle.presentacion}
                              {detalle.contenido
                                ? ` · ${formatNumber(
                                    detalle.contenido,
                                  )} ${detalle.unidad ?? ''}`
                                : ''}
                            </div>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {formatNumber(detalle.cantidad)}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {formatMoney(detalle.precio_unitario)}
                          </td>
                          <td>
                            {formatMoney(
                              detalle.subtotal ??
                                Number(detalle.cantidad) *
                                  Number(detalle.precio_unitario),
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="invoice-totals">
              <div className="invoice-totals-box">
                <div className="invoice-grand-total">
                  <span>Total del pedido</span>
                  <strong>{formatMoney(detallePedido.total)}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <div
        style={{
          textAlign: 'center',
          color: 'var(--muted)',
          fontSize: '0.75rem',
        }}
      >
        <CalendarDays
          size={13}
          style={{ display: 'inline', marginRight: 5 }}
        />
        Datos obtenidos del backend con el usuario de tu sesión.
      </div>
    </div>
  )
}
