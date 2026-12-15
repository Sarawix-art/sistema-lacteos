import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Eye,
  FileText,
  Minus,
  PackageSearch,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
  UserRound,
  Wallet,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Tabs from '../../components/ui/Tabs'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable, { Pagination } from '../../components/ui/DataTable'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import FormField from '../../components/ui/FormField'
import StatusBadge from '../../components/ui/StatusBadge'
import EmptyState from '../../components/ui/EmptyState'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useToast } from '../../context/ToastContext'
import {
  buscarClientePorCi,
  listarClientes,
} from '../../services/clientesService'
import { listarPedidos, crearPedido, confirmarPedido, cancelarPedido } from '../../services/pedidosService'
import { listarPresentaciones } from '../../services/presentacionesService'
import { listarProductos } from '../../services/productosService'
import { listarInventario } from '../../services/inventarioService'
import { listarPagos, registrarPago, confirmarPago, rechazarPago } from '../../services/pagosService'
import { listarFacturas, emitirFactura } from '../../services/facturasService'
import { getErrorMessage } from '../../services/api'
import {
  ESTADOS_PAGO,
  ESTADOS_PEDIDO,
  METODOS_PAGO,
  PAGINATION_SIZE,
} from '../../utils/constants'
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  fullName,
  isWithinRange,
  paginate,
  safeArray,
} from '../../utils/format'

const PASOS = [
  { number: 1, label: 'Cliente' },
  { number: 2, label: 'Productos' },
  { number: 3, label: 'Confirmar' },
]

function PresentationLabel({ presentacion, producto }) {
  return (
    <>
      <strong>{producto?.nombre ?? presentacion?.producto?.nombre ?? 'Producto'}</strong>
      <span>
        {presentacion?.nombre_presentacion ?? 'Presentación'}
        {presentacion?.contenido
          ? ` · ${Number(presentacion.contenido)} ${presentacion.unidad_medida ?? ''}`
          : ''}
      </span>
    </>
  )
}

export default function Ventas() {
  const navigate = useNavigate()
  const toast = useToast()
  const [tab, setTab] = useState('registrar')

  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [pedidos, clientes, productos, presentaciones, inventario, pagos, facturas] =
        await Promise.all([
          listarPedidos(),
          listarClientes(),
          listarProductos(),
          listarPresentaciones(),
          listarInventario(),
          listarPagos(),
          listarFacturas(),
        ])
      return {
        pedidos: safeArray(pedidos),
        clientes: safeArray(clientes),
        productos: safeArray(productos),
        presentaciones: safeArray(presentaciones),
        inventario: safeArray(inventario),
        pagos: safeArray(pagos),
        facturas: safeArray(facturas),
      }
    },
    [],
  )

  const [step, setStep] = useState(1)
  const [clientQuery, setClientQuery] = useState('')
  const [clientSearchError, setClientSearchError] = useState('')
  const [searchingClient, setSearchingClient] = useState(false)
  const [selectedClient, setSelectedClient] = useState(null)
  const [catalogQuery, setCatalogQuery] = useState('')
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [lines, setLines] = useState([])
  const [observaciones, setObservaciones] = useState('')
  const [creating, setCreating] = useState(false)

  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatus, setOrderStatus] = useState('')
  const [orderFrom, setOrderFrom] = useState('')
  const [orderTo, setOrderTo] = useState('')
  const [orderPage, setOrderPage] = useState(1)
  const [detailOrder, setDetailOrder] = useState(null)

  const [paymentSearch, setPaymentSearch] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [paymentPage, setPaymentPage] = useState(1)

  const [confirmState, setConfirmState] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [paymentModal, setPaymentModal] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('EFECTIVO')
  const [paymentSaving, setPaymentSaving] = useState(false)
  const [invoiceModal, setInvoiceModal] = useState(null)
  const [invoiceForm, setInvoiceForm] = useState({ razon_social: '', nit_cliente: '' })
  const [invoiceSaving, setInvoiceSaving] = useState(false)

  const debouncedOrderSearch = useDebouncedValue(orderSearch, 250)
  const debouncedPaymentSearch = useDebouncedValue(paymentSearch, 250)

  const pedidos = data?.pedidos ?? []
  const clientes = data?.clientes ?? []
  const productos = data?.productos ?? []
  const presentaciones = data?.presentaciones ?? []
  const inventario = data?.inventario ?? []
  const pagos = data?.pagos ?? []
  const facturas = data?.facturas ?? []

  const presentacionPorId = useMemo(
    () => new Map(presentaciones.map((item) => [item.id_presentacion, item])),
    [presentaciones],
  )
  const productoPorId = useMemo(
    () => new Map(productos.map((item) => [item.id_producto, item])),
    [productos],
  )
  const clientePorId = useMemo(
    () => new Map(clientes.map((item) => [item.id_cliente, item])),
    [clientes],
  )
  const inventarioPorPresentacion = useMemo(
    () => new Map(inventario.map((item) => [item.id_presentacion, item])),
    [inventario],
  )
  const pagosPorPedido = useMemo(
    () => new Map(pagos.map((pago) => [pago.id_pedido, pago])),
    [pagos],
  )
  const facturaPorPedido = useMemo(
    () => new Map(facturas.map((factura) => [factura.id_pedido, factura])),
    [facturas],
  )

  useEffect(() => {
    setOrderPage(1)
  }, [debouncedOrderSearch, orderStatus, orderFrom, orderTo])

  useEffect(() => {
    setPaymentPage(1)
  }, [debouncedPaymentSearch, paymentStatus])

  const filteredOrders = useMemo(() => {
    const term = debouncedOrderSearch.trim().toLowerCase()
    return pedidos.filter((pedido) => {
      const cliente = clientePorId.get(pedido.id_cliente)
      const matchesTerm =
        !term ||
        String(pedido.id_pedido).includes(term) ||
        fullName(cliente).toLowerCase().includes(term) ||
        (cliente?.ci ?? '').toLowerCase().includes(term)
      const matchesStatus = !orderStatus || pedido.estado === orderStatus
      const matchesDate = isWithinRange(pedido.fecha_pedido, orderFrom, orderTo)
      return matchesTerm && matchesStatus && matchesDate
    })
  }, [pedidos, clientePorId, debouncedOrderSearch, orderStatus, orderFrom, orderTo])

  const ordersPage = paginate(filteredOrders, orderPage, PAGINATION_SIZE)

  const filteredPayments = useMemo(() => {
    const term = debouncedPaymentSearch.trim().toLowerCase()
    return pagos.filter((pago) => {
      const matchesTerm =
        !term ||
        String(pago.id_pago).includes(term) ||
        String(pago.id_pedido).includes(term) ||
        (pago.metodo_pago ?? '').toLowerCase().includes(term)
      const matchesStatus = !paymentStatus || pago.estado === paymentStatus
      return matchesTerm && matchesStatus
    })
  }, [pagos, debouncedPaymentSearch, paymentStatus])

  const paymentsPage = paginate(filteredPayments, paymentPage, PAGINATION_SIZE)

  const clientResults = useMemo(() => {
    const term = clientQuery.trim().toLowerCase()
    if (!term) return []
    return clientes
      .filter((cliente) => {
        const text = `${cliente.nombre} ${cliente.apellido} ${cliente.ci ?? ''}`.toLowerCase()
        return text.includes(term)
      })
      .slice(0, 7)
  }, [clientes, clientQuery])

  const catalogProducts = useMemo(() => {
    const term = catalogQuery.trim().toLowerCase()
    return productos
      .filter((producto) => {
        if (!term) return true
        return `${producto.nombre} ${producto.categoria}`.toLowerCase().includes(term)
      })
      .slice(0, 12)
  }, [productos, catalogQuery])

  const selectedProduct = productoPorId.get(selectedProductId) ?? null
  const productPresentations = presentaciones.filter(
    (presentacion) => presentacion.id_producto === selectedProductId,
  )

  const total = lines.reduce(
    (sum, line) => sum + Math.round(Number(line.precio_unitario) * 100) * line.cantidad,
    0,
  ) / 100

  const resetWizard = () => {
    setStep(1)
    setSelectedClient(null)
    setClientQuery('')
    setClientSearchError('')
    setCatalogQuery('')
    setSelectedProductId(null)
    setLines([])
    setObservaciones('')
  }

  const handleSelectClient = (cliente) => {
    setSelectedClient(cliente)
    setClientQuery('')
    setClientSearchError('')
  }

  const handleSearchByCi = async () => {
    const ci = clientQuery.trim()
    if (!ci) {
      setClientSearchError('Ingresa un CI para buscar')
      return
    }
    setSearchingClient(true)
    setClientSearchError('')
    try {
      const cliente = await buscarClientePorCi(ci)
      handleSelectClient(cliente)
      toast.success(`Cliente encontrado: ${fullName(cliente)}`)
    } catch (requestError) {
      setClientSearchError(getErrorMessage(requestError))
    } finally {
      setSearchingClient(false)
    }
  }

  const handleAddPresentation = (presentacion) => {
    const producto = productoPorId.get(presentacion.id_producto)
    setLines((current) => {
      const existing = current.find(
        (line) => line.id_presentacion === presentacion.id_presentacion,
      )
      if (existing) {
        return current.map((line) =>
          line.id_presentacion === presentacion.id_presentacion
            ? { ...line, cantidad: line.cantidad + 1 }
            : line,
        )
      }
      return [
        ...current,
        {
          id_presentacion: presentacion.id_presentacion,
          cantidad: 1,
          precio_unitario: Number(presentacion.precio_venta),
          nombre: presentacion.nombre_presentacion,
          producto: producto?.nombre ?? 'Producto',
          contenido: presentacion.contenido,
          unidad: presentacion.unidad_medida,
        },
      ]
    })
  }

  const handleQuantity = (idPresentacion, nextQuantity) => {
    const quantity = Math.max(1, Number(nextQuantity) || 1)
    setLines((current) =>
      current.map((line) =>
        line.id_presentacion === idPresentacion
          ? { ...line, cantidad: Math.floor(quantity) }
          : line,
      ),
    )
  }

  const handleRemoveLine = (idPresentacion) => {
    setLines((current) => current.filter((line) => line.id_presentacion !== idPresentacion))
  }

  const goNext = () => {
    if (step === 1 && !selectedClient) {
      toast.warning('Selecciona un cliente antes de continuar')
      return
    }
    if (step === 2 && lines.length === 0) {
      toast.warning('Agrega al menos una presentación al pedido')
      return
    }
    setStep((current) => Math.min(3, current + 1))
  }

  const goBack = () => setStep((current) => Math.max(1, current - 1))

  const handleCreateOrder = async () => {
    if (!selectedClient) {
      toast.warning('Selecciona un cliente')
      setStep(1)
      return
    }
    if (lines.length === 0) {
      toast.warning('Agrega al menos una presentación')
      setStep(2)
      return
    }
    setCreating(true)
    try {
      const pedido = await crearPedido({
        id_cliente: selectedClient.id_cliente,
        observaciones: observaciones.trim() || undefined,
        detalles: lines.map((line) => ({
          id_presentacion: line.id_presentacion,
          cantidad: line.cantidad,
        })),
      })
      toast.success(
        `Pedido #${pedido.id_pedido} registrado como PENDIENTE. Confírmalo para descontar inventario.`,
        'Pedido registrado',
      )
      resetWizard()
      setTab('pedidos')
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setCreating(false)
    }
  }

  const runConfirmedAction = async () => {
    if (!confirmState?.run) return
    setActionLoading(true)
    try {
      await confirmState.run()
      setConfirmState(null)
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setActionLoading(false)
    }
  }

  const askConfirmOrder = (pedido) => {
    setConfirmState({
      title: `Confirmar pedido #${pedido.id_pedido}`,
      message:
        'Al confirmar el pedido se descontará inventario. Esta acción solo está disponible para pedidos PENDIENTES.',
      confirmLabel: 'Confirmar pedido',
      variant: 'success',
      run: async () => {
        await confirmarPedido(pedido.id_pedido)
        setDetailOrder(null)
        toast.success(`Pedido #${pedido.id_pedido} confirmado correctamente`)
        await reload({ silent: true })
      },
    })
  }

  const askCancelOrder = (pedido) => {
    setConfirmState({
      title: `Cancelar pedido #${pedido.id_pedido}`,
      message:
        'El pedido pasará a estado CANCELADO y no podrá confirmarse. Esta acción no se puede revertir.',
      confirmLabel: 'Cancelar pedido',
      variant: 'danger',
      run: async () => {
        await cancelarPedido(pedido.id_pedido)
        setDetailOrder(null)
        toast.success(`Pedido #${pedido.id_pedido} cancelado`)
        await reload({ silent: true })
      },
    })
  }

  const askPaymentAction = (pago, action) => {
    const isConfirm = action === 'confirmar'
    setConfirmState({
      title: `${isConfirm ? 'Confirmar' : 'Rechazar'} pago #${pago.id_pago}`,
      message: isConfirm
        ? 'El pago pasará a estado PAGADO. Después podrás emitir la factura del pedido.'
        : 'El pago pasará a estado RECHAZADO y no podrá usarse para facturar.',
      confirmLabel: isConfirm ? 'Confirmar pago' : 'Rechazar pago',
      variant: isConfirm ? 'success' : 'danger',
      run: async () => {
        if (isConfirm) await confirmarPago(pago.id_pago)
        else await rechazarPago(pago.id_pago)
        toast.success(
          isConfirm ? 'Pago confirmado correctamente' : 'Pago rechazado correctamente',
        )
        await reload({ silent: true })
      },
    })
  }

  const openPaymentModal = (pedido) => {
    setPaymentMethod('EFECTIVO')
    setPaymentModal(pedido)
  }

  const handleRegisterPayment = async (event) => {
    event.preventDefault()
    if (!paymentModal) return
    setPaymentSaving(true)
    try {
      await registrarPago({
        id_pedido: paymentModal.id_pedido,
        metodo_pago: paymentMethod,
      })
      toast.success(
        `Pago del pedido #${paymentModal.id_pedido} registrado como PENDIENTE. Debes confirmarlo en la pestaña Pagos.`,
        'Pago registrado',
      )
      setPaymentModal(null)
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setPaymentSaving(false)
    }
  }

  const openInvoiceModal = (pedido) => {
    const cliente = clientePorId.get(pedido.id_cliente)
    setInvoiceForm({
      razon_social: fullName(cliente) === '—' ? '' : fullName(cliente),
      nit_cliente: cliente?.ci ?? '',
    })
    setInvoiceModal(pedido)
  }

  const handleEmitInvoice = async (event) => {
    event.preventDefault()
    if (!invoiceModal) return
    if (!invoiceForm.razon_social.trim()) {
      toast.warning('La razón social es obligatoria')
      return
    }
    setInvoiceSaving(true)
    try {
      const factura = await emitirFactura({
        id_pedido: invoiceModal.id_pedido,
        razon_social: invoiceForm.razon_social.trim(),
        nit_cliente: invoiceForm.nit_cliente.trim() || undefined,
      })
      toast.success(`Factura ${factura.numero_factura} emitida correctamente`)
      setInvoiceModal(null)
      await reload({ silent: true })
      navigate(`/admin/facturas/${factura.id_factura}`)
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setInvoiceSaving(false)
    }
  }

  const orderColumns = [
    {
      key: 'pedido',
      header: 'Pedido',
      render: (pedido) => (
        <div>
          <span className="cell-title">Pedido #{pedido.id_pedido}</span>
          <span className="cell-sub">{formatDate(pedido.fecha_pedido)}</span>
        </div>
      ),
    },
    {
      key: 'cliente',
      header: 'Cliente',
      render: (pedido) => {
        const cliente = clientePorId.get(pedido.id_cliente)
        return (
          <div>
            <span className="cell-title">{fullName(cliente)}</span>
            <span className="cell-sub">
              CI: {cliente?.ci ?? '—'} · Cliente #{pedido.id_cliente}
            </span>
          </div>
        )
      },
    },
    {
      key: 'detalles',
      header: 'Ítems',
      render: (pedido) => (
        <span className="badge badge-neutral">{safeArray(pedido.detalles).length}</span>
      ),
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
              setDetailOrder(pedido)
            }}
          >
            <Eye />
            Ver
          </button>
        </div>
      ),
    },
  ]

  const paymentColumns = [
    {
      key: 'pago',
      header: 'Pago',
      render: (pago) => (
        <div>
          <span className="cell-title">Pago #{pago.id_pago}</span>
          <span className="cell-sub">Pedido #{pago.id_pedido}</span>
        </div>
      ),
    },
    {
      key: 'metodo',
      header: 'Método',
      render: (pago) => (
        <span className="badge badge-neutral badge-plain">{pago.metodo_pago}</span>
      ),
    },
    {
      key: 'monto',
      header: 'Monto',
      render: (pago) => <strong>{formatMoney(pago.monto)}</strong>,
    },
    {
      key: 'fecha',
      header: 'Fecha de pago',
      render: (pago) => (
        <span>{pago.fecha_pago ? formatDateTime(pago.fecha_pago) : 'Sin confirmar'}</span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (pago) => <StatusBadge status={pago.estado} />,
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (pago) =>
        pago.estado === 'PENDIENTE' ? (
          <div className="cell-actions">
            <button
              type="button"
              className="btn btn-sm btn-success"
              onClick={() => askPaymentAction(pago, 'confirmar')}
            >
              <CheckCircle2 />
              Confirmar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger-soft"
              onClick={() => askPaymentAction(pago, 'rechazar')}
            >
              <Ban />
              Rechazar
            </button>
          </div>
        ) : (
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
            Sin acciones
          </span>
        ),
    },
  ]

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="Ventas y facturación" subtitle="Cargando pedidos y catálogo..." />
        <div className="card card-pad">
          <Loading message="Consultando pedidos, pagos y facturas..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader title="Ventas y facturación" subtitle="Registra pedidos y gestiona el flujo de venta." />
        <ErrorMessage message={error} onRetry={reload} />
      </div>
    )
  }

  const detailClient = detailOrder ? clientePorId.get(detailOrder.id_cliente) : null
  const detailPayment = detailOrder ? pagosPorPedido.get(detailOrder.id_pedido) : null
  const detailInvoice = detailOrder ? facturaPorPedido.get(detailOrder.id_pedido) : null
  const detailTotal = detailOrder
    ? safeArray(detailOrder.detalles).reduce(
        (sum, detalle) =>
          sum + Number(detalle.cantidad) * Number(detalle.precio_unitario),
        0,
      )
    : 0

  return (
    <div className="page">
      <PageHeader
        title="Ventas y facturación"
        subtitle="Registra pedidos con precios reales del catálogo y avanza por el flujo de confirmación, pago y factura."
        actions={
          <Tabs
            active={tab}
            onChange={setTab}
            ariaLabel="Secciones de ventas"
            tabs={[
              { key: 'registrar', label: 'Registrar pedido', icon: ShoppingCart },
              { key: 'pedidos', label: 'Pedidos', icon: ClipboardList },
              { key: 'pagos', label: 'Pagos', icon: Wallet },
            ]}
          />
        }
      />

      {tab === 'registrar' && (
        <div className="stack">
          <div className="card card-pad">
            <div className="steps">
              {PASOS.map((paso, index) => (
                <div key={paso.number} style={{ display: 'contents' }}>
                  <div
                    className={`step ${step === paso.number ? 'active' : ''} ${
                      step > paso.number ? 'done' : ''
                    }`.trim()}
                  >
                    <span className="step-circle">
                      {step > paso.number ? <CheckCircle2 size={15} /> : paso.number}
                    </span>
                    {paso.label}
                  </div>
                  {index < PASOS.length - 1 && <span className="step-line" />}
                </div>
              ))}
            </div>
          </div>

          <div className="sale-layout">
            <div className="stack">
              {step === 1 && (
                <section className="card">
                  <div className="card-header">
                    <div>
                      <h3>Selecciona el cliente</h3>
                      <p>Busca por nombre, apellido o CI. La búsqueda por CI es exacta en el backend.</p>
                    </div>
                    <UserRound size={18} color="#2563eb" />
                  </div>
                  <div className="card-body stack">
                    {selectedClient ? (
                      <div className="selected-client">
                        <span className="avatar">
                          {fullName(selectedClient).slice(0, 2).toUpperCase()}
                        </span>
                        <div className="selected-client-text">
                          <strong>{fullName(selectedClient)}</strong>
                          <span>
                            Cliente #{selectedClient.id_cliente} · CI:{' '}
                            {selectedClient.ci ?? 'sin CI'} · Tel:{' '}
                            {selectedClient.telefono ?? 'sin teléfono'}
                          </span>
                          <span>
                            {selectedClient.direccion ?? 'Sin dirección registrada'}
                          </span>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedClient(null)}
                        >
                          Cambiar
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="filter-bar" style={{ alignItems: 'flex-end' }}>
                          <FormField label="Buscar cliente" htmlFor="clientQuery" className="grow">
                            <SearchBar
                              value={clientQuery}
                              onChange={(value) => {
                                setClientQuery(value)
                                setClientSearchError('')
                              }}
                              placeholder="Nombre, apellido o CI del cliente"
                              ariaLabel="Buscar cliente"
                            />
                          </FormField>
                          <Button
                            variant="primary"
                            onClick={handleSearchByCi}
                            loading={searchingClient}
                            disabled={!clientQuery.trim()}
                          >
                            <Search />
                            Buscar por CI exacto
                          </Button>
                        </div>

                        {clientSearchError && (
                          <ErrorMessage message={clientSearchError} title="Cliente no encontrado" />
                        )}

                        {clientQuery.trim() && clientResults.length > 0 && (
                          <div className="search-results">
                            {clientResults.map((cliente) => (
                              <button
                                key={cliente.id_cliente}
                                type="button"
                                className="search-result"
                                onClick={() => handleSelectClient(cliente)}
                              >
                                <span className="avatar avatar-sm">
                                  {fullName(cliente).slice(0, 2).toUpperCase()}
                                </span>
                                <span className="grow">
                                  <strong>{fullName(cliente)}</strong>
                                  <span>
                                    CI: {cliente.ci ?? '—'} · Cliente #{cliente.id_cliente}
                                  </span>
                                </span>
                                <ChevronRight size={16} />
                              </button>
                            ))}
                          </div>
                        )}

                        {clientQuery.trim() && clientResults.length === 0 && !searchingClient && (
                          <div className="warning-box">
                            <Search />
                            <div>
                              <strong>Sin coincidencias locales</strong>
                              <p>
                                Puedes usar “Buscar por CI exacto” o registrar al cliente desde el
                                módulo Clientes.
                              </p>
                            </div>
                          </div>
                        )}

                        {!clientQuery.trim() && (
                          <div className="info-box">
                            <UserRound />
                            <div>
                              <strong>El cliente debe existir previamente</strong>
                              <p>
                                El backend no permite crear un cliente desde el flujo de pedido. Si no
                                existe, regístralo en Clientes y vuelve aquí.
                              </p>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </section>
              )}

              {step === 2 && (
                <>
                  <section className="card">
                    <div className="card-header">
                      <div>
                        <h3>Selecciona un producto</h3>
                        <p>El precio se toma de la presentación al registrar el pedido.</p>
                      </div>
                      <PackageSearch size={18} color="#2563eb" />
                    </div>
                    <div className="card-body stack">
                      <SearchBar
                        value={catalogQuery}
                        onChange={setCatalogQuery}
                        placeholder="Buscar producto o categoría"
                        ariaLabel="Buscar producto del catálogo"
                      />
                      {catalogProducts.length === 0 ? (
                        <EmptyState
                          icon={PackageSearch}
                          title="Sin productos disponibles"
                          message="Registra productos y presentaciones para poder vender."
                          compact
                        />
                      ) : (
                        <div className="catalog-grid">
                          {catalogProducts.map((producto) => {
                            const count = presentaciones.filter(
                              (item) => item.id_producto === producto.id_producto,
                            ).length
                            return (
                              <button
                                key={producto.id_producto}
                                type="button"
                                className={`catalog-card ${
                                  selectedProductId === producto.id_producto ? 'selected' : ''
                                }`.trim()}
                                onClick={() => setSelectedProductId(producto.id_producto)}
                              >
                                <strong>{producto.nombre}</strong>
                                <span>{producto.categoria}</span>
                                <div className="catalog-price">
                                  {count} presentación(es)
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </section>

                  {selectedProduct && (
                    <section className="card">
                      <div className="card-header">
                        <div>
                          <h3>{selectedProduct.nombre}</h3>
                          <p>Selecciona la presentación que se agregará al pedido.</p>
                        </div>
                        <span className="badge badge-blue">{selectedProduct.categoria}</span>
                      </div>
                      <div className="card-body">
                        {productPresentations.length === 0 ? (
                          <EmptyState
                            icon={PackageSearch}
                            title="Este producto no tiene presentaciones activas"
                            message="Agrega una presentación desde Productos para poder venderlo."
                            compact
                          />
                        ) : (
                          <div className="presentation-list">
                            {productPresentations.map((presentacion) => {
                              const stock =
                                inventarioPorPresentacion.get(presentacion.id_presentacion)
                                  ?.cantidad_actual ?? null
                              return (
                                <button
                                  key={presentacion.id_presentacion}
                                  type="button"
                                  className="presentation-option"
                                  onClick={() => handleAddPresentation(presentacion)}
                                >
                                  <PresentationLabel
                                    presentacion={presentacion}
                                    producto={selectedProduct}
                                  />
                                  <div style={{ textAlign: 'right' }}>
                                    <div className="presentation-price">
                                      {formatMoney(presentacion.precio_venta)}
                                    </div>
                                    <span
                                      className={`badge ${
                                        stock === null
                                          ? 'badge-red'
                                          : Number(stock) > 0
                                            ? 'badge-green'
                                            : 'badge-red'
                                      }`}
                                      style={{ marginTop: 4 }}
                                    >
                                      {stock === null
                                        ? 'Sin inventario'
                                        : `${formatNumber(stock)} disp.`}
                                    </span>
                                  </div>
                                  <Plus size={18} />
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </section>
                  )}
                </>
              )}

              {step === 3 && (
                <section className="card">
                  <div className="card-header">
                    <div>
                      <h3>Revisa y confirma el pedido</h3>
                      <p>
                        El pedido se crea en estado PENDIENTE. Confirmarlo descuenta inventario.
                      </p>
                    </div>
                    <ReceiptText size={18} color="#2563eb" />
                  </div>
                  <div className="card-body stack">
                    <div className="detail-grid">
                      <div className="detail-item">
                        <span>Cliente</span>
                        <strong>{fullName(selectedClient)}</strong>
                      </div>
                      <div className="detail-item">
                        <span>CI</span>
                        <strong>{selectedClient?.ci ?? '—'}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Teléfono</span>
                        <strong>{selectedClient?.telefono ?? '—'}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Dirección</span>
                        <strong>{selectedClient?.direccion ?? '—'}</strong>
                      </div>
                    </div>

                    <FormField
                      label="Observaciones"
                      htmlFor="observaciones"
                      hint="Opcional. Se guardará en el pedido."
                    >
                      <textarea
                        id="observaciones"
                        className="textarea"
                        value={observaciones}
                        onChange={(event) => setObservaciones(event.target.value)}
                        placeholder="Indicaciones de entrega, horario, referencia..."
                      />
                    </FormField>

                    <div className="warning-box">
                      <CircleDollarSign />
                      <div>
                        <strong>Registrar no significa cobrar ni facturar</strong>
                        <p>
                          Después de crear el pedido debes confirmarlo, registrar el pago,
                          confirmar el pago y recién entonces emitir la factura.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              <div className="row-between">
                <Button variant="secondary" onClick={goBack} disabled={step === 1}>
                  <ChevronLeft />
                  Atrás
                </Button>
                {step < 3 ? (
                  <Button variant="primary" onClick={goNext}>
                    Continuar
                    <ChevronRight />
                  </Button>
                ) : (
                  <Button
                    variant="success"
                    onClick={handleCreateOrder}
                    loading={creating}
                    disabled={!selectedClient || lines.length === 0}
                  >
                    <ShoppingCart />
                    Registrar pedido
                  </Button>
                )}
              </div>
            </div>

            <aside className="card sale-summary">
              <div className="card-header">
                <div>
                  <h3>Resumen del pedido</h3>
                  <p>{lines.length} presentación(es) seleccionada(s)</p>
                </div>
                <ShoppingCart size={18} color="#2563eb" />
              </div>
              <div className="card-body stack-sm">
                <div className="detail-item">
                  <span>Cliente</span>
                  <strong>{selectedClient ? fullName(selectedClient) : 'Sin seleccionar'}</strong>
                </div>

                {lines.length === 0 ? (
                  <EmptyState
                    icon={ShoppingCart}
                    title="Pedido vacío"
                    message="Selecciona productos y presentaciones para agregarlos."
                    compact
                  />
                ) : (
                  <div className="summary-lines">
                    {lines.map((line) => {
                      const stock =
                        inventarioPorPresentacion.get(line.id_presentacion)?.cantidad_actual ??
                        null
                      const insufficient = stock !== null && line.cantidad > Number(stock)
                      return (
                        <div className="summary-line" key={line.id_presentacion}>
                          <div>
                            <strong>{line.producto}</strong>
                            <span>
                              {line.nombre} · {formatMoney(line.precio_unitario)}
                            </span>
                            {insufficient && (
                              <span className="text-danger" style={{ fontWeight: 700 }}>
                                Stock disponible: {formatNumber(stock)}
                              </span>
                            )}
                            <div className="row" style={{ marginTop: 7, gap: 6 }}>
                              <div className="quantity-control">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuantity(line.id_presentacion, line.cantidad - 1)
                                  }
                                  disabled={line.cantidad <= 1}
                                  aria-label="Disminuir cantidad"
                                >
                                  <Minus />
                                </button>
                                <input
                                  type="number"
                                  min="1"
                                  value={line.cantidad}
                                  onChange={(event) =>
                                    handleQuantity(line.id_presentacion, event.target.value)
                                  }
                                  aria-label={`Cantidad de ${line.producto}`}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuantity(line.id_presentacion, line.cantidad + 1)
                                  }
                                  aria-label="Aumentar cantidad"
                                >
                                  <Plus />
                                </button>
                              </div>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                onClick={() => handleRemoveLine(line.id_presentacion)}
                                aria-label={`Quitar ${line.producto}`}
                              >
                                <Trash2 />
                              </button>
                            </div>
                          </div>
                          <span className="summary-line-total">
                            {formatMoney(line.precio_unitario * line.cantidad)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                <div className="summary-total">
                  <span>Total estimado</span>
                  <strong>{formatMoney(total)}</strong>
                </div>

                <div className="info-box" style={{ fontSize: '0.76rem' }}>
                  <ReceiptText />
                  <div>
                    <strong>Precio calculado por el backend</strong>
                    <p>
                      El monto final se recalcula al registrar el pedido usando el precio real de
                      cada presentación.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {tab === 'pedidos' && (
        <section className="card card-pad">
          <div className="table-toolbar">
            <SearchBar
              value={orderSearch}
              onChange={setOrderSearch}
              placeholder="Buscar por pedido, cliente o CI"
              ariaLabel="Buscar pedidos"
            />
            <FilterBar>
              <FormField label="Estado" htmlFor="orderStatus">
                <select
                  id="orderStatus"
                  className="select"
                  value={orderStatus}
                  onChange={(event) => setOrderStatus(event.target.value)}
                >
                  <option value="">Todos</option>
                  {ESTADOS_PEDIDO.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Desde" htmlFor="orderFrom">
                <input
                  id="orderFrom"
                  type="date"
                  className="input"
                  value={orderFrom}
                  onChange={(event) => setOrderFrom(event.target.value)}
                />
              </FormField>
              <FormField label="Hasta" htmlFor="orderTo">
                <input
                  id="orderTo"
                  type="date"
                  className="input"
                  value={orderTo}
                  onChange={(event) => setOrderTo(event.target.value)}
                />
              </FormField>
              {(orderSearch || orderStatus || orderFrom || orderTo) && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setOrderSearch('')
                    setOrderStatus('')
                    setOrderFrom('')
                    setOrderTo('')
                  }}
                >
                  Limpiar
                </Button>
              )}
            </FilterBar>
          </div>

          <DataTable
            columns={orderColumns}
            rows={ordersPage.items}
            keyField="id_pedido"
            emptyIcon={ClipboardList}
            emptyTitle="Sin pedidos"
            emptyMessage="Registra el primer pedido desde la pestaña Registrar pedido."
            onRowClick={(pedido) => setDetailOrder(pedido)}
            ariaLabel="Listado de pedidos"
            footer={
              <Pagination
                page={ordersPage.page}
                totalPages={ordersPage.totalPages}
                onChange={setOrderPage}
                total={ordersPage.total}
                pageSize={PAGINATION_SIZE}
              />
            }
          />
        </section>
      )}

      {tab === 'pagos' && (
        <section className="card card-pad">
          <div className="table-toolbar">
            <SearchBar
              value={paymentSearch}
              onChange={setPaymentSearch}
              placeholder="Buscar por pago, pedido o método"
              ariaLabel="Buscar pagos"
            />
            <FilterBar>
              <FormField label="Estado" htmlFor="paymentStatus">
                <select
                  id="paymentStatus"
                  className="select"
                  value={paymentStatus}
                  onChange={(event) => setPaymentStatus(event.target.value)}
                >
                  <option value="">Todos</option>
                  {ESTADOS_PAGO.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </FormField>
              {(paymentSearch || paymentStatus) && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setPaymentSearch('')
                    setPaymentStatus('')
                  }}
                >
                  Limpiar
                </Button>
              )}
            </FilterBar>
          </div>

          <DataTable
            columns={paymentColumns}
            rows={paymentsPage.items}
            keyField="id_pago"
            emptyIcon={Wallet}
            emptyTitle="Sin pagos registrados"
            emptyMessage="Los pagos de pedidos confirmados aparecerán aquí."
            ariaLabel="Listado de pagos"
            footer={
              <Pagination
                page={paymentsPage.page}
                totalPages={paymentsPage.totalPages}
                onChange={setPaymentPage}
                total={paymentsPage.total}
                pageSize={PAGINATION_SIZE}
              />
            }
          />
        </section>
      )}

      <Modal
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        title={detailOrder ? `Pedido #${detailOrder.id_pedido}` : ''}
        subtitle={detailOrder ? `Registrado el ${formatDateTime(detailOrder.fecha_pedido)}` : ''}
        size="lg"
        footer={
          detailOrder ? (
            <div className="row-between" style={{ width: '100%' }}>
              <Button variant="secondary" onClick={() => setDetailOrder(null)}>
                Cerrar
              </Button>
              <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
                {detailOrder.estado === 'PENDIENTE' && (
                  <>
                    <Button
                      variant="danger-soft"
                      size="sm"
                      onClick={() => askCancelOrder(detailOrder)}
                    >
                      <Ban />
                      Cancelar
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => askConfirmOrder(detailOrder)}
                    >
                      <BadgeCheck />
                      Confirmar pedido
                    </Button>
                  </>
                )}
                {detailOrder.estado === 'CONFIRMADO' && !detailPayment && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openPaymentModal(detailOrder)}
                  >
                    <Wallet />
                    Registrar pago
                  </Button>
                )}
                {detailPayment && (
                  <span className="badge badge-neutral badge-plain">
                    Pago: {detailPayment.estado}
                  </span>
                )}
                {!detailInvoice &&
                  detailPayment?.estado === 'PAGADO' &&
                  (detailOrder.estado === 'CONFIRMADO' || detailOrder.estado === 'ENTREGADO') && (
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => openInvoiceModal(detailOrder)}
                    >
                      <FileText />
                      Emitir factura
                    </Button>
                  )}
                {detailInvoice && (
                  <Link
                    to={`/admin/facturas/${detailInvoice.id_factura}`}
                    className="btn btn-sm btn-soft"
                  >
                    <ReceiptText />
                    Ver factura
                  </Link>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {detailOrder && (
          <div className="stack">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Cliente</span>
                <strong>{fullName(detailClient)}</strong>
              </div>
              <div className="detail-item">
                <span>Estado</span>
                <StatusBadge status={detailOrder.estado} />
              </div>
              <div className="detail-item">
                <span>Total</span>
                <strong>{formatMoney(detailOrder.total)}</strong>
              </div>
              <div className="detail-item">
                <span>Fecha</span>
                <strong>{formatDateTime(detailOrder.fecha_pedido)}</strong>
              </div>
              <div className="detail-item full">
                <span>Observaciones</span>
                <strong>{detailOrder.observaciones ?? 'Sin observaciones'}</strong>
              </div>
            </div>

            <div>
              <div className="section-title">
                <h2>Productos del pedido</h2>
                <span className="badge badge-neutral">
                  {safeArray(detailOrder.detalles).length} ítem(s)
                </span>
              </div>
              <div className="table-wrap">
                <table className="data-table" style={{ minWidth: 520 }}>
                  <thead>
                    <tr>
                      <th>Producto / presentación</th>
                      <th>Cantidad</th>
                      <th>Precio unitario</th>
                      <th style={{ textAlign: 'right' }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {safeArray(detailOrder.detalles).map((detalle) => {
                      const presentacion = presentacionPorId.get(detalle.id_presentacion)
                      const producto = presentacion
                        ? productoPorId.get(presentacion.id_producto)
                        : null
                      return (
                        <tr key={detalle.id_detalle_pedido}>
                          <td>
                            <span className="cell-title">
                              {producto?.nombre ?? 'Producto no disponible'}
                            </span>
                            <span className="cell-sub">
                              {presentacion?.nombre_presentacion ??
                                `Presentación #${detalle.id_presentacion}`}
                            </span>
                          </td>
                          <td>{formatNumber(detalle.cantidad)}</td>
                          <td>{formatMoney(detalle.precio_unitario)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>
                            {formatMoney(
                              Number(detalle.cantidad) * Number(detalle.precio_unitario),
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="detail-row" style={{ marginTop: 8 }}>
                <span>Total del pedido</span>
                <strong>{formatMoney(detailTotal)}</strong>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <span>Pago relacionado</span>
                <strong>
                  {detailPayment
                    ? `Pago #${detailPayment.id_pago} · ${detailPayment.metodo_pago}`
                    : 'Sin pago registrado'}
                </strong>
                {detailPayment && (
                  <div style={{ marginTop: 6 }}>
                    <StatusBadge status={detailPayment.estado} />
                  </div>
                )}
              </div>
              <div className="detail-item">
                <span>Factura relacionada</span>
                <strong>
                  {detailInvoice ? detailInvoice.numero_factura : 'Sin factura emitida'}
                </strong>
                {detailInvoice && (
                  <div style={{ marginTop: 6 }}>
                    <StatusBadge status={detailInvoice.estado} />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(paymentModal)}
        onClose={() => setPaymentModal(null)}
        title={paymentModal ? `Registrar pago del pedido #${paymentModal.id_pedido}` : ''}
        subtitle="El pago se crea en estado PENDIENTE y debe confirmarse después."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPaymentModal(null)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleRegisterPayment}
              loading={paymentSaving}
            >
              <Wallet />
              Registrar pago
            </Button>
          </>
        }
      >
        {paymentModal && (
          <form className="stack" onSubmit={handleRegisterPayment}>
            <div className="detail-grid">
              <div className="detail-item">
                <span>Pedido</span>
                <strong>#{paymentModal.id_pedido}</strong>
              </div>
              <div className="detail-item">
                <span>Monto</span>
                <strong>{formatMoney(paymentModal.total)}</strong>
              </div>
            </div>
            <FormField label="Método de pago" htmlFor="metodoPago" required>
              <select
                id="metodoPago"
                className="select"
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
              >
                {METODOS_PAGO.map((metodo) => (
                  <option key={metodo.value} value={metodo.value}>
                    {metodo.label}
                  </option>
                ))}
              </select>
            </FormField>
            <div className="info-box">
              <Wallet />
              <div>
                <strong>Un pago por pedido</strong>
                <p>
                  El backend solo permite un pago por pedido y exige que el pedido esté
                  CONFIRMADO.
                </p>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(invoiceModal)}
        onClose={() => setInvoiceModal(null)}
        title={invoiceModal ? `Emitir factura del pedido #${invoiceModal.id_pedido}` : ''}
        subtitle="El pedido debe estar confirmado y tener un pago confirmado."
        footer={
          <>
            <Button variant="secondary" onClick={() => setInvoiceModal(null)}>
              Cancelar
            </Button>
            <Button
              variant="success"
              onClick={handleEmitInvoice}
              loading={invoiceSaving}
            >
              <FileText />
              Emitir factura
            </Button>
          </>
        }
      >
        {invoiceModal && (
          <form className="stack" onSubmit={handleEmitInvoice}>
            <div className="detail-grid">
              <div className="detail-item">
                <span>Pedido</span>
                <strong>#{invoiceModal.id_pedido}</strong>
              </div>
              <div className="detail-item">
                <span>Monto</span>
                <strong>{formatMoney(invoiceModal.total)}</strong>
              </div>
            </div>
            <FormField label="Razón social" htmlFor="razonSocial" required>
              <input
                id="razonSocial"
                className="input"
                value={invoiceForm.razon_social}
                onChange={(event) =>
                  setInvoiceForm((current) => ({
                    ...current,
                    razon_social: event.target.value,
                  }))
                }
                placeholder="Nombre o razón social del cliente"
              />
            </FormField>
            <FormField
              label="NIT del cliente"
              htmlFor="nitCliente"
              hint="Opcional según el backend."
            >
              <input
                id="nitCliente"
                className="input"
                value={invoiceForm.nit_cliente}
                onChange={(event) =>
                  setInvoiceForm((current) => ({
                    ...current,
                    nit_cliente: event.target.value,
                  }))
                }
                placeholder="NIT o CI"
              />
            </FormField>
            <div className="warning-box">
              <ReceiptText />
              <div>
                <strong>La factura no se genera automáticamente</strong>
                <p>
                  Solo se emitirá si el pago está PAGADO y el pedido no tiene otra factura.
                </p>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={runConfirmedAction}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant ?? 'danger'}
        loading={actionLoading}
      />
    </div>
  )
}
