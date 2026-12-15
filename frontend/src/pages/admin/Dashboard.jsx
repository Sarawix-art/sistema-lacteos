import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Boxes,
  CircleAlert,
  ClipboardList,
  CreditCard,
  DollarSign,
  Package,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import {
  listarClientes,
} from '../../services/clientesService'
import { listarCompras } from '../../services/comprasService'
import { listarFacturas } from '../../services/facturasService'
import { listarInventario } from '../../services/inventarioService'
import { listarPagos } from '../../services/pagosService'
import { listarPedidos } from '../../services/pedidosService'
import { listarPresentaciones } from '../../services/presentacionesService'
import { listarProductos } from '../../services/productosService'
import {
  formatMoney,
  formatNumber,
  fullName,
  lastMonths,
  monthKey,
  safeArray,
} from '../../utils/format'

function sumBy(items, selector) {
  return items.reduce((total, item) => total + Number(selector(item) || 0), 0)
}

export default function Dashboard() {
  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [
        pedidos,
        compras,
        clientes,
        facturas,
        productos,
        presentaciones,
        inventario,
        pagos,
      ] = await Promise.all([
        listarPedidos(),
        listarCompras(),
        listarClientes(),
        listarFacturas(),
        listarProductos(),
        listarPresentaciones(),
        listarInventario(),
        listarPagos(),
      ])
      return {
        pedidos: safeArray(pedidos),
        compras: safeArray(compras),
        clientes: safeArray(clientes),
        facturas: safeArray(facturas),
        productos: safeArray(productos),
        presentaciones: safeArray(presentaciones),
        inventario: safeArray(inventario),
        pagos: safeArray(pagos),
      }
    },
    [],
  )

  if (loading) {
    return (
      <div className="page">
        <PageHeader
          title="Panel de control"
          subtitle="Cargando el resumen general de la operación..."
        />
        <div className="card card-pad">
          <Loading message="Consultando inventario, ventas y facturación..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Panel de control"
          subtitle="Resumen general de la operación de Lácteos Plus."
        />
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudo cargar el panel"
        />
      </div>
    )
  }

  const pedidos = data?.pedidos ?? []
  const compras = data?.compras ?? []
  const clientes = data?.clientes ?? []
  const facturas = data?.facturas ?? []
  const productos = data?.productos ?? []
  const presentaciones = data?.presentaciones ?? []
  const inventario = data?.inventario ?? []
  const pagos = data?.pagos ?? []

  const currentMonth = monthKey(new Date())
  const pedidosMes = pedidos.filter(
    (pedido) =>
      monthKey(pedido.fecha_pedido) === currentMonth && pedido.estado !== 'CANCELADO',
  )
  const comprasMes = compras.filter(
    (compra) =>
      monthKey(compra.fecha_compra) === currentMonth && compra.estado !== 'ANULADA',
  )
  const ventasMes = sumBy(pedidosMes, (pedido) => pedido.total)
  const comprasMesTotal = sumBy(comprasMes, (compra) => compra.total)
  const facturasEmitidas = facturas.filter((factura) => factura.estado === 'EMITIDA')
  const pagosPendientes = pagos.filter((pago) => pago.estado === 'PENDIENTE')
  const pedidosPendientes = pedidos.filter((pedido) => pedido.estado === 'PENDIENTE')
  const stockBajo = inventario.filter(
    (item) => Number(item.cantidad_actual) <= Number(item.stock_minimo),
  )
  const agotados = inventario.filter((item) => Number(item.cantidad_actual) === 0)
  const unidades = sumBy(inventario, (item) => item.cantidad_actual)
  const ticketPromedio = pedidosMes.length > 0 ? ventasMes / pedidosMes.length : 0

  const presentacionPorId = new Map(
    presentaciones.map((presentacion) => [presentacion.id_presentacion, presentacion]),
  )
  const productoPorId = new Map(productos.map((producto) => [producto.id_producto, producto]))
  const clientePorId = new Map(clientes.map((cliente) => [cliente.id_cliente, cliente]))

  const meses = lastMonths(6)
  const chartData = meses.map((mes) => {
    const ventas = pedidos
      .filter(
        (pedido) =>
          monthKey(pedido.fecha_pedido) === mes.key && pedido.estado !== 'CANCELADO',
      )
      .reduce((total, pedido) => total + Number(pedido.total || 0), 0)
    const comprasMesItem = compras
      .filter(
        (compra) =>
          monthKey(compra.fecha_compra) === mes.key && compra.estado !== 'ANULADA',
      )
      .reduce((total, compra) => total + Number(compra.total || 0), 0)
    return {
      mes: mes.label.replace('.', '').replace(/^./, (letter) => letter.toUpperCase()),
      Ventas: Number(ventas.toFixed(2)),
      Compras: Number(comprasMesItem.toFixed(2)),
    }
  })

  const productosVendidos = new Map()
  pedidos
    .filter((pedido) => pedido.estado !== 'CANCELADO')
    .forEach((pedido) => {
      safeArray(pedido.detalles).forEach((detalle) => {
        const presentacion = presentacionPorId.get(detalle.id_presentacion)
        if (!presentacion) return
        const producto = productoPorId.get(presentacion.id_producto)
        const key = presentacion.id_producto
        const current = productosVendidos.get(key) ?? {
          id: key,
          nombre: producto?.nombre ?? presentacion.producto?.nombre ?? 'Producto',
          presentacion: presentacion.nombre_presentacion,
          cantidad: 0,
          monto: 0,
        }
        current.cantidad += Number(detalle.cantidad || 0)
        current.monto +=
          Number(detalle.cantidad || 0) * Number(detalle.precio_unitario || 0)
        productosVendidos.set(key, current)
      })
    })

  const topProductos = [...productosVendidos.values()]
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 5)
  const topMax = topProductos[0]?.cantidad ?? 1

  const actividad = [
    ...pedidos.map((pedido) => ({
      id: `pedido-${pedido.id_pedido}`,
      tipo: 'Pedido',
      fecha: pedido.fecha_pedido,
      titulo: `Pedido #${pedido.id_pedido}`,
      detalle: fullName(clientePorId.get(pedido.id_cliente)),
      monto: pedido.total,
      icono: ShoppingCart,
      tone: pedido.estado === 'CANCELADO' ? 'red' : 'blue',
    })),
    ...compras.map((compra) => ({
      id: `compra-${compra.id_compra}`,
      tipo: 'Compra',
      fecha: compra.fecha_compra,
      titulo: `Compra #${compra.id_compra}`,
      detalle: `Empresa #${compra.id_empresa}`,
      monto: compra.total,
      icono: Truck,
      tone: compra.estado === 'ANULADA' ? 'red' : 'green',
    })),
    ...facturas.map((factura) => ({
      id: `factura-${factura.id_factura}`,
      tipo: 'Factura',
      fecha: factura.fecha_emision,
      titulo: factura.numero_factura,
      detalle: factura.razon_social,
      monto: factura.monto_total,
      icono: ReceiptText,
      tone: factura.estado === 'ANULADA' ? 'red' : 'amber',
    })),
  ]
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
    .slice(0, 6)

  return (
    <div className="page">
      <PageHeader
        title="Panel de control"
        subtitle="Resumen general de la operación de Lácteos Plus."
      />

      <section className="hero-panel">
        <div>
          <h2>Bienvenido a Lácteos Plus</h2>
          <p>
            Controla ventas, compras, inventario y facturación desde un único
            panel. Los indicadores se calculan con información real del sistema.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/admin/ventas" className="btn btn-primary">
            <ShoppingCart />
            Registrar venta
          </Link>
          <Link to="/admin/inventario" className="btn btn-secondary">
            <Boxes />
            Ver inventario
          </Link>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          icon={DollarSign}
          label="Ventas del mes"
          value={formatMoney(ventasMes)}
          hint={`${pedidosMes.length} pedido(s) no cancelado(s)`}
          tone="blue"
        />
        <StatCard
          icon={Truck}
          label="Compras del mes"
          value={formatMoney(comprasMesTotal)}
          hint={`${comprasMes.length} compra(s) no anulada(s)`}
          tone="green"
        />
        <StatCard
          icon={Users}
          label="Clientes registrados"
          value={formatNumber(clientes.length)}
          hint="Clientes con y sin cuenta de acceso"
          tone="violet"
        />
        <StatCard
          icon={ReceiptText}
          label="Facturas emitidas"
          value={formatNumber(facturasEmitidas.length)}
          hint={`${facturas.length} factura(s) en total`}
          tone="amber"
        />
      </section>

      <section className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Ventas y compras de los últimos 6 meses</h3>
              <p>Montos registrados por mes, excluyendo pedidos y compras anuladas.</p>
            </div>
            <span className="badge badge-blue">Últimos 6 meses</span>
          </div>
          <div className="card-body">
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="mes"
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) =>
                      value >= 1000 ? `${Math.round(value / 1000)}k` : value
                    }
                  />
                  <Tooltip
                    formatter={(value, name) => [formatMoney(value), name]}
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Ventas" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={34} />
                  <Bar dataKey="Compras" fill="#22c55e" radius={[5, 5, 0, 0]} maxBarSize={34} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-legend" style={{ marginTop: 10, justifyContent: 'center' }}>
              <span>
                <i className="legend-dot" style={{ background: '#2563eb' }} /> Ventas
              </span>
              <span>
                <i className="legend-dot" style={{ background: '#22c55e' }} /> Compras
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Productos más vendidos</h3>
              <p>Según unidades en pedidos no cancelados.</p>
            </div>
            <span className="badge badge-neutral">{productosVendidos.size} producto(s)</span>
          </div>
          <div className="card-body">
            {topProductos.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Todavía no hay ventas"
                message="Cuando se registren pedidos con productos, aparecerán aquí."
                compact
              />
            ) : (
              <div className="top-list">
                {topProductos.map((producto, index) => (
                  <div className="top-item" key={producto.id}>
                    <span className={`top-rank ${index === 0 ? 'first' : ''}`}>
                      {index + 1}
                    </span>
                    <div className="top-info">
                      <strong>{producto.nombre}</strong>
                      <span>{formatNumber(producto.cantidad)} unidades vendidas</span>
                      <div className="progress" style={{ marginTop: 6 }}>
                        <div
                          className="progress-bar"
                          style={{
                            width: `${Math.max(6, (producto.cantidad / topMax) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="top-info" style={{ textAlign: 'right' }}>
                      <strong>{formatMoney(producto.monto)}</strong>
                      <span>{producto.presentacion}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="dashboard-grid-equal">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Resumen de inventario</h3>
              <p>Estado de las presentaciones con registro de existencias.</p>
            </div>
            <Link to="/admin/inventario" className="btn btn-sm btn-soft">
              Ver todo
              <ArrowRight />
            </Link>
          </div>
          <div className="card-body">
            <div className="inventory-summary">
              <div className="inventory-row">
                <div className="inventory-row-label">
                  <span>Presentaciones con inventario</span>
                  <strong>{formatNumber(inventario.length)}</strong>
                </div>
                <div className="progress">
                  <div className="progress-bar" style={{ width: '100%' }} />
                </div>
              </div>
              <div className="inventory-row">
                <div className="inventory-row-label">
                  <span>Unidades disponibles</span>
                  <strong>{formatNumber(unidades)}</strong>
                </div>
                <div className="progress">
                  <div className="progress-bar green" style={{ width: '100%' }} />
                </div>
              </div>
              <div className="inventory-row">
                <div className="inventory-row-label">
                  <span>Stock bajo (≤ mínimo)</span>
                  <strong className="text-danger">{formatNumber(stockBajo.length)}</strong>
                </div>
                <div className="progress">
                  <div
                    className="progress-bar red"
                    style={{
                      width: `${inventario.length ? Math.max(4, (stockBajo.length / inventario.length) * 100) : 4}%`,
                    }}
                  />
                </div>
              </div>
              <div className="inventory-row">
                <div className="inventory-row-label">
                  <span>Presentaciones agotadas</span>
                  <strong className="text-danger">{formatNumber(agotados.length)}</strong>
                </div>
                <div className="progress">
                  <div
                    className="progress-bar amber"
                    style={{
                      width: `${inventario.length ? Math.max(4, (agotados.length / inventario.length) * 100) : 4}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Indicadores de rendimiento</h3>
              <p>Lecturas rápidas del estado operativo actual.</p>
            </div>
            <span className="badge badge-amber">Tiempo real</span>
          </div>
          <div className="card-body">
            <div className="metrics-grid">
              <div className="metric">
                <span>Ticket promedio</span>
                <strong>{formatMoney(ticketPromedio)}</strong>
                <small>Pedidos del mes</small>
              </div>
              <div className="metric">
                <span>Pedidos pendientes</span>
                <strong>{formatNumber(pedidosPendientes.length)}</strong>
                <small>Requieren confirmación</small>
              </div>
              <div className="metric">
                <span>Pagos pendientes</span>
                <strong>{formatNumber(pagosPendientes.length)}</strong>
                <small>Por confirmar o rechazar</small>
              </div>
              <div className="metric">
                <span>Stock bajo</span>
                <strong className="text-danger">{formatNumber(stockBajo.length)}</strong>
                <small>Presentaciones en mínimo</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3>Actividad reciente</h3>
            <p>Últimos pedidos, compras y facturas registrados.</p>
          </div>
          <span className="badge badge-neutral">Últimos movimientos</span>
        </div>
        <div className="card-body">
          {actividad.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Sin actividad registrada"
              message="Las operaciones nuevas aparecerán en esta sección."
              compact
            />
          ) : (
            <div className="activity-list">
              {actividad.map((item) => {
                const Icon = item.icono
                return (
                  <div className="activity-item" key={item.id}>
                    <span className={`activity-icon ${item.tone}`.trim()}>
                      <Icon />
                    </span>
                    <div className="activity-text">
                      <strong>{item.titulo}</strong>
                      <span>
                        {item.tipo} · {item.detalle}
                      </span>
                    </div>
                    <span className="activity-amount">{formatMoney(item.monto)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <section className="feature-grid">
        <Link to="/admin/ventas" className="feature-card">
          <span className="feature-card-icon">
            <TrendingUp />
          </span>
          <h3>Ventas y facturación</h3>
          <p>Registra pedidos, confirma stock, registra pagos y emite facturas.</p>
        </Link>
        <Link to="/admin/compras" className="feature-card">
          <span className="feature-card-icon">
            <Truck />
          </span>
          <h3>Compras</h3>
          <p>Registra compras a proveedores y recibe mercadería en inventario.</p>
        </Link>
        <Link to="/admin/reportes" className="feature-card">
          <span className="feature-card-icon">
            <ClipboardList />
          </span>
          <h3>Reportes</h3>
          <p>Analiza el comportamiento de ventas, compras e inventario.</p>
        </Link>
        <Link to="/admin/facturas" className="feature-card">
          <span className="feature-card-icon">
            <CreditCard />
          </span>
          <h3>Facturas</h3>
          <p>Consulta comprobantes, verifica estados y descarga el PDF.</p>
        </Link>
      </section>

      <div className="row wrap" style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
        <span className="row" style={{ gap: 6 }}>
          <ShoppingBag size={14} /> {productos.length} producto(s) activos
        </span>
        <span className="row" style={{ gap: 6 }}>
          <Wallet size={14} /> {presentaciones.length} presentación(es) activas
        </span>
        <span className="row" style={{ gap: 6 }}>
          <CircleAlert size={14} /> Datos calculados desde los endpoints reales del backend
        </span>
      </div>
    </div>
  )
}
