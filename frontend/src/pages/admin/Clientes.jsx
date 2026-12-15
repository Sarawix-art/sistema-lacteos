import { useEffect, useMemo, useState } from 'react'
import {
  BadgePlus,
  Ban,
  Eye,
  Pencil,
  ShoppingCart,
  UserCheck,
  UserRound,
  UserX,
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
import StatusBadge from '../../components/ui/StatusBadge'
import EmptyState from '../../components/ui/EmptyState'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useToast } from '../../context/ToastContext'
import {
  actualizarCliente,
  crearCliente,
  desactivarCliente,
  listarClientes,
} from '../../services/clientesService'
import { listarPedidos } from '../../services/pedidosService'
import { getErrorMessage } from '../../services/api'
import { PAGINATION_SIZE } from '../../utils/constants'
import {
  formatDate,
  formatMoney,
  formatNumber,
  fullName,
  initials,
  paginate,
  safeArray,
} from '../../utils/format'

const EMPTY_FORM = {
  nombre: '',
  apellido: '',
  ci: '',
  telefono: '',
  direccion: '',
  withAccount: false,
  correo: '',
  password: '',
  confirmPassword: '',
}

export default function Clientes() {
  const toast = useToast()
  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [clientes, pedidos] = await Promise.all([listarClientes(), listarPedidos()])
      return {
        clientes: safeArray(clientes),
        pedidos: safeArray(pedidos),
      }
    },
    [],
  )

  const [search, setSearch] = useState('')
  const [accountFilter, setAccountFilter] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const debouncedSearch = useDebouncedValue(search, 250)

  const clientes = data?.clientes ?? []
  const pedidos = data?.pedidos ?? []

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, accountFilter])

  const ordersByClient = useMemo(() => {
    const map = new Map()
    pedidos.forEach((pedido) => {
      const current = map.get(pedido.id_cliente) ?? []
      current.push(pedido)
      map.set(pedido.id_cliente, current)
    })
    map.forEach((list) =>
      list.sort((a, b) => new Date(b.fecha_pedido) - new Date(a.fecha_pedido)),
    )
    return map
  }, [pedidos])

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return clientes.filter((cliente) => {
      const matchesTerm =
        !term ||
        cliente.nombre.toLowerCase().includes(term) ||
        cliente.apellido.toLowerCase().includes(term) ||
        (cliente.ci ?? '').toLowerCase().includes(term) ||
        (cliente.telefono ?? '').toLowerCase().includes(term)
      const matchesAccount =
        !accountFilter ||
        (accountFilter === 'CON_CUENTA' && cliente.id_usuario !== null) ||
        (accountFilter === 'SIN_CUENTA' && cliente.id_usuario === null)
      return matchesTerm && matchesAccount
    })
  }, [clientes, debouncedSearch, accountFilter])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)

  const conCuenta = clientes.filter((cliente) => cliente.id_usuario !== null)
  const conPedidos = clientes.filter(
    (cliente) => (ordersByClient.get(cliente.id_cliente) ?? []).length > 0,
  )

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setErrors({})
    setModal({ mode: 'create' })
  }

  const openEdit = (cliente) => {
    setForm({
      ...EMPTY_FORM,
      nombre: cliente.nombre ?? '',
      apellido: cliente.apellido ?? '',
      ci: cliente.ci ?? '',
      telefono: cliente.telefono ?? '',
      direccion: cliente.direccion ?? '',
    })
    setErrors({})
    setModal({ mode: 'edit', cliente })
  }

  const validate = () => {
    const next = {}
    if (!form.nombre.trim()) next.nombre = 'El nombre es obligatorio'
    if (!form.apellido.trim()) next.apellido = 'El apellido es obligatorio'
    if (form.ci.trim() && form.ci.trim().length > 20) {
      next.ci = 'El CI no puede superar 20 caracteres'
    }
    if (form.telefono.trim() && form.telefono.trim().length > 20) {
      next.telefono = 'El teléfono no puede superar 20 caracteres'
    }
    if (form.direccion.trim() && form.direccion.trim().length > 200) {
      next.direccion = 'La dirección no puede superar 200 caracteres'
    }
    if (modal?.mode === 'create' && form.withAccount) {
      if (!form.correo.trim()) {
        next.correo = 'El correo es obligatorio para crear la cuenta'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) {
        next.correo = 'Ingresa un correo válido'
      }
      if (!form.password) {
        next.password = 'La contraseña es obligatoria para crear la cuenta'
      } else if (form.password.length < 8) {
        next.password = 'La contraseña debe tener al menos 8 caracteres'
      }
      if (form.confirmPassword !== form.password) {
        next.confirmPassword = 'Las contraseñas no coinciden'
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      if (modal?.mode === 'edit') {
        await actualizarCliente(modal.cliente.id_cliente, {
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          ci: form.ci.trim() || null,
          telefono: form.telefono.trim() || null,
          direccion: form.direccion.trim() || null,
        })
        toast.success('Cliente actualizado correctamente')
      } else {
        await crearCliente({
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          ci: form.ci.trim() || null,
          telefono: form.telefono.trim() || null,
          direccion: form.direccion.trim() || null,
          correo: form.withAccount ? form.correo.trim() : undefined,
          password: form.withAccount ? form.password : undefined,
        })
        toast.success(
          form.withAccount
            ? 'Cliente registrado con cuenta de acceso'
            : 'Cliente registrado sin cuenta de acceso',
        )
      }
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

  const askDeactivate = (cliente) => {
    setConfirmState({
      title: `Desactivar cuenta de ${fullName(cliente)}`,
      message:
        'Se desactivará el usuario asociado y no podrá iniciar sesión. El registro del cliente no se elimina de la lista. Esta acción no tiene reactivación desde el frontend.',
      confirmLabel: 'Desactivar cuenta',
      variant: 'danger',
      run: async () => {
        await desactivarCliente(cliente.id_cliente)
        setDetail(null)
        toast.success('Cuenta del cliente desactivada')
        await reload({ silent: true })
      },
    })
  }

  const columns = [
    {
      key: 'cliente',
      header: 'Cliente',
      render: (cliente) => (
        <div className="cell-main">
          <span className="cell-avatar">{initials(cliente)}</span>
          <div>
            <span className="cell-title">{fullName(cliente)}</span>
            <span className="cell-sub">Cliente #{cliente.id_cliente}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'ci',
      header: 'CI',
      render: (cliente) => cliente.ci ?? '—',
    },
    {
      key: 'contacto',
      header: 'Contacto',
      render: (cliente) => (
        <div>
          <span className="cell-title" style={{ fontWeight: 500 }}>
            {cliente.telefono ?? 'Sin teléfono'}
          </span>
          <span className="cell-sub">{cliente.direccion ?? 'Sin dirección'}</span>
        </div>
      ),
    },
    {
      key: 'cuenta',
      header: 'Cuenta',
      render: (cliente) =>
        cliente.id_usuario !== null ? (
          <StatusBadge status="ACTIVO" label="Con cuenta" />
        ) : (
          <span className="badge badge-neutral">Sin cuenta</span>
        ),
    },
    {
      key: 'pedidos',
      header: 'Pedidos',
      render: (cliente) => (
        <span className="badge badge-blue">
          {(ordersByClient.get(cliente.id_cliente) ?? []).length}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (cliente) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              setDetail(cliente)
            }}
            title="Ver detalle"
            aria-label={`Ver ${fullName(cliente)}`}
          >
            <Eye />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              openEdit(cliente)
            }}
            title="Editar"
            aria-label={`Editar ${fullName(cliente)}`}
          >
            <Pencil />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              if (cliente.id_usuario === null) {
                toast.warning(
                  'Este cliente no tiene una cuenta de acceso, por lo que no se puede desactivar.',
                )
                return
              }
              askDeactivate(cliente)
            }}
            title={
              cliente.id_usuario === null
                ? 'Cliente sin cuenta de acceso'
                : 'Desactivar cuenta'
            }
            aria-label={`Desactivar cuenta de ${fullName(cliente)}`}
            style={
              cliente.id_usuario === null ? { opacity: 0.4 } : undefined
            }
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
        <PageHeader title="Clientes" subtitle="Cargando clientes..." />
        <div className="card card-pad">
          <Loading message="Consultando clientes y pedidos..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader title="Clientes" subtitle="Gestiona clientes con y sin cuenta." />
        <ErrorMessage message={error} onRetry={reload} />
      </div>
    )
  }

  const detailOrders = detail ? ordersByClient.get(detail.id_cliente) ?? [] : []

  return (
    <div className="page">
      <PageHeader
        title="Clientes"
        subtitle="Gestiona clientes con o sin cuenta de acceso y consulta su historial de pedidos."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <BadgePlus />
            Nuevo cliente
          </Button>
        }
      />

      <section className="stat-grid">
        <StatCard
          icon={Users}
          label="Clientes registrados"
          value={formatNumber(clientes.length)}
          hint="Incluye clientes con y sin cuenta"
          tone="blue"
        />
        <StatCard
          icon={UserCheck}
          label="Con cuenta de acceso"
          value={formatNumber(conCuenta.length)}
          hint="Pueden iniciar sesión en el portal"
          tone="green"
        />
        <StatCard
          icon={UserX}
          label="Sin cuenta"
          value={formatNumber(clientes.length - conCuenta.length)}
          hint="Solo registro comercial"
          tone="amber"
        />
        <StatCard
          icon={ShoppingCart}
          label="Clientes con pedidos"
          value={formatNumber(conPedidos.length)}
          hint="Con al menos un pedido registrado"
          tone="violet"
        />
      </section>

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por nombre, apellido, CI o teléfono"
            ariaLabel="Buscar clientes"
          />
          <div className="filter-bar">
            <FormField label="Tipo de cuenta" htmlFor="accountFilter">
              <select
                id="accountFilter"
                className="select"
                value={accountFilter}
                onChange={(event) => setAccountFilter(event.target.value)}
              >
                <option value="">Todos</option>
                <option value="CON_CUENTA">Con cuenta</option>
                <option value="SIN_CUENTA">Sin cuenta</option>
              </select>
            </FormField>
            {(search || accountFilter) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setAccountFilter('')
                }}
              >
                Limpiar
              </Button>
            )}
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={pageData.items}
          keyField="id_cliente"
          emptyIcon={Users}
          emptyTitle="Sin clientes"
          emptyMessage="Registra el primer cliente para poder generar pedidos."
          ariaLabel="Listado de clientes"
          onRowClick={setDetail}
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
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Editar cliente' : 'Nuevo cliente'}
        subtitle={
          modal?.mode === 'edit'
            ? 'Los cambios de nombre y apellido también se aplican a la cuenta de usuario.'
            : 'Puedes registrar un cliente con o sin cuenta de acceso.'
        }
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>
              Guardar cliente
            </Button>
          </>
        }
      >
        <form className="stack" onSubmit={handleSave}>
          <div className="form-grid">
            <FormField label="Nombre" htmlFor="clientName" error={errors.nombre} required>
              <input
                id="clientName"
                className={`input ${errors.nombre ? 'is-invalid' : ''}`}
                value={form.nombre}
                onChange={(event) =>
                  setForm((current) => ({ ...current, nombre: event.target.value }))
                }
              />
            </FormField>
            <FormField label="Apellido" htmlFor="clientLastname" error={errors.apellido} required>
              <input
                id="clientLastname"
                className={`input ${errors.apellido ? 'is-invalid' : ''}`}
                value={form.apellido}
                onChange={(event) =>
                  setForm((current) => ({ ...current, apellido: event.target.value }))
                }
              />
            </FormField>
            <FormField label="CI" htmlFor="clientCi" error={errors.ci} hint="Único si se registra.">
              <input
                id="clientCi"
                className={`input ${errors.ci ? 'is-invalid' : ''}`}
                value={form.ci}
                onChange={(event) =>
                  setForm((current) => ({ ...current, ci: event.target.value }))
                }
                placeholder="Documento de identidad"
              />
            </FormField>
            <FormField label="Teléfono" htmlFor="clientPhone" error={errors.telefono}>
              <input
                id="clientPhone"
                className={`input ${errors.telefono ? 'is-invalid' : ''}`}
                value={form.telefono}
                onChange={(event) =>
                  setForm((current) => ({ ...current, telefono: event.target.value }))
                }
              />
            </FormField>
            <FormField
              label="Dirección"
              htmlFor="clientAddress"
              error={errors.direccion}
              className="field-full"
            >
              <textarea
                id="clientAddress"
                className={`textarea ${errors.direccion ? 'is-invalid' : ''}`}
                value={form.direccion}
                onChange={(event) =>
                  setForm((current) => ({ ...current, direccion: event.target.value }))
                }
              />
            </FormField>
          </div>

          {modal?.mode === 'create' && (
            <div className="form-section">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.withAccount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      withAccount: event.target.checked,
                      correo: event.target.checked ? current.correo : '',
                      password: event.target.checked ? current.password : '',
                      confirmPassword: event.target.checked ? current.confirmPassword : '',
                    }))
                  }
                />
                Crear también una cuenta de acceso al portal
              </label>

              {form.withAccount && (
                <div className="form-grid" style={{ marginTop: 14 }}>
                  <FormField
                    label="Correo electrónico"
                    htmlFor="clientEmail"
                    error={errors.correo}
                    className="field-full"
                    required
                  >
                    <input
                      id="clientEmail"
                      type="email"
                      autoComplete="off"
                      className={`input ${errors.correo ? 'is-invalid' : ''}`}
                      value={form.correo}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          correo: event.target.value,
                        }))
                      }
                    />
                  </FormField>
                  <FormField
                    label="Contraseña"
                    htmlFor="clientPassword"
                    error={errors.password}
                    hint="Mínimo 8 caracteres."
                    required
                  >
                    <input
                      id="clientPassword"
                      type="password"
                      autoComplete="new-password"
                      className={`input ${errors.password ? 'is-invalid' : ''}`}
                      value={form.password}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          password: event.target.value,
                        }))
                      }
                    />
                  </FormField>
                  <FormField
                    label="Confirmar contraseña"
                    htmlFor="clientPasswordConfirm"
                    error={errors.confirmPassword}
                    required
                  >
                    <input
                      id="clientPasswordConfirm"
                      type="password"
                      autoComplete="new-password"
                      className={`input ${errors.confirmPassword ? 'is-invalid' : ''}`}
                      value={form.confirmPassword}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          confirmPassword: event.target.value,
                        }))
                      }
                    />
                  </FormField>
                </div>
              )}

              {!form.withAccount && (
                <div className="info-box" style={{ marginTop: 14 }}>
                  <UserRound />
                  <div>
                    <strong>Cliente sin cuenta</strong>
                    <p>
                      Podrá recibir pedidos, pero no tendrá acceso al portal de clientes ni podrá
                      iniciar sesión.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {modal?.mode === 'edit' && (
            <div className="warning-box">
              <Pencil />
              <div>
                <strong>Datos de la cuenta</strong>
                <p>
                  El backend actualiza nombre y apellido del usuario asociado. El correo no se
                  puede modificar desde este formulario.
                </p>
              </div>
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? fullName(detail) : ''}
        subtitle={detail ? `Cliente #${detail.id_cliente}` : ''}
        size="lg"
        footer={
          detail ? (
            <>
              <Button variant="secondary" onClick={() => setDetail(null)}>
                Cerrar
              </Button>
              <Button variant="primary" onClick={() => {
                setDetail(null)
                openEdit(detail)
              }}>
                <Pencil />
                Editar cliente
              </Button>
            </>
          ) : null
        }
      >
        {detail && (
          <div className="stack">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Nombre completo</span>
                <strong>{fullName(detail)}</strong>
              </div>
              <div className="detail-item">
                <span>CI</span>
                <strong>{detail.ci ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Teléfono</span>
                <strong>{detail.telefono ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Cuenta de acceso</span>
                <strong>
                  {detail.id_usuario !== null
                    ? `Sí (usuario #${detail.id_usuario})`
                    : 'No tiene cuenta'}
                </strong>
              </div>
              <div className="detail-item full">
                <span>Dirección</span>
                <strong>{detail.direccion ?? 'Sin dirección registrada'}</strong>
              </div>
            </div>

            {detail.id_usuario === null && (
              <div className="info-box">
                <UserX />
                <div>
                  <strong>Cliente sin cuenta</strong>
                  <p>
                    El backend no permite desactivar clientes sin usuario asociado. Si necesitas
                    acceso al portal, deberá crearse una cuenta nueva.
                  </p>
                </div>
              </div>
            )}

            <div>
              <div className="section-title">
                <h2>Historial de pedidos</h2>
                <span className="badge badge-neutral">{detailOrders.length} pedido(s)</span>
              </div>
              {detailOrders.length === 0 ? (
                <EmptyState
                  icon={ShoppingCart}
                  title="Sin pedidos"
                  message="Este cliente todavía no tiene pedidos registrados."
                  compact
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table" style={{ minWidth: 460 }}>
                    <thead>
                      <tr>
                        <th>Pedido</th>
                        <th>Fecha</th>
                        <th>Total</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailOrders.map((pedido) => (
                        <tr key={pedido.id_pedido}>
                          <td>
                            <span className="cell-title">#{pedido.id_pedido}</span>
                            <span className="cell-sub">
                              {safeArray(pedido.detalles).length} ítem(s)
                            </span>
                          </td>
                          <td>{formatDate(pedido.fecha_pedido)}</td>
                          <td>
                            <strong>{formatMoney(pedido.total)}</strong>
                          </td>
                          <td>
                            <StatusBadge status={pedido.estado} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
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
