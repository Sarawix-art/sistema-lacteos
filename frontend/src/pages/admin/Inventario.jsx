import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Boxes,
  CircleCheck,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  Warehouse,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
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
  actualizarCantidad,
  actualizarStockMinimo,
  crearInventario,
  listarInventario,
} from '../../services/inventarioService'
import { listarPresentaciones } from '../../services/presentacionesService'
import { getErrorMessage } from '../../services/api'
import { PAGINATION_SIZE } from '../../utils/constants'
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  paginate,
  safeArray,
} from '../../utils/format'

function stockState(item) {
  const quantity = Number(item.cantidad_actual)
  const minimum = Number(item.stock_minimo)
  if (quantity === 0) return { key: 'AGOTADO', label: 'Agotado' }
  if (quantity <= minimum) return { key: 'STOCK_BAJO', label: 'Stock bajo' }
  return { key: 'DISPONIBLE', label: 'Disponible' }
}

export default function Inventario() {
  const toast = useToast()
  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [inventario, presentaciones] = await Promise.all([
        listarInventario(),
        listarPresentaciones(),
      ])
      return {
        inventario: safeArray(inventario),
        presentaciones: safeArray(presentaciones),
      }
    },
    [],
  )

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [adjustItem, setAdjustItem] = useState(null)
  const [adjustForm, setAdjustForm] = useState({ cantidad_actual: '', stock_minimo: '' })
  const [adjustSaving, setAdjustSaving] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    id_presentacion: '',
    cantidad_actual: '0',
    stock_minimo: '0',
  })
  const [createSaving, setCreateSaving] = useState(false)

  const debouncedSearch = useDebouncedValue(search, 250)

  const inventario = data?.inventario ?? []
  const presentaciones = data?.presentaciones ?? []

  const inventoryPresentationIds = new Set(
    inventario.map((item) => item.id_presentacion),
  )
  const availablePresentations = presentaciones.filter(
    (presentacion) => !inventoryPresentationIds.has(presentacion.id_presentacion),
  )

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, filter])

  const enriched = useMemo(
    () =>
      inventario.map((item) => ({
        ...item,
        estadoStock: stockState(item),
        productoNombre:
          item.presentacion?.producto?.nombre ?? 'Producto no disponible',
        presentacionNombre:
          item.presentacion?.nombre_presentacion ??
          `Presentación #${item.id_presentacion}`,
      })),
    [inventario],
  )

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return enriched.filter((item) => {
      const matchesTerm =
        !term ||
        item.productoNombre.toLowerCase().includes(term) ||
        item.presentacionNombre.toLowerCase().includes(term)
      const matchesFilter = !filter || item.estadoStock.key === filter
      return matchesTerm && matchesFilter
    })
  }, [enriched, debouncedSearch, filter])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)

  const totalUnits = inventario.reduce(
    (sum, item) => sum + Number(item.cantidad_actual || 0),
    0,
  )
  const lowStock = enriched.filter((item) => item.estadoStock.key === 'STOCK_BAJO')
  const zeroStock = enriched.filter((item) => item.estadoStock.key === 'AGOTADO')

  const openAdjust = (item) => {
    setAdjustItem(item)
    setAdjustForm({
      cantidad_actual: String(item.cantidad_actual),
      stock_minimo: String(item.stock_minimo),
    })
  }

  const handleAdjust = async (event) => {
    event.preventDefault()
    if (!adjustItem) return
    const quantity = Number(adjustForm.cantidad_actual)
    const minimum = Number(adjustForm.stock_minimo)
    if (
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      !Number.isInteger(minimum) ||
      minimum < 0
    ) {
      toast.warning('Las cantidades deben ser enteros mayores o iguales a cero')
      return
    }
    setAdjustSaving(true)
    try {
      if (quantity !== Number(adjustItem.cantidad_actual)) {
        await actualizarCantidad(adjustItem.id_inventario, quantity)
      }
      if (minimum !== Number(adjustItem.stock_minimo)) {
        await actualizarStockMinimo(adjustItem.id_inventario, minimum)
      }
      toast.success('Inventario actualizado correctamente')
      setAdjustItem(null)
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setAdjustSaving(false)
    }
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    if (!createForm.id_presentacion) {
      toast.warning('Selecciona una presentación')
      return
    }
    const quantity = Number(createForm.cantidad_actual)
    const minimum = Number(createForm.stock_minimo)
    if (
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      !Number.isInteger(minimum) ||
      minimum < 0
    ) {
      toast.warning('Las cantidades deben ser enteros mayores o iguales a cero')
      return
    }
    setCreateSaving(true)
    try {
      await crearInventario({
        id_presentacion: Number(createForm.id_presentacion),
        cantidad_actual: quantity,
        stock_minimo: minimum,
      })
      toast.success('Registro de inventario creado correctamente')
      setCreateOpen(false)
      setCreateForm({ id_presentacion: '', cantidad_actual: '0', stock_minimo: '0' })
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setCreateSaving(false)
    }
  }

  const columns = [
    {
      key: 'producto',
      header: 'Producto / presentación',
      render: (item) => (
        <div className="cell-main">
          <span className="cell-avatar">
            <Boxes size={15} />
          </span>
          <div>
            <span className="cell-title">{item.productoNombre}</span>
            <span className="cell-sub">
              {item.presentacionNombre}
              {item.presentacion?.contenido
                ? ` · ${Number(item.presentacion.contenido)} ${
                    item.presentacion.unidad_medida ?? ''
                  }`
                : ''}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'cantidad',
      header: 'Existencia',
      render: (item) => (
        <div>
          <strong style={{ fontSize: '1rem' }}>{formatNumber(item.cantidad_actual)}</strong>
          <span className="cell-sub">
            {item.presentacion?.unidad_medida ?? 'unidades'}
          </span>
        </div>
      ),
    },
    {
      key: 'minimo',
      header: 'Stock mínimo',
      render: (item) => formatNumber(item.stock_minimo),
    },
    {
      key: 'precio',
      header: 'Precio venta',
      render: (item) =>
        item.presentacion ? formatMoney(item.presentacion.precio_venta) : '—',
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (item) => (
        <StatusBadge status={item.estadoStock.key} label={item.estadoStock.label} />
      ),
    },
    {
      key: 'fecha',
      header: 'Actualizado',
      render: (item) => (
        <span className="text-muted" style={{ fontSize: '0.78rem' }}>
          {formatDateTime(item.fecha_actualizacion)}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (item) => (
        <button
          type="button"
          className="btn btn-sm btn-soft"
          onClick={(event) => {
            event.stopPropagation()
            openAdjust(item)
          }}
        >
          <Pencil />
          Ajustar
        </button>
      ),
    },
  ]

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="Inventario" subtitle="Cargando existencias..." />
        <div className="card card-pad">
          <Loading message="Consultando inventario y presentaciones..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader title="Inventario" subtitle="Controla existencias y stock mínimo." />
        <ErrorMessage message={error} onRetry={reload} />
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Inventario"
        subtitle="Consulta existencias por presentación, ajusta cantidades y define el stock mínimo."
        actions={
          <Button
            variant="primary"
            onClick={() => setCreateOpen(true)}
            disabled={availablePresentations.length === 0}
          >
            <PackagePlus />
            Nuevo registro
          </Button>
        }
      />

      <section className="stat-grid">
        <StatCard
          icon={Warehouse}
          label="Presentaciones registradas"
          value={formatNumber(inventario.length)}
          hint={`${presentaciones.length} presentación(es) activas en catálogo`}
          tone="blue"
        />
        <StatCard
          icon={Boxes}
          label="Unidades en stock"
          value={formatNumber(totalUnits)}
          hint="Suma de cantidades actuales"
          tone="green"
        />
        <StatCard
          icon={AlertTriangle}
          label="Stock bajo"
          value={formatNumber(lowStock.length)}
          hint="Cantidad ≤ stock mínimo"
          tone="amber"
        />
        <StatCard
          icon={CircleCheck}
          label="Agotados"
          value={formatNumber(zeroStock.length)}
          hint="Sin unidades disponibles"
          tone="red"
        />
      </section>

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar producto o presentación"
            ariaLabel="Buscar inventario"
          />
          <FilterBar>
            <FormField label="Estado de stock" htmlFor="stockFilter">
              <select
                id="stockFilter"
                className="select"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="">Todos</option>
                <option value="DISPONIBLE">Disponible</option>
                <option value="STOCK_BAJO">Stock bajo</option>
                <option value="AGOTADO">Agotado</option>
              </select>
            </FormField>
            {(search || filter) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setFilter('')
                }}
              >
                Limpiar
              </Button>
            )}
          </FilterBar>
        </div>

        {inventario.length === 0 ? (
          <div className="warning-box" style={{ marginBottom: 16 }}>
            <AlertTriangle />
            <div>
              <strong>No hay registros de inventario</strong>
              <p>
                Crea el primer registro desde “Nuevo registro” o recibe una compra. Los pedidos
                confirmados descuentan inventario.
              </p>
            </div>
          </div>
        ) : null}

        <DataTable
          columns={columns}
          rows={pageData.items}
          keyField="id_inventario"
          emptyIcon={Search}
          emptyTitle="Sin resultados"
          emptyMessage="No hay registros de inventario que coincidan con los filtros."
          ariaLabel="Tabla de inventario"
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

      <Modal
        open={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        title={adjustItem ? `Ajustar ${adjustItem.presentacionNombre}` : ''}
        subtitle="Los cambios se guardan en el backend de forma inmediata."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdjustItem(null)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleAdjust} loading={adjustSaving}>
              Guardar ajustes
            </Button>
          </>
        }
      >
        {adjustItem && (
          <form className="stack" onSubmit={handleAdjust}>
            <div className="detail-grid">
              <div className="detail-item">
                <span>Producto</span>
                <strong>{adjustItem.productoNombre}</strong>
              </div>
              <div className="detail-item">
                <span>Presentación</span>
                <strong>{adjustItem.presentacionNombre}</strong>
              </div>
            </div>
            <div className="form-grid">
              <FormField
                label="Cantidad actual"
                htmlFor="cantidadActual"
                hint="Entero mayor o igual a cero."
                required
              >
                <input
                  id="cantidadActual"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  value={adjustForm.cantidad_actual}
                  onChange={(event) =>
                    setAdjustForm((current) => ({
                      ...current,
                      cantidad_actual: event.target.value,
                    }))
                  }
                />
              </FormField>
              <FormField
                label="Stock mínimo"
                htmlFor="stockMinimo"
                hint="Entero mayor o igual a cero."
                required
              >
                <input
                  id="stockMinimo"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  value={adjustForm.stock_minimo}
                  onChange={(event) =>
                    setAdjustForm((current) => ({
                      ...current,
                      stock_minimo: event.target.value,
                    }))
                  }
                />
              </FormField>
            </div>
            <div className="info-box">
              <Plus />
              <div>
                <strong>Sobre los ajustes</strong>
                <p>
                  Esta pantalla cambia la existencia directamente. Las entradas por compra y las
                  salidas por pedido se gestionan desde sus módulos.
                </p>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo registro de inventario"
        subtitle="Cada presentación puede tener un único registro."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleCreate} loading={createSaving}>
              Crear registro
            </Button>
          </>
        }
      >
        <form className="stack" onSubmit={handleCreate}>
          {availablePresentations.length === 0 ? (
            <div className="warning-box">
              <AlertTriangle />
              <div>
                <strong>No quedan presentaciones disponibles</strong>
                <p>
                  Todas las presentaciones activas ya tienen un registro de inventario. Crea una
                  presentación nueva desde el módulo Productos.
                </p>
              </div>
            </div>
          ) : (
            <FormField label="Presentación" htmlFor="newPresentation" required>
              <select
                id="newPresentation"
                className="select"
                value={createForm.id_presentacion}
                onChange={(event) =>
                  setCreateForm((current) => ({
                    ...current,
                    id_presentacion: event.target.value,
                  }))
                }
              >
                <option value="">Selecciona una presentación</option>
                {availablePresentations.map((presentacion) => (
                  <option
                    key={presentacion.id_presentacion}
                    value={presentacion.id_presentacion}
                  >
                    {presentacion.producto?.nombre ?? 'Producto'} ·{' '}
                    {presentacion.nombre_presentacion}
                  </option>
                ))}
              </select>
            </FormField>
          )}
          <div className="form-grid">
            <FormField label="Cantidad inicial" htmlFor="newQuantity" required>
              <input
                id="newQuantity"
                type="number"
                min="0"
                step="1"
                className="input"
                value={createForm.cantidad_actual}
                onChange={(event) =>
                  setCreateForm((current) => ({
                    ...current,
                    cantidad_actual: event.target.value,
                  }))
                }
              />
            </FormField>
            <FormField label="Stock mínimo" htmlFor="newMinimum" required>
              <input
                id="newMinimum"
                type="number"
                min="0"
                step="1"
                className="input"
                value={createForm.stock_minimo}
                onChange={(event) =>
                  setCreateForm((current) => ({
                    ...current,
                    stock_minimo: event.target.value,
                  }))
                }
              />
            </FormField>
          </div>
        </form>
      </Modal>
    </div>
  )
}
