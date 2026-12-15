import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  Ban,
  CheckCircle2,
  ClipboardList,
  Eye,
  PackageCheck,
  Plus,
  Trash2,
  Truck,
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
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useToast } from '../../context/ToastContext'
import {
  anularCompra,
  crearCompra,
  listarCompras,
  recibirCompra,
} from '../../services/comprasService'
import { listarEmpresas } from '../../services/empresasService'
import { listarAgencias } from '../../services/agenciasService'
import { listarPresentaciones } from '../../services/presentacionesService'
import { listarProductos } from '../../services/productosService'
import { getErrorMessage } from '../../services/api'
import { ESTADOS_COMPRA, PAGINATION_SIZE } from '../../utils/constants'
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  isWithinRange,
  paginate,
  safeArray,
} from '../../utils/format'

let lineCounter = 0

function newLine() {
  lineCounter += 1
  return {
    uid: `line-${lineCounter}`,
    id_presentacion: '',
    cantidad: 1,
    costo_unitario: '',
  }
}

export default function Compras() {
  const toast = useToast()
  const [tab, setTab] = useState('listado')

  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [compras, empresas, agencias, presentaciones, productos] =
        await Promise.all([
          listarCompras(),
          listarEmpresas(),
          listarAgencias(),
          listarPresentaciones(),
          listarProductos(),
        ])
      return {
        compras: safeArray(compras),
        empresas: safeArray(empresas),
        agencias: safeArray(agencias),
        presentaciones: safeArray(presentaciones),
        productos: safeArray(productos),
      }
    },
    [],
  )

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)

  const [form, setForm] = useState({
    id_empresa: '',
    id_agencia: '',
    observaciones: '',
    lineas: [newLine()],
  })
  const [saving, setSaving] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const debouncedSearch = useDebouncedValue(search, 250)

  const compras = data?.compras ?? []
  const empresas = data?.empresas ?? []
  const agencias = data?.agencias ?? []
  const presentaciones = data?.presentaciones ?? []
  const productos = data?.productos ?? []

  const empresaPorId = useMemo(
    () => new Map(empresas.map((empresa) => [empresa.id_empresa, empresa])),
    [empresas],
  )
  const agenciaPorId = useMemo(
    () => new Map(agencias.map((agencia) => [agencia.id_agencia, agencia])),
    [agencias],
  )
  const presentacionPorId = useMemo(
    () => new Map(
      presentaciones.map((presentacion) => [presentacion.id_presentacion, presentacion]),
    ),
    [presentaciones],
  )
  const productoPorId = useMemo(
    () => new Map(productos.map((producto) => [producto.id_producto, producto])),
    [productos],
  )

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status, from, to])

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return compras.filter((compra) => {
      const empresa = empresaPorId.get(compra.id_empresa)
      const matchesTerm =
        !term ||
        String(compra.id_compra).includes(term) ||
        (empresa?.nombre ?? '').toLowerCase().includes(term) ||
        (compra.observaciones ?? '').toLowerCase().includes(term)
      const matchesStatus = !status || compra.estado === status
      const matchesDate = isWithinRange(compra.fecha_compra, from, to)
      return matchesTerm && matchesStatus && matchesDate
    })
  }, [compras, empresaPorId, debouncedSearch, status, from, to])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)

  const formTotal = form.lineas.reduce((sum, line) => {
    const quantity = Number(line.cantidad) || 0
    const cost = Number(line.costo_unitario) || 0
    return sum + quantity * cost
  }, 0)

  const resetForm = () => {
    setForm({
      id_empresa: '',
      id_agencia: '',
      observaciones: '',
      lineas: [newLine()],
    })
  }

  const updateLine = (uid, patch) => {
    setForm((current) => ({
      ...current,
      lineas: current.lineas.map((line) =>
        line.uid === uid ? { ...line, ...patch } : line,
      ),
    }))
  }

  const removeLine = (uid) => {
    setForm((current) => ({
      ...current,
      lineas:
        current.lineas.length > 1
          ? current.lineas.filter((line) => line.uid !== uid)
          : current.lineas,
    }))
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    if (!form.id_empresa) {
      toast.warning('Selecciona la empresa proveedora')
      return
    }
    const validLines = form.lineas.filter(
      (line) =>
        line.id_presentacion &&
        Number(line.cantidad) > 0 &&
        Number(line.costo_unitario) >= 0 &&
        line.costo_unitario !== '',
    )
    if (validLines.length !== form.lineas.length || validLines.length === 0) {
      toast.warning('Completa presentación, cantidad y costo en todas las líneas')
      return
    }
    setSaving(true)
    try {
      const compra = await crearCompra({
        id_empresa: Number(form.id_empresa),
        id_agencia: form.id_agencia ? Number(form.id_agencia) : null,
        observaciones: form.observaciones.trim() || undefined,
        detalles: validLines.map((line) => ({
          id_presentacion: Number(line.id_presentacion),
          cantidad: Number(line.cantidad),
          costo_unitario: Number(line.costo_unitario),
        })),
      })
      toast.success(
        `Compra #${compra.id_compra} registrada como PENDIENTE. Recíbela para sumar inventario.`,
        'Compra registrada',
      )
      resetForm()
      setTab('listado')
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setSaving(false)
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

  const askReceive = (compra) => {
    setConfirmState({
      title: `Recibir compra #${compra.id_compra}`,
      message:
        'Al recibir la compra se incrementará el inventario de las presentaciones incluidas. Solo es posible desde estado PENDIENTE.',
      confirmLabel: 'Recibir compra',
      variant: 'success',
      run: async () => {
        await recibirCompra(compra.id_compra)
        setDetail(null)
        toast.success(`Compra #${compra.id_compra} recibida y sumada al inventario`)
        await reload({ silent: true })
      },
    })
  }

  const askCancel = (compra) => {
    setConfirmState({
      title: `Anular compra #${compra.id_compra}`,
      message:
        'La compra pasará a estado ANULADA y no podrá recibirse. Solo se permite desde PENDIENTE.',
      confirmLabel: 'Anular compra',
      variant: 'danger',
      run: async () => {
        await anularCompra(compra.id_compra)
        setDetail(null)
        toast.success(`Compra #${compra.id_compra} anulada`)
        await reload({ silent: true })
      },
    })
  }

  const columns = [
    {
      key: 'compra',
      header: 'Compra',
      render: (compra) => (
        <div>
          <span className="cell-title">Compra #{compra.id_compra}</span>
          <span className="cell-sub">{formatDate(compra.fecha_compra)}</span>
        </div>
      ),
    },
    {
      key: 'empresa',
      header: 'Proveedor',
      render: (compra) => (
        <div>
          <span className="cell-title">
            {empresaPorId.get(compra.id_empresa)?.nombre ?? `Empresa #${compra.id_empresa}`}
          </span>
          <span className="cell-sub">
            {compra.id_agencia
              ? `Agencia: ${agenciaPorId.get(compra.id_agencia)?.nombre ?? compra.id_agencia}`
              : 'Sin agencia'}
          </span>
        </div>
      ),
    },
    {
      key: 'detalles',
      header: 'Ítems',
      render: (compra) => (
        <span className="badge badge-neutral">{safeArray(compra.detalles).length}</span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      render: (compra) => <strong>{formatMoney(compra.total)}</strong>,
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (compra) => <StatusBadge status={compra.estado} />,
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (compra) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-sm btn-soft"
            onClick={(event) => {
              event.stopPropagation()
              setDetail(compra)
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
        <PageHeader title="Compras" subtitle="Cargando compras y proveedores..." />
        <div className="card card-pad">
          <Loading message="Consultando compras y catálogo..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader title="Compras" subtitle="Registra compras y recibe mercadería." />
        <ErrorMessage message={error} onRetry={reload} />
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Compras"
        subtitle="Registra compras a empresas proveedoras y recibe la mercadería en inventario."
        actions={
          <Tabs
            active={tab}
            onChange={setTab}
            ariaLabel="Secciones de compras"
            tabs={[
              { key: 'listado', label: 'Listado', icon: ClipboardList },
              { key: 'registrar', label: 'Registrar compra', icon: Plus },
            ]}
          />
        }
      />

      {tab === 'listado' && (
        <section className="card card-pad">
          <div className="table-toolbar">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Buscar por compra, proveedor u observación"
              ariaLabel="Buscar compras"
            />
            <FilterBar>
              <FormField label="Estado" htmlFor="compraStatus">
                <select
                  id="compraStatus"
                  className="select"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">Todos</option>
                  {ESTADOS_COMPRA.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Desde" htmlFor="compraFrom">
                <input
                  id="compraFrom"
                  type="date"
                  className="input"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </FormField>
              <FormField label="Hasta" htmlFor="compraTo">
                <input
                  id="compraTo"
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
            keyField="id_compra"
            emptyIcon={Truck}
            emptyTitle="Sin compras registradas"
            emptyMessage="Registra la primera compra desde la pestaña Registrar compra."
            onRowClick={setDetail}
            ariaLabel="Listado de compras"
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
      )}

      {tab === 'registrar' && (
        <form className="stack" onSubmit={handleCreate}>
          <section className="card">
            <div className="card-header">
              <div>
                <h3>Datos de la compra</h3>
                <p>La empresa proveedora es obligatoria. La agencia es opcional.</p>
              </div>
              <Truck size={18} color="#2563eb" />
            </div>
            <div className="card-body form-grid">
              <FormField label="Empresa proveedora" htmlFor="idEmpresa" required>
                <select
                  id="idEmpresa"
                  className="select"
                  value={form.id_empresa}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, id_empresa: event.target.value }))
                  }
                >
                  <option value="">Selecciona una empresa</option>
                  {empresas.map((empresa) => (
                    <option key={empresa.id_empresa} value={empresa.id_empresa}>
                      {empresa.nombre} · NIT {empresa.nit ?? '—'}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Agencia" htmlFor="idAgencia" hint="Opcional">
                <select
                  id="idAgencia"
                  className="select"
                  value={form.id_agencia}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, id_agencia: event.target.value }))
                  }
                >
                  <option value="">Sin agencia</option>
                  {agencias.map((agencia) => (
                    <option key={agencia.id_agencia} value={agencia.id_agencia}>
                      {agencia.nombre}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Observaciones"
                htmlFor="compraObs"
                className="field-full"
                hint="Opcional."
              >
                <textarea
                  id="compraObs"
                  className="textarea"
                  value={form.observaciones}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      observaciones: event.target.value,
                    }))
                  }
                  placeholder="Número de lote, condiciones de pago, referencias..."
                />
              </FormField>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h3>Detalle de productos</h3>
                <p>Selecciona presentaciones, cantidad y costo unitario real.</p>
              </div>
              <span className="badge badge-blue">{form.lineas.length} línea(s)</span>
            </div>
            <div className="card-body stack">
              {form.lineas.map((line, index) => {
                const presentacion = presentacionPorId.get(Number(line.id_presentacion))
                const producto = presentacion
                  ? productoPorId.get(presentacion.id_producto)
                  : null
                return (
                  <div
                    key={line.uid}
                    className="form-section"
                    style={{ padding: 14, background: 'var(--surface-alt)' }}
                  >
                    <div className="row-between" style={{ marginBottom: 10 }}>
                      <span className="badge badge-neutral">Línea {index + 1}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => removeLine(line.uid)}
                        disabled={form.lineas.length === 1}
                        aria-label="Quitar línea"
                      >
                        <Trash2 />
                      </button>
                    </div>
                    <div className="form-grid-3">
                      <FormField label="Presentación" htmlFor={`presentacion-${line.uid}`} required>
                        <select
                          id={`presentacion-${line.uid}`}
                          className="select"
                          value={line.id_presentacion}
                          onChange={(event) =>
                            updateLine(line.uid, { id_presentacion: event.target.value })
                          }
                        >
                          <option value="">Selecciona una presentación</option>
                          {presentaciones.map((item) => (
                            <option key={item.id_presentacion} value={item.id_presentacion}>
                              {item.producto?.nombre ?? productoPorId.get(item.id_producto)?.nombre ?? 'Producto'} ·{' '}
                              {item.nombre_presentacion} · {formatMoney(item.precio_venta)}
                            </option>
                          ))}
                        </select>
                      </FormField>
                      <FormField label="Cantidad" htmlFor={`cantidad-${line.uid}`} required>
                        <input
                          id={`cantidad-${line.uid}`}
                          type="number"
                          min="1"
                          step="1"
                          className="input"
                          value={line.cantidad}
                          onChange={(event) =>
                            updateLine(line.uid, { cantidad: event.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Costo unitario" htmlFor={`costo-${line.uid}`} required>
                        <input
                          id={`costo-${line.uid}`}
                          type="number"
                          min="0"
                          step="0.01"
                          className="input"
                          value={line.costo_unitario}
                          onChange={(event) =>
                            updateLine(line.uid, { costo_unitario: event.target.value })
                          }
                          placeholder="0.00"
                        />
                      </FormField>
                    </div>
                    {presentacion && (
                      <div className="detail-row" style={{ borderBottom: 0 }}>
                        <span>
                          {producto?.nombre ?? 'Producto'} · {presentacion.nombre_presentacion}
                        </span>
                        <strong>
                          {formatMoney(
                            (Number(line.cantidad) || 0) *
                              (Number(line.costo_unitario) || 0),
                          )}
                        </strong>
                      </div>
                    )}
                  </div>
                )
              })}

              <Button
                variant="secondary"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    lineas: [...current.lineas, newLine()],
                  }))
                }
              >
                <Plus />
                Agregar línea
              </Button>
            </div>
            <div className="card-footer row-between">
              <span className="text-muted">Total calculado de la compra</span>
              <strong style={{ fontSize: '1.25rem' }}>{formatMoney(formTotal)}</strong>
            </div>
          </section>

          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => {
                resetForm()
                setTab('listado')
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              <PackageCheck />
              Registrar compra
            </Button>
          </div>
        </form>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `Compra #${detail.id_compra}` : ''}
        subtitle={detail ? `Registrada el ${formatDateTime(detail.fecha_compra)}` : ''}
        size="lg"
        footer={
          detail ? (
            <div className="row-between" style={{ width: '100%' }}>
              <Button variant="secondary" onClick={() => setDetail(null)}>
                Cerrar
              </Button>
              {detail.estado === 'PENDIENTE' && (
                <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
                  <Button variant="danger-soft" size="sm" onClick={() => askCancel(detail)}>
                    <Ban />
                    Anular
                  </Button>
                  <Button variant="success" size="sm" onClick={() => askReceive(detail)}>
                    <ArrowDownToLine />
                    Recibir compra
                  </Button>
                </div>
              )}
            </div>
          ) : null
        }
      >
        {detail && (
          <div className="stack">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Proveedor</span>
                <strong>
                  {empresaPorId.get(detail.id_empresa)?.nombre ??
                    `Empresa #${detail.id_empresa}`}
                </strong>
              </div>
              <div className="detail-item">
                <span>Agencia</span>
                <strong>
                  {detail.id_agencia
                    ? agenciaPorId.get(detail.id_agencia)?.nombre ??
                      `Agencia #${detail.id_agencia}`
                    : 'Sin agencia'}
                </strong>
              </div>
              <div className="detail-item">
                <span>Estado</span>
                <StatusBadge status={detail.estado} />
              </div>
              <div className="detail-item">
                <span>Total</span>
                <strong>{formatMoney(detail.total)}</strong>
              </div>
              <div className="detail-item full">
                <span>Observaciones</span>
                <strong>{detail.observaciones ?? 'Sin observaciones'}</strong>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table" style={{ minWidth: 540 }}>
                <thead>
                  <tr>
                    <th>Producto / presentación</th>
                    <th>Cantidad</th>
                    <th>Costo unitario</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {safeArray(detail.detalles).map((item) => (
                    <tr key={item.id_detalle_compra}>
                      <td>
                        <span className="cell-title">
                          {item.presentacion?.producto?.nombre ?? 'Producto'}
                        </span>
                        <span className="cell-sub">
                          {item.presentacion?.nombre_presentacion ??
                            `Presentación #${item.id_presentacion}`}
                        </span>
                      </td>
                      <td>{formatNumber(item.cantidad)}</td>
                      <td>{formatMoney(item.costo_unitario)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>
                        {formatMoney(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {detail.estado === 'PENDIENTE' && (
              <div className="info-box">
                <CheckCircle2 />
                <div>
                  <strong>Recibir suma inventario</strong>
                  <p>
                    La compra está pendiente. Al recibirla, el inventario se incrementa por las
                    cantidades de cada presentación.
                  </p>
                </div>
              </div>
            )}
          </div>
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
