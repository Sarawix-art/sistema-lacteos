import { useEffect, useMemo, useState } from 'react'
import {
  Clock,
  Download,
  Eye,
  Globe,
  LogIn,
  LogOut,
  Monitor,
  ScrollText,
  ShieldAlert,
  UserRound,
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
import { listarLogs, obtenerLog } from '../../services/logsService'
import { getErrorMessage } from '../../services/api'
import { EVENTOS_LOG, PAGINATION_SIZE } from '../../utils/constants'
import {
  downloadCsv,
  formatDateTime,
  formatNumber,
  isWithinRange,
  paginate,
  safeArray,
} from '../../utils/format'

export default function Logs() {
  const toast = useToast()
  const { data, loading, error, reload } = useApiResource(
    async () => safeArray(await listarLogs()),
    [],
  )

  const [search, setSearch] = useState('')
  const [event, setEvent] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const debouncedSearch = useDebouncedValue(search, 250)

  const logs = data ?? []

  useEffect(() => {
    document.title = 'Logs de acceso | Lácteos Plus'
  }, [])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, event, from, to])

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return logs.filter((log) => {
      const matchesTerm =
        !term ||
        String(log.id_log).includes(term) ||
        String(log.id_usuario ?? '').includes(term) ||
        (log.ip ?? '').toLowerCase().includes(term) ||
        (log.browser ?? '').toLowerCase().includes(term) ||
        (log.evento ?? '').toLowerCase().includes(term) ||
        (log.usuario?.nombre ?? '').toLowerCase().includes(term) ||
        (log.usuario?.apellido ?? '').toLowerCase().includes(term) ||
        (log.usuario?.correo ?? '').toLowerCase().includes(term)
      const matchesEvent = !event || log.evento === event
      const matchesDate = isWithinRange(log.fecha_hora, from, to)
      return matchesTerm && matchesEvent && matchesDate
    })
  }, [logs, debouncedSearch, event, from, to])

  const pageData = paginate(filtered, page, PAGINATION_SIZE)

  const ingresos = logs.filter((log) => log.evento === 'INGRESO')
  const salidas = logs.filter((log) => log.evento === 'SALIDA')
  const fallos = logs.filter((log) => log.evento === 'FALLO_LOGIN')

  const handleExport = () => {
    downloadCsv(
      `logs-acceso-${from || 'inicio'}-${to || 'hoy'}.csv`,
      ['ID', 'Evento', 'Usuario', 'Correo', 'ID usuario', 'IP', 'Navegador', 'Fecha y hora'],
      filtered.map((log) => [
        log.id_log,
        log.evento,
        log.usuario
          ? `${log.usuario.nombre} ${log.usuario.apellido}`.trim()
          : '',
        log.usuario?.correo ?? '',
        log.id_usuario ?? '',
        log.ip ?? '',
        log.browser ?? '',
        formatDateTime(log.fecha_hora),
      ]),
    )
  }

  const openDetail = async (log) => {
    setDetail(log)
    setDetailLoading(true)
    try {
      const full = await obtenerLog(log.id_log)
      setDetail(full)
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setDetailLoading(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setEvent('')
    setFrom('')
    setTo('')
  }

  const columns = [
    {
      key: 'evento',
      header: 'Evento',
      render: (log) => <StatusBadge status={log.evento} />,
    },
    {
      key: 'usuario',
      header: 'Usuario',
      render: (log) =>
        log.id_usuario === null || log.id_usuario === undefined ? (
          <span className="badge badge-neutral">Sin usuario</span>
        ) : (
          <div className="cell-main">
            <span className="cell-avatar">
              <UserRound size={14} />
            </span>
            <div>
              <span className="cell-title">
                {log.usuario
                  ? `${log.usuario.nombre} ${log.usuario.apellido}`.trim()
                  : `Usuario #${log.id_usuario}`}
              </span>
              <span className="cell-sub">
                {log.usuario?.correo ?? `ID #${log.id_usuario}`}
              </span>
            </div>
          </div>
        ),
    },
    {
      key: 'ip',
      header: 'IP',
      render: (log) =>
        log.ip ? (
          <code className="code-inline">{log.ip}</code>
        ) : (
          <span className="text-muted">No registrada</span>
        ),
    },
    {
      key: 'browser',
      header: 'Navegador',
      render: (log) => (
        <span className="row" style={{ gap: 6, color: 'var(--muted)' }}>
          <Monitor size={14} />
          {log.browser ?? 'No registrado'}
        </span>
      ),
    },
    {
      key: 'fecha',
      header: 'Fecha y hora',
      render: (log) => (
        <span className="row" style={{ gap: 6 }}>
          <Clock size={14} color="#64748b" />
          {formatDateTime(log.fecha_hora)}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (log) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-sm btn-soft"
            onClick={(clickEvent) => {
              clickEvent.stopPropagation()
              openDetail(log)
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
        <PageHeader
          title="Logs de acceso"
          subtitle="Cargando el registro de accesos..."
        />
        <div className="card card-pad">
          <Loading message="Consultando logs de acceso..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Logs de acceso"
          subtitle="Registro de ingresos, salidas y fallos de login."
        />
        <ErrorMessage
          message={error}
          onRetry={reload}
          title="No se pudieron cargar los logs"
        />
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Logs de acceso"
        subtitle="Auditoría real de ingresos, salidas y fallos de login registrados en PostgreSQL."
        actions={
          <Button
            variant="primary"
            onClick={handleExport}
            disabled={filtered.length === 0}
          >
            <Download />
            Exportar CSV
          </Button>
        }
      />

      <section className="stat-grid">
        <StatCard
          icon={ScrollText}
          label="Registros totales"
          value={formatNumber(logs.length)}
          hint="Eventos devueltos por GET /logs"
          tone="blue"
        />
        <StatCard
          icon={LogIn}
          label="Ingresos"
          value={formatNumber(ingresos.length)}
          hint="Inicios de sesión registrados"
          tone="green"
        />
        <StatCard
          icon={LogOut}
          label="Salidas"
          value={formatNumber(salidas.length)}
          hint="Cierres de sesión registrados"
          tone="violet"
        />
        <StatCard
          icon={ShieldAlert}
          label="Fallos de login"
          value={formatNumber(fallos.length)}
          hint="Intentos de acceso fallidos"
          tone="red"
        />
      </section>

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por evento, ID de usuario, IP o navegador"
            ariaLabel="Buscar logs de acceso"
          />
          <FilterBar>
            <FormField label="Evento" htmlFor="logEvent">
              <select
                id="logEvent"
                className="select"
                value={event}
                onChange={(changeEvent) => setEvent(changeEvent.target.value)}
              >
                <option value="">Todos</option>
                {EVENTOS_LOG.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Desde" htmlFor="logFrom">
              <input
                id="logFrom"
                type="date"
                className="input"
                value={from}
                onChange={(changeEvent) => setFrom(changeEvent.target.value)}
              />
            </FormField>
            <FormField label="Hasta" htmlFor="logTo">
              <input
                id="logTo"
                type="date"
                className="input"
                value={to}
                onChange={(changeEvent) => setTo(changeEvent.target.value)}
              />
            </FormField>
            {(search || event || from || to) && (
              <Button variant="secondary" onClick={clearFilters}>
                Limpiar
              </Button>
            )}
          </FilterBar>
        </div>

        <DataTable
          columns={columns}
          rows={pageData.items}
          keyField="id_log"
          emptyIcon={ScrollText}
          emptyTitle="Sin registros de acceso"
          emptyMessage="Aún no hay eventos registrados. Los ingresos, salidas y fallos de login se guardan automáticamente al usar la autenticación."
          ariaLabel="Registro de logs de acceso"
          onRowClick={openDetail}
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
        <ShieldAlert />
        <div>
          <strong>Registro automático de accesos</strong>
          <p>
            El login guarda <code className="code-inline">INGRESO</code> o{' '}
            <code className="code-inline">FALLO_LOGIN</code>, y el logout guarda{' '}
            <code className="code-inline">SALIDA</code> en la tabla{' '}
            <code className="code-inline">log_acceso</code> con fecha, IP y
            navegador. Esta vista agrega el nombre y correo del usuario mediante{' '}
            <code className="code-inline">id_usuario</code>, sin modificar el
            registro original.
          </p>
        </div>
      </div>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `Evento #${detail.id_log}` : 'Detalle del log'}
        subtitle="Información devuelta por el backend para este registro."
        footer={
          <Button variant="secondary" onClick={() => setDetail(null)}>
            Cerrar
          </Button>
        }
      >
        {detail && (
          <div className="stack">
            {detailLoading && (
              <div className="info-box">
                <Clock />
                <div>
                  <strong>Consultando el detalle</strong>
                  <p>Se muestra el registro de la lista mientras responde el backend.</p>
                </div>
              </div>
            )}

            <div className="detail-grid">
              <div className="detail-item">
                <span>Evento</span>
                <StatusBadge status={detail.evento} />
              </div>
              <div className="detail-item">
                <span>ID de usuario</span>
                <strong>
                  {detail.id_usuario === null || detail.id_usuario === undefined
                    ? 'Sin usuario asociado'
                    : `#${detail.id_usuario}`}
                </strong>
              </div>
              <div className="detail-item">
                <span>Usuario</span>
                <strong>
                  {detail.usuario
                    ? `${detail.usuario.nombre} ${detail.usuario.apellido}`.trim()
                    : 'No disponible'}
                </strong>
                {detail.usuario?.correo && (
                  <p
                    style={{
                      marginTop: 4,
                      fontSize: '0.75rem',
                      color: 'var(--muted)',
                    }}
                  >
                    {detail.usuario.correo}
                  </p>
                )}
              </div>
              <div className="detail-item">
                <span>Dirección IP</span>
                <strong>
                  {detail.ip ? (
                    <span className="row" style={{ gap: 6 }}>
                      <Globe size={14} />
                      {detail.ip}
                    </span>
                  ) : (
                    'No registrada'
                  )}
                </strong>
              </div>
              <div className="detail-item">
                <span>Navegador</span>
                <strong>{detail.browser ?? 'No registrado'}</strong>
              </div>
              <div className="detail-item full">
                <span>Fecha y hora</span>
                <strong>{formatDateTime(detail.fecha_hora)}</strong>
              </div>
            </div>

            <div className="info-box">
              <UserRound />
              <div>
                <strong>Datos del usuario resueltos por el backend</strong>
                <p>
                  El registro original guarda solo{' '}
                  <code className="code-inline">id_usuario</code>. El backend
                  agrega el nombre, apellido y correo actuales al consultar los
                  logs, sin duplicar esos datos en{' '}
                  <code className="code-inline">log_acceso</code>.
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
