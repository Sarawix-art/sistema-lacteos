import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  Eye,
  FileText,
  ReceiptText,
  SearchX,
  ShoppingCart,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import DataTable, { Pagination } from '../../components/ui/DataTable'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import FormField from '../../components/ui/FormField'
import StatusBadge from '../../components/ui/StatusBadge'
import StatCard from '../../components/ui/StatCard'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { listarFacturas } from '../../services/facturasService'
import { listarPedidos } from '../../services/pedidosService'
import { listarClientes } from '../../services/clientesService'
import { listarPagos } from '../../services/pagosService'
import { ESTADOS_FACTURA, PAGINATION_SIZE } from '../../utils/constants'
import {
  formatDate,
  formatMoney,
  formatNumber,
  fullName,
  isWithinRange,
  paginate,
  safeArray,
} from '../../utils/format'

export default function Facturas() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [facturas, pedidos, clientes, pagos] = await Promise.all([
        listarFacturas(),
        listarPedidos(),
        listarClientes(),
        listarPagos(),
      ])
      return {
        facturas: safeArray(facturas),
        pedidos: safeArray(pedidos),
        clientes: safeArray(clientes),
        pagos: safeArray(pagos),
      }
    },
    [],
  )

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)

  const debouncedSearch = useDebouncedValue(search, 250)

  const facturas = data?.facturas ?? []
  const pedidos = data?.pedidos ?? []
  const clientes = data?.clientes ?? []
  const pagos = data?.pagos ?? []

  const pedidoPorId = useMemo(
    () => new Map(pedidos.map((pedido) => [pedido.id_pedido, pedido])),
    [pedidos],
  )
  const clientePorId = useMemo(
    () => new Map(clientes.map((cliente) => [cliente.id_cliente, cliente])),
    [clientes],
  )
  const pagoPorPedido = useMemo(
    () => new Map(pagos.map((pago) => [pago.id_pedido, pago])),
    [pagos],
  )

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status, from, to])

  const enriched = useMemo(
    () =>
      facturas.map((factura) => {
        const pedido = pedidoPorId.get(factura.id_pedido)
        const cliente = pedido ? clientePorId.get(pedido.id_cliente) : null
        return {
          ...factura,
          pedido,
          cliente,
          pago: pagoPorPedido.get(factura.id_pedido) ?? null,
        }
      }),
    [facturas, pedidoPorId, clientePorId, pagoPorPedido],
  )

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return enriched.filter((factura) => {
      const matchesTerm =
        !term ||
        (factura.numero_factura ?? '').toLowerCase().includes(term) ||
        (factura.razon_social ?? '').toLowerCase().includes(term) ||
        (factura.nit_cliente ?? '').toLowerCase().includes(term) ||
        fullName(factura.cliente).toLowerCase().includes(term) ||
        (factura.cliente?.ci ?? '').toLowerCase().includes(term) ||
        String(factura.id_factura).includes(term)
      const matchesStatus = !status || factura.estado === status
      const matchesDate = isWithinRange(factura.fecha_emision, from, to)
      return matchesTerm && matchesStatus && matchesDate
    })
  }, [enriched, debouncedSearch, status, from, to])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)

  const emitidas = facturas.filter((factura) => factura.estado === 'EMITIDA')
  const anuladas = facturas.filter((factura) => factura.estado === 'ANULADA')
  const montoEmitido = emitidas.reduce(
    (sum, factura) => sum + Number(factura.monto_total || 0),
    0,
  )

  const columns = [
    {
      key: 'numero',
      header: 'Factura',
      render: (factura) => (
        <div className="cell-main">
          <span className="cell-avatar">
            <ReceiptText size={15} />
          </span>
          <div>
            <span className="cell-title">{factura.numero_factura}</span>
            <span className="cell-sub">Factura #{factura.id_factura}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'cliente',
      header: 'Cliente',
      render: (factura) => (
        <div>
          <span className="cell-title">{fullName(factura.cliente)}</span>
          <span className="cell-sub">
            {factura.razon_social}
            {factura.nit_cliente ? ` · NIT ${factura.nit_cliente}` : ''}
          </span>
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
            {factura.pedido
              ? `${safeArray(factura.pedido.detalles).length} ítem(s)`
              : 'Sin datos del pedido'}
          </span>
        </div>
      ),
    },
    {
      key: 'fecha',
      header: 'Emisión',
      render: (factura) => (
        <span className="row" style={{ gap: 6 }}>
          <CalendarDays size={14} color="#64748b" />
          {formatDate(factura.fecha_emision)}
        </span>
      ),
    },
    {
      key: 'monto',
      header: 'Monto total',
      render: (factura) => <strong>{formatMoney(factura.monto_total)}</strong>,
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (factura) => <StatusBadge status={factura.estado} />,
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
              navigate(`/admin/facturas/${factura.id_factura}`)
            }}
          >
            <Eye />
            Ver
          </button>
        </div>
      ),
    },
  ]

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="Facturas" subtitle="Cargando historial de facturas..." />
        <div className="card card-pad">
          <Loading message="Consultando facturas, pedidos y clientes..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Facturas"
          subtitle="Consulta el historial y descarga comprobantes."
        />
        <ErrorMessage message={error} onRetry={reload} title="No se pudieron cargar las facturas" />
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Facturas"
        subtitle="Historial de comprobantes emitidos. El PDF se genera en el navegador con los datos reales de la factura, el pedido y el cliente."
        actions={
          <Button variant="primary" onClick={() => navigate('/admin/ventas')}>
            <ShoppingCart />
            Ir a ventas y facturación
          </Button>
        }
      />

      <section className="stat-grid">
        <StatCard
          icon={FileText}
          label="Facturas emitidas"
          value={formatNumber(emitidas.length)}
          hint={`${facturas.length} factura(s) registradas`}
          tone="blue"
        />
        <StatCard
          icon={ReceiptText}
          label="Monto facturado"
          value={formatMoney(montoEmitido)}
          hint="Solo facturas en estado EMITIDA"
          tone="green"
        />
        <StatCard
          icon={SearchX}
          label="Facturas anuladas"
          value={formatNumber(anuladas.length)}
          hint="No se eliminan: cambian de estado"
          tone="red"
        />
        <StatCard
          icon={CalendarDays}
          label="Rango visible"
          value={formatNumber(filtered.length)}
          hint="Facturas que coinciden con los filtros"
          tone="amber"
        />
      </section>

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por número, cliente, NIT o pedido"
            ariaLabel="Buscar facturas"
          />
          <FilterBar>
            <FormField label="Estado" htmlFor="invoiceStatus">
              <select
                id="invoiceStatus"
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
            <FormField label="Desde" htmlFor="invoiceFrom">
              <input
                id="invoiceFrom"
                type="date"
                className="input"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </FormField>
            <FormField label="Hasta" htmlFor="invoiceTo">
              <input
                id="invoiceTo"
                type="date"
                className="input"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </FormField>
            {(search || status || from || to) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setStatus('')
                  setFrom('')
                  setTo('')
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
          emptyTitle="Sin facturas"
          emptyMessage="Las facturas se emiten desde Ventas y facturación, cuando el pedido está confirmado y el pago fue confirmado."
          onRowClick={(factura) => navigate(`/admin/facturas/${factura.id_factura}`)}
          ariaLabel="Historial de facturas"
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
    </div>
  )
}
