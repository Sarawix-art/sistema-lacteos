import { useEffect, useMemo, useState } from 'react'
import {
  BadgePlus,
  Ban,
  Building2,
  Eye,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  Store,
  Truck,
  Users,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable, { Pagination } from '../../components/ui/DataTable'
import SearchBar from '../../components/ui/SearchBar'
import FormField from '../../components/ui/FormField'
import Tabs from '../../components/ui/Tabs'
import StatusBadge from '../../components/ui/StatusBadge'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useToast } from '../../context/ToastContext'
import {
  actualizarEmpresa,
  crearEmpresa,
  desactivarEmpresa,
  listarEmpresas,
} from '../../services/empresasService'
import {
  actualizarAgencia,
  crearAgencia,
  desactivarAgencia,
  listarAgencias,
} from '../../services/agenciasService'
import { listarProductos } from '../../services/productosService'
import { listarCompras } from '../../services/comprasService'
import { getErrorMessage } from '../../services/api'
import { PAGINATION_SIZE } from '../../utils/constants'
import { formatDate, formatNumber, paginate, safeArray } from '../../utils/format'

const TABS = [
  { key: 'empresas', label: 'Empresas', icon: Building2 },
  { key: 'agencias', label: 'Agencias', icon: Store },
]

const EMPTY_FORM = {
  nombre: '',
  nit: '',
  telefono: '',
  correo: '',
  direccion: '',
}

const LIMITS = {
  empresas: { nombre: 100, correo: 120, direccion: 200 },
  agencias: { nombre: 120, correo: 100, direccion: 500 },
}

function typeLabel(type) {
  return type === 'agencias' ? 'agencia' : 'empresa'
}

export default function EmpresasAgencias() {
  const toast = useToast()
  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [empresas, agencias, productos, compras] = await Promise.all([
        listarEmpresas(),
        listarAgencias(),
        listarProductos(),
        listarCompras(),
      ])
      return {
        empresas: safeArray(empresas),
        agencias: safeArray(agencias),
        productos: safeArray(productos),
        compras: safeArray(compras),
      }
    },
    [],
  )

  const [tab, setTab] = useState('empresas')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const debouncedSearch = useDebouncedValue(search, 250)

  const empresas = data?.empresas ?? []
  const agencias = data?.agencias ?? []
  const productos = data?.productos ?? []
  const compras = data?.compras ?? []

  useEffect(() => {
    document.title = 'Empresas y agencias | Lácteos Plus'
  }, [])

  useEffect(() => {
    setPage(1)
  }, [tab, debouncedSearch])

  const productosPorEmpresa = useMemo(() => {
    const map = new Map()
    productos.forEach((producto) => {
      map.set(
        producto.id_empresa,
        (map.get(producto.id_empresa) ?? 0) + 1,
      )
    })
    return map
  }, [productos])

  const comprasPorEmpresa = useMemo(() => {
    const map = new Map()
    compras.forEach((compra) => {
      map.set(compra.id_empresa, (map.get(compra.id_empresa) ?? 0) + 1)
    })
    return map
  }, [compras])

  const comprasPorAgencia = useMemo(() => {
    const map = new Map()
    compras.forEach((compra) => {
      if (compra.id_agencia === null || compra.id_agencia === undefined) return
      map.set(compra.id_agencia, (map.get(compra.id_agencia) ?? 0) + 1)
    })
    return map
  }, [compras])

  const records = tab === 'empresas' ? empresas : agencias
  const idField = tab === 'empresas' ? 'id_empresa' : 'id_agencia'

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return records.filter((record) => {
      if (!term) return true
      return (
        (record.nombre ?? '').toLowerCase().includes(term) ||
        (record.nit ?? '').toLowerCase().includes(term) ||
        (record.telefono ?? '').toLowerCase().includes(term) ||
        (record.correo ?? '').toLowerCase().includes(term) ||
        (record.direccion ?? '').toLowerCase().includes(term)
      )
    })
  }, [records, debouncedSearch])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)
  const conNit = [...empresas, ...agencias].filter((record) => record.nit)
  const conCorreo = [...empresas, ...agencias].filter((record) => record.correo)

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setErrors({})
    setModal({ mode: 'create', type: tab })
  }

  const openEdit = (record, type = tab) => {
    setForm({
      nombre: record.nombre ?? '',
      nit: record.nit ?? '',
      telefono: record.telefono ?? '',
      correo: record.correo ?? '',
      direccion: record.direccion ?? '',
    })
    setErrors({})
    setDetail(null)
    setModal({ mode: 'edit', type, record })
  }

  const validate = () => {
    const limits = LIMITS[modal?.type ?? tab]
    const next = {}
    if (!form.nombre.trim()) {
      next.nombre = 'El nombre es obligatorio'
    } else if (form.nombre.trim().length > limits.nombre) {
      next.nombre = `El nombre no puede superar ${limits.nombre} caracteres`
    }
    if (form.nit.trim().length > 20) {
      next.nit = 'El NIT no puede superar 20 caracteres'
    }
    if (form.telefono.trim().length > 20) {
      next.telefono = 'El teléfono no puede superar 20 caracteres'
    }
    if (form.correo.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) {
        next.correo = 'Ingresa un correo válido'
      } else if (form.correo.trim().length > limits.correo) {
        next.correo = `El correo no puede superar ${limits.correo} caracteres`
      }
    }
    if (form.direccion.trim().length > limits.direccion) {
      next.direccion = `La dirección no puede superar ${limits.direccion} caracteres`
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!validate()) return
    const type = modal?.type ?? tab
    const payload = {
      nombre: form.nombre.trim(),
      nit: form.nit.trim() || null,
      telefono: form.telefono.trim() || null,
      correo: form.correo.trim() || null,
      direccion: form.direccion.trim() || null,
    }
    setSaving(true)
    try {
      if (type === 'empresas') {
        if (modal?.mode === 'edit') {
          await actualizarEmpresa(modal.record.id_empresa, payload)
        } else {
          await crearEmpresa(payload)
        }
      } else if (modal?.mode === 'edit') {
        await actualizarAgencia(modal.record.id_agencia, payload)
      } else {
        await crearAgencia(payload)
      }
      toast.success(
        `${typeLabel(type) === 'empresa' ? 'Empresa' : 'Agencia'} ${
          modal?.mode === 'edit' ? 'actualizada' : 'registrada'
        } correctamente`,
      )
      setModal(null)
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

  const askDeactivate = (record, type) => {
    const isEmpresa = type === 'empresas'
    const label = isEmpresa ? 'empresa' : 'agencia'
    setConfirmState({
      title: `Desactivar ${label} ${record.nombre}`,
      message: `El registro pasará a inactivo y dejará de aparecer en los listados. No se elimina de la base de datos y no existe reactivación desde la interfaz.${
        isEmpresa
          ? ' Los productos y compras asociados conservan su referencia histórica.'
          : ' Las compras asociadas conservan su referencia histórica.'
      }`,
      confirmLabel: `Desactivar ${label}`,
      variant: 'danger',
      run: async () => {
        if (isEmpresa) {
          await desactivarEmpresa(record.id_empresa)
        } else {
          await desactivarAgencia(record.id_agencia)
        }
        setDetail(null)
        toast.success(`${isEmpresa ? 'Empresa' : 'Agencia'} desactivada`)
        await reload({ silent: true })
      },
    })
  }

  const usageFor = (record, type) => {
    if (type === 'empresas') {
      return {
        productos: productosPorEmpresa.get(record.id_empresa) ?? 0,
        compras: comprasPorEmpresa.get(record.id_empresa) ?? 0,
      }
    }
    return {
      productos: 0,
      compras: comprasPorAgencia.get(record.id_agencia) ?? 0,
    }
  }

  const columns = [
    {
      key: 'nombre',
      header: tab === 'empresas' ? 'Empresa' : 'Agencia',
      render: (record) => (
        <div className="cell-main">
          <span className="cell-avatar">
            {tab === 'empresas' ? <Building2 size={15} /> : <Store size={15} />}
          </span>
          <div>
            <span className="cell-title">{record.nombre}</span>
            <span className="cell-sub">
              {tab === 'empresas' ? 'Empresa proveedora' : 'Punto de distribución'}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'nit',
      header: 'NIT',
      render: (record) => record.nit ?? '—',
    },
    {
      key: 'contacto',
      header: 'Contacto',
      render: (record) => (
        <div>
          <span className="cell-title" style={{ fontWeight: 500 }}>
            {record.telefono ?? 'Sin teléfono'}
          </span>
          <span className="cell-sub">{record.correo ?? 'Sin correo'}</span>
        </div>
      ),
    },
    {
      key: 'direccion',
      header: 'Dirección',
      render: (record) => (
        <span className="row" style={{ gap: 6, color: 'var(--muted)' }}>
          <MapPin size={14} />
          {record.direccion ?? 'Sin dirección'}
        </span>
      ),
    },
    {
      key: 'uso',
      header: tab === 'empresas' ? 'Uso registrado' : 'Compras asociadas',
      render: (record) => {
        const usage = usageFor(record, tab)
        return (
          <div className="row wrap" style={{ gap: 6 }}>
            {tab === 'empresas' && (
              <span className="badge badge-blue">
                {formatNumber(usage.productos)} producto(s)
              </span>
            )}
            <span className="badge badge-neutral">
              {formatNumber(usage.compras)} compra(s)
            </span>
          </div>
        )
      },
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (record) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              setDetail({ record, type: tab })
            }}
            title="Ver detalle"
            aria-label={`Ver ${record.nombre}`}
          >
            <Eye />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              openEdit(record, tab)
            }}
            title="Editar"
            aria-label={`Editar ${record.nombre}`}
          >
            <Pencil />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              askDeactivate(record, tab)
            }}
            title="Desactivar"
            aria-label={`Desactivar ${record.nombre}`}
          >
            <Ban />
          </button>
        </div>
      ),
    },
  ]

  if (loading) {
    return (
      <div className="page">
        <PageHeader
          title="Empresas y agencias"
          subtitle="Cargando empresas, agencias y su uso registrado..."
        />
        <div className="card card-pad">
          <Loading message="Consultando empresas, agencias, productos y compras..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Empresas y agencias"
          subtitle="Administra proveedores y puntos de distribución."
        />
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudieron cargar las empresas y agencias"
        />
      </div>
    )
  }

  const detailUsage = detail ? usageFor(detail.record, detail.type) : null

  return (
    <div className="page">
      <PageHeader
        title="Empresas y agencias"
        subtitle="Empresas proveedoras y agencias de distribución. Los listados del backend solo devuelven registros activos."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <BadgePlus />
            Nueva {tab === 'empresas' ? 'empresa' : 'agencia'}
          </Button>
        }
      />

      <section className="stat-grid">
        <StatCard
          icon={Building2}
          label="Empresas activas"
          value={formatNumber(empresas.length)}
          hint="Proveedores disponibles en el sistema"
          tone="blue"
        />
        <StatCard
          icon={Store}
          label="Agencias activas"
          value={formatNumber(agencias.length)}
          hint="Puntos de distribución registrados"
          tone="green"
        />
        <StatCard
          icon={Users}
          label="Con NIT"
          value={formatNumber(conNit.length)}
          hint="Registros con identificación tributaria"
          tone="violet"
        />
        <StatCard
          icon={Mail}
          label="Con correo"
          value={formatNumber(conCorreo.length)}
          hint="Contacto electrónico disponible"
          tone="amber"
        />
      </section>

      <Tabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Empresas y agencias"
      />

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={`Buscar ${tab === 'empresas' ? 'empresa' : 'agencia'} por nombre, NIT, contacto o dirección`}
            ariaLabel={`Buscar ${tab}`}
          />
          {search && (
            <Button variant="secondary" onClick={() => setSearch('')}>
              Limpiar
            </Button>
          )}
        </div>

        <DataTable
          columns={columns}
          rows={pageData.items}
          keyField={idField}
          emptyIcon={tab === 'empresas' ? Building2 : Store}
          emptyTitle={
            tab === 'empresas' ? 'Sin empresas registradas' : 'Sin agencias registradas'
          }
          emptyMessage={
            tab === 'empresas'
              ? 'Registra una empresa proveedora para asociar productos y compras.'
              : 'Registra una agencia para asignarla en las compras.'
          }
          ariaLabel={`Listado de ${tab}`}
          onRowClick={(record) => setDetail({ record, type: tab })}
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
        <Truck />
        <div>
          <strong>Uso de estos registros</strong>
          <p>
            Las empresas se usan al crear productos y compras. Las agencias se
            usan opcionalmente en las compras para indicar el punto de
            distribución. Los conteos mostrados se calculan con los listados
            reales de productos y compras.
          </p>
        </div>
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={
          modal
            ? `${modal.mode === 'edit' ? 'Editar' : 'Nueva'} ${typeLabel(modal.type)}`
            : ''
        }
        subtitle={
          modal?.mode === 'edit'
            ? 'El backend actualiza solo los campos enviados y conserva el registro activo.'
            : 'El nombre es obligatorio. Los demás datos de contacto son opcionales.'
        }
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>
              Guardar {modal ? typeLabel(modal.type) : 'registro'}
            </Button>
          </>
        }
      >
        <form className="stack" onSubmit={handleSave}>
          <div className="form-grid">
            <FormField
              label="Nombre"
              htmlFor="orgName"
              error={errors.nombre}
              required
              className="field-full"
            >
              <input
                id="orgName"
                className={`input ${errors.nombre ? 'is-invalid' : ''}`}
                value={form.nombre}
                onChange={(event) =>
                  setForm((current) => ({ ...current, nombre: event.target.value }))
                }
                placeholder={
                  modal?.type === 'agencias'
                    ? 'Ej. Agencia Centro'
                    : 'Ej. Lácteos del Valle'
                }
              />
            </FormField>
            <FormField
              label="NIT"
              htmlFor="orgNit"
              error={errors.nit}
              hint="Identificación tributaria, única si se registra."
            >
              <input
                id="orgNit"
                className={`input ${errors.nit ? 'is-invalid' : ''}`}
                value={form.nit}
                onChange={(event) =>
                  setForm((current) => ({ ...current, nit: event.target.value }))
                }
              />
            </FormField>
            <FormField label="Teléfono" htmlFor="orgPhone" error={errors.telefono}>
              <input
                id="orgPhone"
                className={`input ${errors.telefono ? 'is-invalid' : ''}`}
                value={form.telefono}
                onChange={(event) =>
                  setForm((current) => ({ ...current, telefono: event.target.value }))
                }
              />
            </FormField>
            <FormField label="Correo" htmlFor="orgEmail" error={errors.correo}>
              <input
                id="orgEmail"
                type="email"
                autoComplete="off"
                className={`input ${errors.correo ? 'is-invalid' : ''}`}
                value={form.correo}
                onChange={(event) =>
                  setForm((current) => ({ ...current, correo: event.target.value }))
                }
              />
            </FormField>
            <FormField
              label="Dirección"
              htmlFor="orgAddress"
              error={errors.direccion}
              className="field-full"
            >
              <textarea
                id="orgAddress"
                className={`textarea ${errors.direccion ? 'is-invalid' : ''}`}
                value={form.direccion}
                onChange={(event) =>
                  setForm((current) => ({ ...current, direccion: event.target.value }))
                }
              />
            </FormField>
          </div>

          <div className="info-box">
            <Truck />
            <div>
              <strong>Sin eliminación física</strong>
              <p>
                La baja se realiza con <code className="code-inline">
                  PATCH /{modal?.type ?? tab}/:id/desactivar
                </code>
                . El registro deja de aparecer en los listados y no puede
                reactivarse desde esta interfaz.
              </p>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.record.nombre ?? ''}
        subtitle={
          detail
            ? `${detail.type === 'empresas' ? 'Empresa' : 'Agencia'} #${
                detail.record.id_empresa ?? detail.record.id_agencia
              }`
            : ''
        }
        size="lg"
        footer={
          detail ? (
            <>
              <Button variant="secondary" onClick={() => setDetail(null)}>
                Cerrar
              </Button>
              <Button
                variant="primary"
                onClick={() => openEdit(detail.record, detail.type)}
              >
                <Pencil />
                Editar
              </Button>
              <Button
                variant="danger-soft"
                onClick={() => askDeactivate(detail.record, detail.type)}
              >
                <Ban />
                Desactivar
              </Button>
            </>
          ) : null
        }
      >
        {detail && (
          <div className="stack">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Nombre</span>
                <strong>{detail.record.nombre}</strong>
              </div>
              <div className="detail-item">
                <span>NIT</span>
                <strong>{detail.record.nit ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Teléfono</span>
                <strong className="row" style={{ gap: 6 }}>
                  <Phone size={14} />
                  {detail.record.telefono ?? 'Sin teléfono'}
                </strong>
              </div>
              <div className="detail-item">
                <span>Correo</span>
                <strong className="row" style={{ gap: 6 }}>
                  <Mail size={14} />
                  {detail.record.correo ?? 'Sin correo'}
                </strong>
              </div>
              <div className="detail-item full">
                <span>Dirección</span>
                <strong>{detail.record.direccion ?? 'Sin dirección registrada'}</strong>
              </div>
              <div className="detail-item">
                <span>Fecha de registro</span>
                <strong>{formatDate(detail.record.fecha_registro)}</strong>
              </div>
              <div className="detail-item">
                <span>Estado</span>
                <StatusBadge status="ACTIVO" label="Activo" />
              </div>
            </div>

            <div>
              <div className="section-title">
                <h2>Uso registrado</h2>
                <span className="badge badge-neutral">Datos reales</span>
              </div>
              <div className="metrics-grid">
                {detail.type === 'empresas' && (
                  <div className="metric">
                    <span>Productos</span>
                    <strong>{formatNumber(detailUsage?.productos ?? 0)}</strong>
                    <small>Productos asociados a esta empresa</small>
                  </div>
                )}
                <div className="metric">
                  <span>Compras</span>
                  <strong>{formatNumber(detailUsage?.compras ?? 0)}</strong>
                  <small>Compras registradas con este vínculo</small>
                </div>
              </div>
            </div>

            <div className="info-box">
              <Package />
              <div>
                <strong>Sobre los registros inactivos</strong>
                <p>
                  El backend filtra por <code className="code-inline">activo = true</code>
                  . Por eso este detalle solo puede mostrarse mientras el registro
                  siga activo; después de la baja desaparece de la consulta.
                </p>
              </div>
            </div>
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
