import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Download,
  Eye,
  FileText,
  ReceiptText,
  RefreshCw,
  SearchX,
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
import { useToast } from '../../context/ToastContext'
import { listarMisFacturas } from '../../services/facturasService'
import { descargarFacturaPdf } from '../../utils/invoicePdf'
import { ESTADOS_FACTURA, PAGINATION_SIZE } from '../../utils/constants'
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  paginate,
  safeArray,
} from '../../utils/format'

export default function MisFacturas() {
  const toast = useToast()

  useEffect(() => {
    document.title = 'Mis facturas | Lácteos Plus'
  }, [])

  const { data, loading, error, reload } = useApiResource(
    listarMisFacturas,
    [],
  )

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)

  const debouncedSearch = useDebouncedValue(search, 250)

  const facturas = useMemo(() => safeArray(data), [data])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status])

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()

    return facturas.filter((factura) => {
      const matchesTerm =
        !term ||
        (factura.numero_factura ?? '').toLowerCase().includes(term) ||
        (factura.razon_social ?? '').toLowerCase().includes(term) ||
        (factura.nit_cliente ?? '').toLowerCase().includes(term) ||
        String(factura.id_pedido).includes(term) ||
        String(factura.id_factura).includes(term)
      const matchesStatus = !status || factura.estado === status
      return matchesTerm && matchesStatus
    })
  }, [facturas, debouncedSearch, status])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)

  const emitidas = facturas.filter(
    (factura) => factura.estado === 'EMITIDA',
  )
  const anuladas = facturas.filter(
    (factura) => factura.estado === 'ANULADA',
  )
  const montoEmitido = emitidas.reduce(
    (sum, factura) => sum + Number(factura.monto_total || 0),
    0,
  )

  const handleDownload = (factura) => {
    if (!factura) return
    try {
      descargarFacturaPdf({
        factura,
        pedido: factura.pedido,
        cliente: factura.cliente,
        detalles: safeArray(factura.pedido?.detalles),
        estadoPago: factura.pago,
      })
      toast.success(`PDF de ${factura.numero_factura} generado correctamente`)
    } catch {
      toast.error('No se pudo generar el PDF de la factura')
    }
  }

  const columns = [
    {
      key: 'factura',
      header: 'Factura',
      render: (factura) => (
        <div className="cell-main">
          <span className="cell-avatar">
            <ReceiptText size={15} />
          </span>
          <div>
            <span className="cell-title">{factura.numero_factura}</span>
            <span className="cell-sub">
              {formatDate(factura.fecha_emision)} · Factura #
              {factura.id_factura}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'pedido',
      header: 'Pedido',
      render: (factura) => (
        <div>
          <span className="cell-title">#{factura.id_pedido}</span>
          <span className="cell-sub">
            {formatNumber(safeArray(factura.pedido?.detalles).length)} ítem(s)
          </span>
        </div>
      ),
    },
    {
      key: 'razon',
      header: 'Razón social',
      render: (factura) => (
        <div>
          <span className="cell-title">{factura.razon_social}</span>
          <span className="cell-sub">
            {factura.nit_cliente ? `NIT ${factura.nit_cliente}` : 'Sin NIT'}
          </span>
        </div>
      ),
    },
    {
      key: 'monto',
      header: 'Monto',
      render: (factura) => <strong>{formatMoney(factura.monto_total)}</strong>,
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (factura) => <StatusBadge status={factura.estado} />,
    },
    {
      key: 'pago',
      header: 'Pago',
      render: (factura) =>
        factura.pago ? (
          <StatusBadge status={factura.pago.estado} />
        ) : (
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
            Sin pago
          </span>
        ),
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (factura) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-sm btn-soft"
            onClick={(event) => {
              event.stopPropagation()
              setDetail(factura)
            }}
          >
            <Eye />
            Ver
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={(event) => {
              event.stopPropagation()
              handleDownload(factura)
            }}
          >
            <Download />
            PDF
          </button>
        </div>
      ),
    },
  ]

  if (loading && !data) {
    return (
      <div className="page">
        <PageHeader
          title="Mis facturas"
          subtitle="Consultando tus comprobantes..."
        />
        <div className="card card-pad">
          <Loading message="Cargando facturas relacionadas con tus pedidos..." />
        </div>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="page">
        <PageHeader
          title="Mis facturas"
          subtitle="Historial de comprobantes de tu cuenta."
        />
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudieron cargar tus facturas"
        />
      </div>
    )
  }

  const detalleFactura = detail

  return (
    <div className="page">
      <PageHeader
        title="Mis facturas"
        subtitle="Comprobantes emitidos a los pedidos de tu cuenta. Puedes consultarlos y descargarlos en PDF."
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
          icon={FileText}
          label="Facturas"
          value={formatNumber(facturas.length)}
          hint="Solo comprobantes de tu cuenta"
          tone="blue"
        />
        <StatCard
          icon={ReceiptText}
          label="Emitidas"
          value={formatNumber(emitidas.length)}
          hint="Comprobantes vigentes"
          tone="green"
        />
        <StatCard
          icon={SearchX}
          label="Anuladas"
          value={formatNumber(anuladas.length)}
          hint="No se eliminan del historial"
          tone="red"
        />
        <StatCard
          icon={Wallet}
          label="Monto facturado"
          value={formatMoney(montoEmitido)}
          hint="Solo facturas EMITIDA"
          tone="blue"
        />
      </section>

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por número, NIT o pedido"
            ariaLabel="Buscar en mis facturas"
          />
          <FilterBar>
            <FormField label="Estado" htmlFor="miFacturaStatus">
              <select
                id="miFacturaStatus"
                className="select"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">Todos</option>
                {ESTADOS_FACTURA.map((estado) => (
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
          keyField="id_factura"
          emptyIcon={ReceiptText}
          emptyTitle="Aún no tienes facturas"
          emptyMessage="Cuando la agencia facture un pedido pagado de tu cuenta, el comprobante aparecerá aquí."
          emptyAction={
            <Link to="/cliente/pedidos" className="btn btn-primary btn-sm">
              <ShoppingCart />
              Ver mis pedidos
            </Link>
          }
          onRowClick={(factura) => setDetail(factura)}
          ariaLabel="Mis facturas"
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
          <strong>Comprobantes propios</strong>
          <p>
            Esta vista cruza tu cliente con sus pedidos y facturas mediante{' '}
            <code className="code-inline">GET /facturas/mis-facturas</code>. El
            PDF se genera en el navegador con jsPDF a partir de los datos reales
            del comprobante y su pedido.
          </p>
        </div>
      </div>

      <Modal
        open={Boolean(detalleFactura)}
        onClose={() => setDetail(null)}
        title={
          detalleFactura
            ? `Factura ${detalleFactura.numero_factura}`
            : ''
        }
        subtitle={
          detalleFactura
            ? `Emitida el ${formatDateTime(detalleFactura.fecha_emision)} · Pedido #${detalleFactura.id_pedido}`
            : ''
        }
        size="lg"
        footer={
          detalleFactura ? (
            <div className="row-between" style={{ width: '100%' }}>
              <Button variant="secondary" onClick={() => setDetail(null)}>
                Cerrar
              </Button>
              <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
                <Button
                  variant="primary"
                  onClick={() => handleDownload(detalleFactura)}
                >
                  <Download />
                  Descargar PDF
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {detalleFactura && (
          <div className="stack">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Estado</span>
                <StatusBadge status={detalleFactura.estado} />
              </div>
              <div className="detail-item">
                <span>Monto total</span>
                <strong>{formatMoney(detalleFactura.monto_total)}</strong>
              </div>
              <div className="detail-item">
                <span>Razón social</span>
                <strong>{detalleFactura.razon_social}</strong>
              </div>
              <div className="detail-item">
                <span>NIT / CI</span>
                <strong>{detalleFactura.nit_cliente || '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Pago</span>
                <strong>
                  {detalleFactura.pago
                    ? `${detalleFactura.pago.metodo_pago} · ${formatMoney(
                        detalleFactura.pago.monto,
                      )}`
                    : 'Sin pago relacionado'}
                </strong>
                {detalleFactura.pago && (
                  <p style={{ marginTop: 4 }}>
                    <StatusBadge status={detalleFactura.pago.estado} />
                  </p>
                )}
              </div>
              <div className="detail-item">
                <span>Cliente</span>
                <strong>
                  {detalleFactura.cliente?.nombre}{' '}
                  {detalleFactura.cliente?.apellido}
                </strong>
                <p
                  style={{
                    marginTop: 4,
                    fontSize: '0.75rem',
                    color: 'var(--muted)',
                  }}
                >
                  {detalleFactura.cliente?.ci
                    ? `CI: ${detalleFactura.cliente.ci}`
                    : 'Sin CI registrado'}
                </p>
              </div>
            </div>

            {safeArray(detalleFactura.pedido?.detalles).length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title="Sin detalle de pedido"
                message="La factura existe, pero el pedido asociado no devolvió líneas de detalle."
                compact
              />
            ) : (
              <div>
                <div className="section-title">
                  <h2>Detalle facturado</h2>
                  <span className="badge badge-neutral">
                    {safeArray(detalleFactura.pedido?.detalles).length} ítem(s)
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
                      {safeArray(detalleFactura.pedido?.detalles).map(
                        (detalle) => (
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
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="invoice-totals">
              <div className="invoice-totals-box">
                <div className="invoice-total-row">
                  <span>Total del pedido</span>
                  <span>
                    {formatMoney(
                      detalleFactura.pedido?.total ??
                        detalleFactura.monto_total,
                    )}
                  </span>
                </div>
                <div className="invoice-grand-total">
                  <span>Total facturado</span>
                  <strong>{formatMoney(detalleFactura.monto_total)}</strong>
                </div>
              </div>
            </div>

            {detalleFactura.estado === 'ANULADA' && (
              <div className="warning-box">
                <SearchX />
                <div>
                  <strong>Factura anulada</strong>
                  <p>
                    Este comprobante mantiene su número e historial, pero ya no
                    está vigente.
                  </p>
                </div>
              </div>
            )}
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
        Comprobantes generados con datos del backend · Lácteos Plus
      </div>
    </div>
  )
}
