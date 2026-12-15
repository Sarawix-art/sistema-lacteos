import { useMemo, useState } from 'react'
import {
  BarChart3,
  Boxes,
  CalendarRange,
  Download,
  Package,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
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
import Tabs from '../../components/ui/Tabs'
import Button from '../../components/ui/Button'
import DataTable, { Pagination } from '../../components/ui/DataTable'
import FormField from '../../components/ui/FormField'
import StatusBadge from '../../components/ui/StatusBadge'
import StatCard from '../../components/ui/StatCard'
import EmptyState from '../../components/ui/EmptyState'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { listarPedidos } from '../../services/pedidosService'
import { listarCompras } from '../../services/comprasService'
import { listarClientes } from '../../services/clientesService'
import { listarProductos } from '../../services/productosService'
import { listarPresentaciones } from '../../services/presentacionesService'
import { listarInventario } from '../../services/inventarioService'
import { listarEmpresas } from '../../services/empresasService'
import { PAGINATION_SIZE } from '../../utils/constants'
import {
  downloadCsv,
  formatDate,
  formatMoney,
  formatNumber,
  fullName,
  isWithinRange,
  monthLabel,
  paginate,
  safeArray,
  startOfMonthInputDate,
  todayInputDate,
} from '../../utils/format'
import { descargarReportePdf } from '../../utils/reportPdf'

function buildMonthSeries(from, to) {
  const start = from ? new Date(`${from}T00:00:00`) : new Date()
  const end = to ? new Date(`${to}T00:00:00`) : new Date()
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return []
  const series = []
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1)
  const limit = new Date(end.getFullYear(), end.getMonth(), 1)
  let guard = 0
  while (cursor <= limit && guard < 24) {
    series.push({
      key: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
      label: monthLabel(cursor).replace('.', ''),
      date: new Date(cursor),
    })
    cursor.setMonth(cursor.getMonth() + 1)
    guard += 1
  }
  return series
}

function monthOf(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function sumBy(items, selector) {
  return items.reduce((total, item) => total + Number(selector(item) || 0), 0)
}

const TABS = [
  { key: 'ventas', label: 'Ventas', icon: TrendingUp },
  { key: 'compras', label: 'Compras', icon: Truck },
  { key: 'inventario', label: 'Inventario', icon: Boxes },
  { key: 'productos', label: 'Productos', icon: Package },
  { key: 'clientes', label: 'Clientes', icon: Users },
]

export default function Reportes() {
  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [pedidos, compras, clientes, productos, presentaciones, inventario, empresas] =
        await Promise.all([
          listarPedidos(),
          listarCompras(),
          listarClientes(),
          listarProductos(),
          listarPresentaciones(),
          listarInventario(),
          listarEmpresas(),
        ])
      return {
        pedidos: safeArray(pedidos),
        compras: safeArray(compras),
        clientes: safeArray(clientes),
        productos: safeArray(productos),
        presentaciones: safeArray(presentaciones),
        inventario: safeArray(inventario),
        empresas: safeArray(empresas),
      }
    },
    [],
  )

  const [tab, setTab] = useState('ventas')
  const [from, setFrom] = useState(() => {
    const date = new Date()
    return startOfMonthInputDate(new Date(date.getFullYear(), date.getMonth() - 5, 1))
  })
  const [to, setTo] = useState(todayInputDate)
  const [page, setPage] = useState(1)

  const pedidos = data?.pedidos ?? []
  const compras = data?.compras ?? []
  const clientes = data?.clientes ?? []
  const productos = data?.productos ?? []
  const presentaciones = data?.presentaciones ?? []
  const inventario = data?.inventario ?? []
  const empresas = data?.empresas ?? []

  const clientePorId = useMemo(
    () => new Map(clientes.map((cliente) => [cliente.id_cliente, cliente])),
    [clientes],
  )
  const empresaPorId = useMemo(
    () => new Map(empresas.map((empresa) => [empresa.id_empresa, empresa])),
    [empresas],
  )
  const presentacionPorId = useMemo(
    () =>
      new Map(
        presentaciones.map((presentacion) => [
          presentacion.id_presentacion,
          presentacion,
        ]),
      ),
    [presentaciones],
  )
  const productoPorId = useMemo(
    () => new Map(productos.map((producto) => [producto.id_producto, producto])),
    [productos],
  )

  const filteredPedidos = useMemo(
    () =>
      pedidos.filter(
        (pedido) =>
          pedido.estado !== 'CANCELADO' &&
          isWithinRange(pedido.fecha_pedido, from, to),
      ),
    [pedidos, from, to],
  )

  const filteredCompras = useMemo(
    () =>
      compras.filter(
        (compra) =>
          compra.estado !== 'ANULADA' &&
          isWithinRange(compra.fecha_compra, from, to),
      ),
    [compras, from, to],
  )

  const meses = useMemo(() => buildMonthSeries(from, to), [from, to])

  const ventasChart = useMemo(
    () =>
      meses.map((mes) => ({
        mes: mes.label,
        Ventas: Number(
          sumBy(
            filteredPedidos.filter(
              (pedido) => monthOf(pedido.fecha_pedido) === mes.key,
            ),
            (pedido) => pedido.total,
          ).toFixed(2),
        ),
      })),
    [meses, filteredPedidos],
  )

  const comprasChart = useMemo(
    () =>
      meses.map((mes) => ({
        mes: mes.label,
        Compras: Number(
          sumBy(
            filteredCompras.filter(
              (compra) => monthOf(compra.fecha_compra) === mes.key,
            ),
            (compra) => compra.total,
          ).toFixed(2),
        ),
      })),
    [meses, filteredCompras],
  )

  const totalVentas = sumBy(filteredPedidos, (pedido) => pedido.total)
  const totalCompras = sumBy(filteredCompras, (compra) => compra.total)

  const productReport = useMemo(() => {
    const map = new Map()
    filteredPedidos.forEach((pedido) => {
      safeArray(pedido.detalles).forEach((detalle) => {
        const presentacion = presentacionPorId.get(detalle.id_presentacion)
        if (!presentacion) return
        const producto = productoPorId.get(presentacion.id_producto)
        const key = presentacion.id_producto
        const current = map.get(key) ?? {
          id: key,
          nombre: producto?.nombre ?? presentacion.producto?.nombre ?? 'Producto',
          categoria: producto?.categoria ?? '—',
          unidades: 0,
          monto: 0,
          pedidos: new Set(),
        }
        current.unidades += Number(detalle.cantidad || 0)
        current.monto +=
          Number(detalle.cantidad || 0) * Number(detalle.precio_unitario || 0)
        current.pedidos.add(pedido.id_pedido)
        map.set(key, current)
      })
    })
    return [...map.values()]
      .map((item) => ({ ...item, pedidos: item.pedidos.size }))
      .sort((a, b) => b.monto - a.monto)
  }, [filteredPedidos, presentacionPorId, productoPorId])

  const productChart = productReport.slice(0, 7).map((item) => ({
    producto: item.nombre.length > 16 ? `${item.nombre.slice(0, 15)}…` : item.nombre,
    Unidades: item.unidades,
  }))

  const clientReport = useMemo(() => {
    const map = new Map()
    clientes.forEach((cliente) => {
      map.set(cliente.id_cliente, {
        ...cliente,
        pedidos: 0,
        total: 0,
        ultimo: null,
      })
    })
    filteredPedidos.forEach((pedido) => {
      const current = map.get(pedido.id_cliente)
      if (!current) return
      current.pedidos += 1
      current.total += Number(pedido.total || 0)
      if (
        !current.ultimo ||
        new Date(pedido.fecha_pedido) > new Date(current.ultimo)
      ) {
        current.ultimo = pedido.fecha_pedido
      }
    })
    return [...map.values()].sort((a, b) => b.total - a.total)
  }, [clientes, filteredPedidos])

  const clientChart = clientReport
    .filter((cliente) => cliente.total > 0)
    .slice(0, 7)
    .map((cliente) => ({
      cliente:
        fullName(cliente).length > 16
          ? `${fullName(cliente).slice(0, 15)}…`
          : fullName(cliente),
      Compras: Number(cliente.total.toFixed(2)),
    }))

  const inventoryReport = useMemo(
    () =>
      inventario
        .map((item) => ({
          ...item,
          producto: item.presentacion?.producto?.nombre ?? 'Producto',
          presentacion:
            item.presentacion?.nombre_presentacion ??
            `Presentación #${item.id_presentacion}`,
          valor:
            Number(item.cantidad_actual || 0) *
            Number(item.presentacion?.precio_venta || 0),
        }))
        .sort((a, b) => Number(b.cantidad_actual) - Number(a.cantidad_actual)),
    [inventario],
  )

  const inventoryChart = inventoryReport.slice(0, 8).map((item) => ({
    presentacion:
      item.presentacion.length > 14
        ? `${item.presentacion.slice(0, 13)}…`
        : item.presentacion,
    Existencias: Number(item.cantidad_actual),
  }))

  const setQuickRange = (months) => {
    const now = new Date()
    setFrom(startOfMonthInputDate(new Date(now.getFullYear(), now.getMonth() - months + 1, 1)))
    setTo(todayInputDate())
    setPage(1)
  }

  const handleTab = (next) => {
    setTab(next)
    setPage(1)
  }

  const exportCurrent = () => {
    if (tab === 'ventas') {
      downloadCsv(
        `reporte-ventas-${from || 'inicio'}-${to || 'hoy'}.csv`,
        ['Pedido', 'Fecha', 'Cliente', 'CI', 'Estado', 'Total'],
        filteredPedidos.map((pedido) => {
          const cliente = clientePorId.get(pedido.id_cliente)
          return [
            pedido.id_pedido,
            formatDate(pedido.fecha_pedido),
            fullName(cliente),
            cliente?.ci ?? '',
            pedido.estado,
            Number(pedido.total).toFixed(2),
          ]
        }),
      )
      return
    }
    if (tab === 'compras') {
      downloadCsv(
        `reporte-compras-${from || 'inicio'}-${to || 'hoy'}.csv`,
        ['Compra', 'Fecha', 'Proveedor', 'Estado', 'Total'],
        filteredCompras.map((compra) => [
          compra.id_compra,
          formatDate(compra.fecha_compra),
          empresaPorId.get(compra.id_empresa)?.nombre ?? `Empresa #${compra.id_empresa}`,
          compra.estado,
          Number(compra.total).toFixed(2),
        ]),
      )
      return
    }
    if (tab === 'inventario') {
      downloadCsv(
        'reporte-inventario.csv',
        ['Producto', 'Presentación', 'Existencia', 'Stock mínimo', 'Precio venta', 'Valor estimado'],
        inventoryReport.map((item) => [
          item.producto,
          item.presentacion,
          item.cantidad_actual,
          item.stock_minimo,
          Number(item.presentacion?.precio_venta ?? 0).toFixed(2),
          item.valor.toFixed(2),
        ]),
      )
      return
    }
    if (tab === 'productos') {
      downloadCsv(
        `reporte-productos-${from || 'inicio'}-${to || 'hoy'}.csv`,
        ['Producto', 'Categoría', 'Unidades vendidas', 'Monto vendido', 'Pedidos'],
        productReport.map((item) => [
          item.nombre,
          item.categoria,
          item.unidades,
          item.monto.toFixed(2),
          item.pedidos,
        ]),
      )
      return
    }
    downloadCsv(
      `reporte-clientes-${from || 'inicio'}-${to || 'hoy'}.csv`,
      ['Cliente', 'CI', 'Teléfono', 'Pedidos', 'Total comprado', 'Último pedido'],
      clientReport.map((cliente) => [
        fullName(cliente),
        cliente.ci ?? '',
        cliente.telefono ?? '',
        cliente.pedidos,
        cliente.total.toFixed(2),
        cliente.ultimo ? formatDate(cliente.ultimo) : '',
      ]),
    )
  }

  const exportPdfCurrent = () => {
    const resumen = [
      { etiqueta: 'Ventas del rango', valor: formatMoney(totalVentas) },
      { etiqueta: 'Compras del rango', valor: formatMoney(totalCompras) },
      {
        etiqueta: 'Ticket promedio',
        valor: formatMoney(
          filteredPedidos.length ? totalVentas / filteredPedidos.length : 0,
        ),
      },
      {
        etiqueta: 'Clientes con compras',
        valor: formatNumber(
          clientReport.filter((cliente) => cliente.pedidos > 0).length,
        ),
      },
    ]

    if (tab === 'ventas') {
      descargarReportePdf({
        titulo: 'Reporte de ventas',
        subtitulo: `Rango: ${from || 'inicio'} a ${to || 'hoy'} · Pedidos no cancelados`,
        resumen,
        columnas: [
          { titulo: 'Pedido', peso: 1 },
          { titulo: 'Fecha', peso: 1.3 },
          { titulo: 'Cliente', peso: 2.3 },
          { titulo: 'Estado', peso: 1.1 },
          { titulo: 'Total', peso: 1.1, alineacion: 'right' },
        ],
        filas: filteredPedidos.map((pedido) => {
          const cliente = clientePorId.get(pedido.id_cliente)
          return [
            `#${pedido.id_pedido}`,
            formatDate(pedido.fecha_pedido),
            fullName(cliente),
            pedido.estado,
            formatMoney(pedido.total),
          ]
        }),
      })
      return
    }

    if (tab === 'compras') {
      descargarReportePdf({
        titulo: 'Reporte de compras',
        subtitulo: `Rango: ${from || 'inicio'} a ${to || 'hoy'} · Compras no anuladas`,
        resumen,
        columnas: [
          { titulo: 'Compra', peso: 1 },
          { titulo: 'Fecha', peso: 1.3 },
          { titulo: 'Proveedor', peso: 2.3 },
          { titulo: 'Estado', peso: 1.1 },
          { titulo: 'Total', peso: 1.1, alineacion: 'right' },
        ],
        filas: filteredCompras.map((compra) => [
          `#${compra.id_compra}`,
          formatDate(compra.fecha_compra),
          empresaPorId.get(compra.id_empresa)?.nombre ??
            `Empresa #${compra.id_empresa}`,
          compra.estado,
          formatMoney(compra.total),
        ]),
      })
      return
    }

    if (tab === 'inventario') {
      descargarReportePdf({
        titulo: 'Reporte de inventario',
        subtitulo: 'Estado actual de existencias (no histórico)',
        resumen: [
          {
            etiqueta: 'Registros de inventario',
            valor: formatNumber(inventario.length),
          },
          {
            etiqueta: 'Unidades en existencia',
            valor: formatNumber(
              sumBy(inventoryReport, (item) => item.cantidad_actual),
            ),
          },
          {
            etiqueta: 'Valor estimado',
            valor: formatMoney(sumBy(inventoryReport, (item) => item.valor)),
          },
        ],
        columnas: [
          { titulo: 'Producto', peso: 2 },
          { titulo: 'Presentación', peso: 2.1 },
          { titulo: 'Existencia', peso: 1, alineacion: 'right' },
          { titulo: 'Stock mínimo', peso: 1, alineacion: 'right' },
          { titulo: 'Valor estimado', peso: 1.2, alineacion: 'right' },
        ],
        filas: inventoryReport.map((item) => [
          item.producto,
          item.presentacion,
          formatNumber(item.cantidad_actual),
          formatNumber(item.stock_minimo),
          formatMoney(item.valor),
        ]),
      })
      return
    }

    if (tab === 'productos') {
      descargarReportePdf({
        titulo: 'Reporte de productos',
        subtitulo: `Rango: ${from || 'inicio'} a ${to || 'hoy'} · Pedidos no cancelados`,
        resumen,
        columnas: [
          { titulo: 'Producto', peso: 2.4 },
          { titulo: 'Categoría', peso: 1.4 },
          { titulo: 'Unidades', peso: 1, alineacion: 'right' },
          { titulo: 'Pedidos', peso: 1, alineacion: 'right' },
          { titulo: 'Monto vendido', peso: 1.4, alineacion: 'right' },
        ],
        filas: productReport.map((item) => [
          item.nombre,
          item.categoria,
          formatNumber(item.unidades),
          formatNumber(item.pedidos),
          formatMoney(item.monto),
        ]),
      })
      return
    }

    descargarReportePdf({
      titulo: 'Reporte de clientes',
      subtitulo: `Rango: ${from || 'inicio'} a ${to || 'hoy'} · Pedidos no cancelados`,
      resumen,
      columnas: [
        { titulo: 'Cliente', peso: 2.2 },
        { titulo: 'CI', peso: 1.1 },
        { titulo: 'Pedidos', peso: 0.9, alineacion: 'right' },
        { titulo: 'Total comprado', peso: 1.4, alineacion: 'right' },
        { titulo: 'Último pedido', peso: 1.3 },
      ],
      filas: clientReport.map((cliente) => [
        fullName(cliente),
        cliente.ci ?? '—',
        formatNumber(cliente.pedidos),
        formatMoney(cliente.total),
        cliente.ultimo ? formatDate(cliente.ultimo) : 'Sin pedidos',
      ]),
    })
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="Reportes" subtitle="Cargando información para los reportes..." />
        <div className="card card-pad">
          <Loading message="Consultando ventas, compras, inventario y clientes..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Reportes"
          subtitle="Analiza la operación con datos reales del backend."
        />
        <ErrorMessage message={error} onRetry={reload} title="No se pudieron generar los reportes" />
      </div>
    )
  }

  const pedidosPage = paginate(filteredPedidos, page, PAGINATION_SIZE)
  const comprasPage = paginate(filteredCompras, page, PAGINATION_SIZE)
  const inventoryPage = paginate(inventoryReport, page, PAGINATION_SIZE)
  const productsPage = paginate(productReport, page, PAGINATION_SIZE)
  const clientsPage = paginate(clientReport, page, PAGINATION_SIZE)

  const renderTable = () => {
    if (tab === 'ventas') {
      return (
        <DataTable
          columns={[
            {
              key: 'pedido',
              header: 'Pedido',
              render: (pedido) => (
                <div>
                  <span className="cell-title">#{pedido.id_pedido}</span>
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
                    <span className="cell-sub">CI: {cliente?.ci ?? '—'}</span>
                  </div>
                )
              },
            },
            {
              key: 'estado',
              header: 'Estado',
              render: (pedido) => <StatusBadge status={pedido.estado} />,
            },
            {
              key: 'total',
              header: 'Total',
              render: (pedido) => <strong>{formatMoney(pedido.total)}</strong>,
            },
          ]}
          rows={pedidosPage.items}
          keyField="id_pedido"
          emptyIcon={ShoppingCart}
          emptyTitle="Sin ventas en el rango"
          emptyMessage="Ajusta las fechas para ver pedidos registrados."
          ariaLabel="Reporte de ventas"
          footer={
            <Pagination
              page={pedidosPage.page}
              totalPages={pedidosPage.totalPages}
              onChange={setPage}
              total={pedidosPage.total}
              pageSize={PAGINATION_SIZE}
            />
          }
        />
      )
    }

    if (tab === 'compras') {
      return (
        <DataTable
          columns={[
            {
              key: 'compra',
              header: 'Compra',
              render: (compra) => (
                <div>
                  <span className="cell-title">#{compra.id_compra}</span>
                  <span className="cell-sub">{formatDate(compra.fecha_compra)}</span>
                </div>
              ),
            },
            {
              key: 'proveedor',
              header: 'Proveedor',
              render: (compra) => (
                <div>
                  <span className="cell-title">
                    {empresaPorId.get(compra.id_empresa)?.nombre ??
                      `Empresa #${compra.id_empresa}`}
                  </span>
                  <span className="cell-sub">
                    {safeArray(compra.detalles).length} ítem(s)
                  </span>
                </div>
              ),
            },
            {
              key: 'estado',
              header: 'Estado',
              render: (compra) => <StatusBadge status={compra.estado} />,
            },
            {
              key: 'total',
              header: 'Total',
              render: (compra) => <strong>{formatMoney(compra.total)}</strong>,
            },
          ]}
          rows={comprasPage.items}
          keyField="id_compra"
          emptyIcon={Truck}
          emptyTitle="Sin compras en el rango"
          emptyMessage="Ajusta las fechas para ver compras registradas."
          ariaLabel="Reporte de compras"
          footer={
            <Pagination
              page={comprasPage.page}
              totalPages={comprasPage.totalPages}
              onChange={setPage}
              total={comprasPage.total}
              pageSize={PAGINATION_SIZE}
            />
          }
        />
      )
    }

    if (tab === 'inventario') {
      return (
        <DataTable
          columns={[
            {
              key: 'presentacion',
              header: 'Producto / presentación',
              render: (item) => (
                <div>
                  <span className="cell-title">{item.producto}</span>
                  <span className="cell-sub">{item.presentacion}</span>
                </div>
              ),
            },
            {
              key: 'cantidad_actual',
              header: 'Existencia',
              render: (item) => formatNumber(item.cantidad_actual),
            },
            {
              key: 'stock_minimo',
              header: 'Stock mínimo',
              render: (item) => formatNumber(item.stock_minimo),
            },
            {
              key: 'valor',
              header: 'Valor estimado',
              render: (item) => <strong>{formatMoney(item.valor)}</strong>,
            },
            {
              key: 'unidad',
              header: 'Unidad',
              render: (item) => item.presentacion?.unidad_medida ?? '—',
            },
          ]}
          rows={inventoryPage.items}
          keyField="id_inventario"
          emptyIcon={Boxes}
          emptyTitle="Sin registros de inventario"
          emptyMessage="Crea registros de inventario o recibe compras para ver existencias."
          ariaLabel="Reporte de inventario"
          footer={
            <Pagination
              page={inventoryPage.page}
              totalPages={inventoryPage.totalPages}
              onChange={setPage}
              total={inventoryPage.total}
              pageSize={PAGINATION_SIZE}
            />
          }
        />
      )
    }

    if (tab === 'productos') {
      return (
        <DataTable
          columns={[
            {
              key: 'producto',
              header: 'Producto',
              render: (item) => (
                <div>
                  <span className="cell-title">{item.nombre}</span>
                  <span className="cell-sub">{item.categoria}</span>
                </div>
              ),
            },
            {
              key: 'unidades',
              header: 'Unidades vendidas',
              render: (item) => formatNumber(item.unidades),
            },
            {
              key: 'pedidos',
              header: 'Pedidos',
              render: (item) => formatNumber(item.pedidos),
            },
            {
              key: 'monto',
              header: 'Monto vendido',
              render: (item) => <strong>{formatMoney(item.monto)}</strong>,
            },
          ]}
          rows={productsPage.items}
          keyField="id"
          emptyIcon={Package}
          emptyTitle="Sin ventas de productos en el rango"
          emptyMessage="Cuando se registren pedidos, aquí aparecerá el rendimiento por producto."
          ariaLabel="Reporte de productos"
          footer={
            <Pagination
              page={productsPage.page}
              totalPages={productsPage.totalPages}
              onChange={setPage}
              total={productsPage.total}
              pageSize={PAGINATION_SIZE}
            />
          }
        />
      )
    }

    return (
      <DataTable
        columns={[
          {
            key: 'cliente',
            header: 'Cliente',
            render: (cliente) => (
              <div>
                <span className="cell-title">{fullName(cliente)}</span>
                <span className="cell-sub">CI: {cliente.ci ?? '—'}</span>
              </div>
            ),
          },
          {
            key: 'pedidos',
            header: 'Pedidos',
            render: (cliente) => formatNumber(cliente.pedidos),
          },
          {
            key: 'ultimo',
            header: 'Último pedido',
            render: (cliente) =>
              cliente.ultimo ? formatDate(cliente.ultimo) : 'Sin pedidos',
          },
          {
            key: 'total',
            header: 'Total comprado',
            render: (cliente) => <strong>{formatMoney(cliente.total)}</strong>,
          },
        ]}
        rows={clientsPage.items}
        keyField="id_cliente"
        emptyIcon={Users}
        emptyTitle="Sin clientes"
        emptyMessage="Registra clientes y pedidos para ver este reporte."
        ariaLabel="Reporte de clientes"
        footer={
          <Pagination
            page={clientsPage.page}
            totalPages={clientsPage.totalPages}
            onChange={setPage}
            total={clientsPage.total}
            pageSize={PAGINATION_SIZE}
          />
        }
      />
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Reportes"
        subtitle="Reportes calculados en el frontend a partir de los listados reales del backend. No existen endpoints de estadísticas en el servidor."
        actions={
          <>
            <Button variant="secondary" onClick={exportPdfCurrent}>
              <Download />
              Exportar PDF
            </Button>
            <Button variant="primary" onClick={exportCurrent}>
              <Download />
              Exportar CSV
            </Button>
          </>
        }
      />

      <section className="card card-pad">
        <div className="row-between wrap">
          <div className="row wrap" style={{ gap: 8 }}>
            <span className="badge badge-neutral badge-plain">
              <CalendarRange size={13} style={{ marginRight: 4 }} />
              Rango de análisis
            </span>
            <Button variant="secondary" size="sm" onClick={() => setQuickRange(1)}>
              Este mes
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setQuickRange(3)}>
              Últimos 3 meses
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setQuickRange(6)}>
              Últimos 6 meses
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFrom('')
                setTo('')
                setPage(1)
              }}
            >
              Todo el histórico
            </Button>
          </div>
          <div className="filter-bar">
            <FormField label="Desde" htmlFor="reportFrom">
              <input
                id="reportFrom"
                type="date"
                className="input"
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value)
                  setPage(1)
                }}
              />
            </FormField>
            <FormField label="Hasta" htmlFor="reportTo">
              <input
                id="reportTo"
                type="date"
                className="input"
                value={to}
                onChange={(event) => {
                  setTo(event.target.value)
                  setPage(1)
                }}
              />
            </FormField>
          </div>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          icon={TrendingUp}
          label="Ventas del rango"
          value={formatMoney(totalVentas)}
          hint={`${filteredPedidos.length} pedido(s) no cancelado(s)`}
          tone="blue"
        />
        <StatCard
          icon={Truck}
          label="Compras del rango"
          value={formatMoney(totalCompras)}
          hint={`${filteredCompras.length} compra(s) no anulada(s)`}
          tone="green"
        />
        <StatCard
          icon={ShoppingCart}
          label="Ticket promedio"
          value={formatMoney(
            filteredPedidos.length ? totalVentas / filteredPedidos.length : 0,
          )}
          hint="Ventas del rango entre pedidos"
          tone="violet"
        />
        <StatCard
          icon={Users}
          label="Clientes con compras"
          value={formatNumber(
            clientReport.filter((cliente) => cliente.pedidos > 0).length,
          )}
          hint={`${clientReport.length} cliente(s) registrados`}
          tone="amber"
        />
      </section>

      <Tabs tabs={TABS} active={tab} onChange={handleTab} ariaLabel="Reportes disponibles" />

      {tab === 'ventas' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h3>Evolución de ventas</h3>
              <p>Montos por mes, excluyendo pedidos cancelados.</p>
            </div>
            <span className="badge badge-blue">Total {formatMoney(totalVentas)}</span>
          </div>
          <div className="card-body">
            {ventasChart.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="Sin rango de fechas"
                message="Selecciona un rango válido para ver la evolución."
                compact
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ventasChart} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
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
                      formatter={(value) => [formatMoney(value), 'Ventas']}
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="Ventas" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div style={{ marginTop: 18 }}>{renderTable()}</div>
          </div>
        </section>
      )}

      {tab === 'compras' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h3>Evolución de compras</h3>
              <p>Montos por mes, excluyendo compras anuladas.</p>
            </div>
            <span className="badge badge-green">Total {formatMoney(totalCompras)}</span>
          </div>
          <div className="card-body">
            {comprasChart.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="Sin rango de fechas"
                message="Selecciona un rango válido para ver la evolución."
                compact
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comprasChart} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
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
                      formatter={(value) => [formatMoney(value), 'Compras']}
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="Compras" fill="#22c55e" radius={[5, 5, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div style={{ marginTop: 18 }}>{renderTable()}</div>
          </div>
        </section>
      )}

      {tab === 'inventario' && (
        <>
          <section className="card">
            <div className="card-header">
              <div>
                <h3>Existencias por presentación</h3>
                <p>El inventario es un estado actual; no se filtra por fecha.</p>
              </div>
              <span className="badge badge-neutral">
                {formatNumber(inventario.length)} registro(s)
              </span>
            </div>
            <div className="card-body">
              {inventoryChart.length === 0 ? (
                <EmptyState
                  icon={Boxes}
                  title="Sin inventario registrado"
                  message="Crea registros de inventario o recibe compras."
                  compact
                />
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventoryChart} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="presentacion"
                        tick={{ fill: '#64748b', fontSize: 10 }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                        interval={0}
                        angle={-18}
                        textAnchor="end"
                        height={56}
                      />
                      <YAxis
                        tick={{ fill: '#64748b', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value) => [formatNumber(value), 'Existencias']}
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #e2e8f0',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="Existencias" fill="#0e7490" radius={[5, 5, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div style={{ marginTop: 18 }}>{renderTable()}</div>
            </div>
          </section>
        </>
      )}

      {tab === 'productos' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h3>Productos más vendidos en el rango</h3>
              <p>Unidades y monto según los pedidos no cancelados.</p>
            </div>
            <span className="badge badge-violet">
              {formatNumber(productReport.length)} producto(s)
            </span>
          </div>
          <div className="card-body">
            {productChart.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Sin ventas de productos"
                message="Ajusta las fechas o registra pedidos para ver el reporte."
                compact
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={productChart}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="producto"
                      width={110}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [formatNumber(value), 'Unidades']}
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="Unidades" fill="#6d28d9" radius={[0, 5, 5, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div style={{ marginTop: 18 }}>{renderTable()}</div>
          </div>
        </section>
      )}

      {tab === 'clientes' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h3>Clientes por volumen de compra</h3>
              <p>Pedidos no cancelados dentro del rango seleccionado.</p>
            </div>
            <span className="badge badge-amber">
              {formatNumber(clientChart.length)} con compras
            </span>
          </div>
          <div className="card-body">
            {clientChart.length === 0 ? (
              <EmptyState
                icon={Users}
                title="Sin compras de clientes"
                message="Ajusta las fechas o registra pedidos para ver el reporte."
                compact
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={clientChart}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value) =>
                        value >= 1000 ? `${Math.round(value / 1000)}k` : value
                      }
                    />
                    <YAxis
                      type="category"
                      dataKey="cliente"
                      width={110}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [formatMoney(value), 'Compras']}
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="Compras" fill="#b45309" radius={[0, 5, 5, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div style={{ marginTop: 18 }}>{renderTable()}</div>
          </div>
        </section>
      )}

      <div className="info-box">
        <BarChart3 />
        <div>
          <strong>Reportes calculados en el cliente</strong>
          <p>
            El backend no expone endpoints de reportes ni agregaciones. Estas cifras se
            obtienen de los listados reales y se recalculan al cambiar el rango de fechas.
            Puedes exportarlas a CSV o PDF; el PDF se genera en el navegador con jsPDF y
            respeta el rango y la pestaña activa. El inventario corresponde al estado
            actual, no a un histórico.
          </p>
        </div>
      </div>
    </div>
  )
}
