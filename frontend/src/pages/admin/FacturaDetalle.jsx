import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  Building2,
  CreditCard,
  Download,
  FileText,
  Printer,
  ReceiptText,
  ShoppingCart,
  UserRound,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import StatusBadge from '../../components/ui/StatusBadge'
import EmptyState from '../../components/ui/EmptyState'
import { BrandMark } from '../../components/layout/Brand'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useToast } from '../../context/ToastContext'
import { anularFactura, obtenerFactura } from '../../services/facturasService'
import { listarPedidos } from '../../services/pedidosService'
import { listarClientes } from '../../services/clientesService'
import { listarPresentaciones } from '../../services/presentacionesService'
import { listarProductos } from '../../services/productosService'
import { listarPagos } from '../../services/pagosService'
import { getErrorMessage } from '../../services/api'
import { descargarFacturaPdf } from '../../utils/invoicePdf'
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  fullName,
  safeArray,
} from '../../utils/format'

export default function FacturaDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [factura, pedidos, clientes, presentaciones, productos, pagos] =
        await Promise.all([
          obtenerFactura(id),
          listarPedidos(),
          listarClientes(),
          listarPresentaciones(),
          listarProductos(),
          listarPagos(),
        ])
      return {
        factura,
        pedidos: safeArray(pedidos),
        clientes: safeArray(clientes),
        presentaciones: safeArray(presentaciones),
        productos: safeArray(productos),
        pagos: safeArray(pagos),
      }
    },
    [id],
  )

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    document.title = data?.factura
      ? `${data.factura.numero_factura} | Lácteos Plus`
      : 'Detalle de factura | Lácteos Plus'
  }, [data])

  const factura = data?.factura ?? null
  const pedido = useMemo(
    () =>
      factura
        ? (data?.pedidos ?? []).find(
            (item) => item.id_pedido === factura.id_pedido,
          ) ?? null
        : null,
    [factura, data],
  )
  const cliente = useMemo(
    () =>
      pedido
        ? (data?.clientes ?? []).find(
            (item) => item.id_cliente === pedido.id_cliente,
          ) ?? null
        : null,
    [pedido, data],
  )
  const pago = useMemo(
    () =>
      pedido
        ? (data?.pagos ?? []).find(
            (item) => item.id_pedido === pedido.id_pedido,
          ) ?? null
        : null,
    [pedido, data],
  )

  const presentacionPorId = useMemo(
    () =>
      new Map(
        (data?.presentaciones ?? []).map((item) => [
          item.id_presentacion,
          item,
        ]),
      ),
    [data],
  )
  const productoPorId = useMemo(
    () =>
      new Map(
        (data?.productos ?? []).map((item) => [item.id_producto, item]),
      ),
    [data],
  )

  const lines = useMemo(
    () =>
      safeArray(pedido?.detalles).map((detalle) => {
        const presentacion = presentacionPorId.get(detalle.id_presentacion)
        const producto = presentacion
          ? productoPorId.get(presentacion.id_producto)
          : null
        return {
          ...detalle,
          producto: producto?.nombre ?? presentacion?.producto?.nombre ?? 'Producto',
          presentacion:
            presentacion?.nombre_presentacion ??
            `Presentación #${detalle.id_presentacion}`,
          contenido: presentacion?.contenido,
          unidad: presentacion?.unidad_medida,
        }
      }),
    [pedido, presentacionPorId, productoPorId],
  )

  const totalPedido = lines.reduce(
    (sum, line) =>
      sum + Number(line.cantidad || 0) * Number(line.precio_unitario || 0),
    0,
  )

  const handleDownload = () => {
    if (!factura) return
    try {
      descargarFacturaPdf({
        factura,
        pedido,
        cliente,
        detalles: lines,
        estadoPago: pago,
      })
      toast.success('PDF generado correctamente')
    } catch {
      toast.error('No se pudo generar el PDF de la factura')
    }
  }

  const handlePrint = () => window.print()

  const handleAnular = async () => {
    if (!factura) return
    setActionLoading(true)
    try {
      await anularFactura(factura.id_factura)
      setConfirmOpen(false)
      toast.success('Factura anulada correctamente')
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="Detalle de factura" subtitle="Cargando comprobante..." />
        <div className="card card-pad">
          <Loading message="Consultando factura, pedido y cliente..." />
        </div>
      </div>
    )
  }

  if (error || !factura) {
    return (
      <div className="page">
        <PageHeader
          title="Detalle de factura"
          subtitle="No se pudo cargar el comprobante solicitado."
        />
        <ErrorMessage
          message={error || 'La factura no existe o no está disponible.'}
          onRetry={reload}
        />
        <div>
          <Link to="/admin/facturas" className="btn btn-secondary">
            <ArrowLeft />
            Volver a facturas
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="no-print">
        <PageHeader
          title={`Factura ${factura.numero_factura}`}
          subtitle={`Emitida el ${formatDateTime(factura.fecha_emision)} · Pedido #${factura.id_pedido}`}
          breadcrumb={
            <>
              <Link to="/admin/facturas">Facturas</Link>
              <span>/</span>
              <span>{factura.numero_factura}</span>
            </>
          }
          actions={
            <>
              <Button variant="secondary" onClick={() => navigate('/admin/facturas')}>
                <ArrowLeft />
                Volver
              </Button>
              <Button variant="secondary" onClick={handlePrint}>
                <Printer />
                Imprimir
              </Button>
              <Button variant="primary" onClick={handleDownload}>
                <Download />
                Descargar PDF
              </Button>
              {factura.estado === 'EMITIDA' && (
                <Button variant="danger-soft" onClick={() => setConfirmOpen(true)}>
                  <Ban />
                  Anular factura
                </Button>
              )}
            </>
          }
        />
      </div>

      <div className="invoice-sheet">
        <div className="invoice-head">
          <div className="invoice-brand">
            <BrandMark />
            <div>
              <h2>Lácteos Plus</h2>
              <p>Agencia Distribuidora</p>
              <p>Sistema de gestión de inventario, ventas y distribución</p>
            </div>
          </div>
          <div className="invoice-title">
            <strong>Comprobante de venta</strong>
            <h3>FACTURA</h3>
            <p>{factura.numero_factura}</p>
            <div style={{ marginTop: 8 }}>
              <StatusBadge status={factura.estado} />
            </div>
          </div>
        </div>

        <div className="invoice-meta">
          <div className="invoice-meta-block">
            <span>Cliente / Razón social</span>
            <strong>{factura.razon_social}</strong>
            <p>{fullName(cliente)}</p>
            <p>
              {cliente?.ci ? `CI: ${cliente.ci}` : 'Sin CI registrado'}
              {cliente?.telefono ? ` · Tel: ${cliente.telefono}` : ''}
            </p>
            {cliente?.direccion && <p>{cliente.direccion}</p>}
          </div>
          <div className="invoice-meta-block">
            <span>Datos del comprobante</span>
            <strong>NIT / CI: {factura.nit_cliente || '—'}</strong>
            <p>Fecha de emisión: {formatDate(factura.fecha_emision)}</p>
            <p>Pedido origen: #{factura.id_pedido}</p>
            <p>
              Pago:{' '}
              {pago
                ? `${pago.metodo_pago} · ${pago.estado}`
                : 'Sin pago relacionado'}
            </p>
          </div>
        </div>

        {lines.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Pedido sin detalles disponibles"
            message="La factura existe, pero el pedido asociado no devolvió líneas de detalle."
            compact
          />
        ) : (
          <table className="invoice-table">
            <thead>
              <tr>
                <th>Producto / presentación</th>
                <th style={{ textAlign: 'right' }}>Cantidad</th>
                <th style={{ textAlign: 'right' }}>Precio unitario</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.id_detalle_pedido}>
                  <td>
                    <strong>{line.producto}</strong>
                    <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                      {line.presentacion}
                      {line.contenido
                        ? ` · ${Number(line.contenido)} ${line.unidad ?? ''}`
                        : ''}
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(line.cantidad)}</td>
                  <td style={{ textAlign: 'right' }}>
                    {formatMoney(line.precio_unitario)}
                  </td>
                  <td>
                    {formatMoney(
                      Number(line.cantidad) * Number(line.precio_unitario),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="invoice-totals">
          <div className="invoice-totals-box">
            <div className="invoice-total-row">
              <span>Subtotal del pedido</span>
              <span>{formatMoney(totalPedido)}</span>
            </div>
            <div className="invoice-total-row">
              <span>Total registrado en el pedido</span>
              <span>{formatMoney(pedido?.total ?? factura.monto_total)}</span>
            </div>
            <div className="invoice-grand-total">
              <span>Total facturado</span>
              <strong>{formatMoney(factura.monto_total)}</strong>
            </div>
          </div>
        </div>

        <div className="invoice-foot">
          Documento generado desde Lácteos Plus. El PDF se produce en el navegador
          porque el backend no almacena archivos PDF.
          {factura.estado === 'ANULADA' && (
            <div style={{ marginTop: 8, color: '#dc2626', fontWeight: 700 }}>
              FACTURA ANULADA
            </div>
          )}
        </div>
      </div>

      <section className="card card-pad no-print">
        <div className="section-title">
          <h2>Información relacionada</h2>
          <span className="badge badge-neutral">Datos reales del backend</span>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <span>Pedido</span>
            <strong>#{factura.id_pedido}</strong>
            {pedido && (
              <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--muted)' }}>
                {formatDateTime(pedido.fecha_pedido)} · <StatusBadge status={pedido.estado} />
              </p>
            )}
          </div>
          <div className="detail-item">
            <span>Cliente</span>
            <strong>{fullName(cliente)}</strong>
            <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--muted)' }}>
              {cliente ? `Cliente #${cliente.id_cliente}` : 'Sin datos del cliente'}
            </p>
          </div>
          <div className="detail-item">
            <span>Pago</span>
            <strong>
              {pago ? `${pago.metodo_pago} · ${formatMoney(pago.monto)}` : 'Sin pago'}
            </strong>
            {pago && (
              <p style={{ marginTop: 4 }}>
                <StatusBadge status={pago.estado} />
              </p>
            )}
          </div>
          <div className="detail-item">
            <span>Líneas del pedido</span>
            <strong>{lines.length}</strong>
            <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--muted)' }}>
              {formatNumber(
                lines.reduce((sum, line) => sum + Number(line.cantidad || 0), 0),
              )}{' '}
              unidad(es)
            </p>
          </div>
        </div>

        <div className="info-box" style={{ marginTop: 18 }}>
          <FileText />
          <div>
            <strong>Sobre la generación de PDF</strong>
            <p>
              El backend no genera ni almacena PDF. La descarga se construye en el
              navegador con jsPDF usando esta factura, su pedido, el cliente y las
              presentaciones reales.
            </p>
          </div>
        </div>

        <div className="detail-grid" style={{ marginTop: 14 }}>
          <div className="detail-item">
            <span>Accesos rápidos</span>
            <div className="row wrap" style={{ marginTop: 8 }}>
              <Link to="/admin/ventas" className="btn btn-sm btn-soft">
                <ShoppingCart />
                Ventas
              </Link>
              <Link to="/admin/clientes" className="btn btn-sm btn-secondary">
                <UserRound />
                Clientes
              </Link>
              <Link to="/admin/reportes" className="btn btn-sm btn-secondary">
                <ReceiptText />
                Reportes
              </Link>
            </div>
          </div>
          <div className="detail-item">
            <span>Empresa emisora</span>
            <strong className="row" style={{ gap: 6 }}>
              <Building2 size={15} />
              Lácteos Plus · Agencia Distribuidora
            </strong>
            <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--muted)' }}>
              Datos institucionales de la interfaz. El backend no expone una entidad
              de empresa emisora para facturación.
            </p>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleAnular}
        title="Anular factura"
        message={`La factura ${factura.numero_factura} pasará a estado ANULADA. No se elimina del historial y esta acción no se puede revertir desde el frontend.`}
        confirmLabel="Anular factura"
        variant="danger"
        loading={actionLoading}
      />

      <div className="no-print" style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '0.75rem' }}>
        <CreditCard size={13} style={{ display: 'inline', marginRight: 5 }} />
        Comprobante generado con datos del backend · Lácteos Plus
      </div>
    </div>
  )
}
