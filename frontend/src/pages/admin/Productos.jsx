import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BadgePlus,
  Boxes,
  Camera,
  Download,
  Eye,
  ImagePlus,
  Images,
  Layers,
  Package,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
  Upload,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Tabs from '../../components/ui/Tabs'
import Button from '../../components/ui/Button'
import StatCard from '../../components/ui/StatCard'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import DataTable, { Pagination } from '../../components/ui/DataTable'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import FormField from '../../components/ui/FormField'
import StatusBadge from '../../components/ui/StatusBadge'
import ImagePicker from '../../components/ui/ImagePicker'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useProductPhotos } from '../../hooks/useProductPhotos'
import { useToast } from '../../context/ToastContext'
import {
  actualizarProducto,
  crearProducto,
  desactivarProducto,
  listarProductos,
} from '../../services/productosService'
import {
  actualizarPresentacion,
  crearPresentacion,
  desactivarPresentacion,
  listarPresentaciones,
} from '../../services/presentacionesService'
import { listarEmpresas } from '../../services/empresasService'
import { getErrorMessage } from '../../services/api'
import {
  exportPhotos,
  importPhotos,
  photoKeyPresentacion,
  photoKeyProducto,
} from '../../utils/productPhotos'
import { PAGINATION_SIZE, UNIDADES_MEDIDA } from '../../utils/constants'
import {
  formatDate,
  formatMoney,
  formatNumber,
  paginate,
  safeArray,
} from '../../utils/format'

const EMPTY_PRODUCT = {
  id_empresa: '',
  nombre: '',
  categoria: '',
  descripcion: '',
}

const EMPTY_PRESENTATION = {
  id_producto: '',
  nombre_presentacion: '',
  contenido: '',
  unidad_medida: 'litro',
  precio_venta: '',
}

export default function Productos() {
  const toast = useToast()
  const [tab, setTab] = useState('productos')

  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [productos, empresas, presentaciones] = await Promise.all([
        listarProductos(),
        listarEmpresas(),
        listarPresentaciones(),
      ])
      return {
        productos: safeArray(productos),
        empresas: safeArray(empresas),
        presentaciones: safeArray(presentaciones),
      }
    },
    [],
  )

  const [productSearch, setProductSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [productPage, setProductPage] = useState(1)
  const [detailProduct, setDetailProduct] = useState(null)
  const [productModal, setProductModal] = useState(null)
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT)
  const [productErrors, setProductErrors] = useState({})
  const [productSaving, setProductSaving] = useState(false)

  const [presentationSearch, setPresentationSearch] = useState('')
  const [presentationProductFilter, setPresentationProductFilter] = useState('')
  const [presentationPage, setPresentationPage] = useState(1)
  const [presentationModal, setPresentationModal] = useState(null)
  const [presentationForm, setPresentationForm] = useState(EMPTY_PRESENTATION)
  const [presentationErrors, setPresentationErrors] = useState({})
  const [presentationSaving, setPresentationSaving] = useState(false)

  const [confirmState, setConfirmState] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const {
    photos,
    ready: photosReady,
    error: photosError,
    save: savePhoto,
    remove: removePhoto,
    refresh: refreshPhotos,
  } = useProductPhotos()
  const [photoTarget, setPhotoTarget] = useState(null)
  const [photoSaving, setPhotoSaving] = useState(false)
  const [photoImporting, setPhotoImporting] = useState(false)
  const [pendingProductPhoto, setPendingProductPhoto] = useState('')
  const [pendingPresentationPhoto, setPendingPresentationPhoto] = useState('')
  const importInputRef = useRef(null)

  const debouncedProductSearch = useDebouncedValue(productSearch, 250)
  const debouncedPresentationSearch = useDebouncedValue(presentationSearch, 250)

  const productos = data?.productos ?? []
  const empresas = data?.empresas ?? []
  const presentaciones = data?.presentaciones ?? []

  const empresaPorId = useMemo(
    () => new Map(empresas.map((empresa) => [empresa.id_empresa, empresa])),
    [empresas],
  )
  const productoPorId = useMemo(
    () => new Map(productos.map((producto) => [producto.id_producto, producto])),
    [productos],
  )

  const categories = useMemo(
    () => [...new Set(productos.map((producto) => producto.categoria))].sort(),
    [productos],
  )

  useEffect(() => {
    setProductPage(1)
  }, [debouncedProductSearch, categoryFilter])

  useEffect(() => {
    setPresentationPage(1)
  }, [debouncedPresentationSearch, presentationProductFilter])

  const presentationsByProduct = useMemo(() => {
    const map = new Map()
    presentaciones.forEach((presentacion) => {
      const current = map.get(presentacion.id_producto) ?? []
      current.push(presentacion)
      map.set(presentacion.id_producto, current)
    })
    return map
  }, [presentaciones])

  const photoKeyFor = (target) =>
    target?.type === 'producto'
      ? photoKeyProducto(target.entity.id_producto)
      : photoKeyPresentacion(target.entity.id_presentacion)

  const persistPhoto = async (key, dataUrl, options = {}) => {
    const { silent = false } = options
    try {
      if (dataUrl) {
        await savePhoto(key, dataUrl)
        if (!silent) toast.success('Foto de referencia actualizada')
      } else {
        await removePhoto(key)
        if (!silent) toast.success('Foto de referencia eliminada')
      }
      return true
    } catch (photoError) {
      toast.error(getErrorMessage(photoError, 'No se pudo guardar la foto'))
      return false
    }
  }

  const openPhotoManager = (type, entity) => {
    setPhotoTarget({ type, entity })
  }

  const handlePhotoChange = async (dataUrl) => {
    if (!photoTarget) return
    setPhotoSaving(true)
    try {
      await persistPhoto(photoKeyFor(photoTarget), dataUrl)
    } finally {
      setPhotoSaving(false)
    }
  }

  const handleProductFormPhoto = async (dataUrl) => {
    if (productModal?.mode === 'edit') {
      setPhotoSaving(true)
      try {
        await persistPhoto(
          photoKeyProducto(productModal.producto.id_producto),
          dataUrl,
        )
      } finally {
        setPhotoSaving(false)
      }
      return
    }
    setPendingProductPhoto(dataUrl ?? '')
  }

  const handlePresentationFormPhoto = async (dataUrl) => {
    if (presentationModal?.mode === 'edit') {
      setPhotoSaving(true)
      try {
        await persistPhoto(
          photoKeyPresentacion(
            presentationModal.presentacion.id_presentacion,
          ),
          dataUrl,
        )
      } finally {
        setPhotoSaving(false)
      }
      return
    }
    setPendingPresentationPhoto(dataUrl ?? '')
  }

  const handleExportPhotos = async () => {
    try {
      const payload = await exportPhotos()
      const total = Object.keys(payload.photos).length
      if (total === 0) {
        toast.info('Todavía no hay fotos cargadas para exportar')
        return
      }
      const blob = new Blob([JSON.stringify(payload)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `lacteos-plus-fotos-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      toast.success(`Se exportaron ${total} ${total === 1 ? 'foto' : 'fotos'}`)
    } catch (exportError) {
      toast.error(
        getErrorMessage(exportError, 'No se pudieron exportar las fotos'),
      )
    }
  }

  const handleImportPhotos = async (file) => {
    if (!file) return
    setPhotoImporting(true)
    try {
      const text = await file.text()
      const payload = JSON.parse(text)
      const total = await importPhotos(payload)
      await refreshPhotos()
      toast.success(
        `Se importaron ${total} ${total === 1 ? 'foto' : 'fotos'} en este navegador`,
      )
    } catch (importError) {
      toast.error(
        getErrorMessage(importError, 'No se pudo importar el archivo de fotos'),
      )
    } finally {
      setPhotoImporting(false)
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  const filteredProducts = useMemo(() => {
    const term = debouncedProductSearch.trim().toLowerCase()
    return productos.filter((producto) => {
      const matchesTerm =
        !term ||
        producto.nombre.toLowerCase().includes(term) ||
        producto.categoria.toLowerCase().includes(term) ||
        (producto.descripcion ?? '').toLowerCase().includes(term)
      const matchesCategory = !categoryFilter || producto.categoria === categoryFilter
      return matchesTerm && matchesCategory
    })
  }, [productos, debouncedProductSearch, categoryFilter])

  const productsPage = paginate(filteredProducts, productPage, PAGINATION_SIZE)

  const filteredPresentations = useMemo(() => {
    const term = debouncedPresentationSearch.trim().toLowerCase()
    return presentaciones.filter((presentacion) => {
      const producto = productoPorId.get(presentacion.id_producto)
      const matchesTerm =
        !term ||
        (producto?.nombre ?? '').toLowerCase().includes(term) ||
        presentacion.nombre_presentacion.toLowerCase().includes(term) ||
        (presentacion.unidad_medida ?? '').toLowerCase().includes(term)
      const matchesProduct =
        !presentationProductFilter ||
        presentacion.id_producto === Number(presentationProductFilter)
      return matchesTerm && matchesProduct
    })
  }, [presentaciones, productoPorId, debouncedPresentationSearch, presentationProductFilter])

  const presentationsPage = paginate(
    filteredPresentations,
    presentationPage,
    PAGINATION_SIZE,
  )

  const openCreateProduct = () => {
    setProductForm(EMPTY_PRODUCT)
    setProductErrors({})
    setPendingProductPhoto('')
    setProductModal({ mode: 'create' })
  }

  const openEditProduct = (producto) => {
    setProductForm({
      id_empresa: String(producto.id_empresa),
      nombre: producto.nombre,
      categoria: producto.categoria,
      descripcion: producto.descripcion ?? '',
    })
    setProductErrors({})
    setPendingProductPhoto('')
    setProductModal({ mode: 'edit', producto })
  }

  const validateProduct = () => {
    const next = {}
    if (!productForm.id_empresa) next.id_empresa = 'Selecciona la empresa'
    if (!productForm.nombre.trim()) next.nombre = 'El nombre es obligatorio'
    if (!productForm.categoria.trim()) next.categoria = 'La categoría es obligatoria'
    setProductErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSaveProduct = async (event) => {
    event.preventDefault()
    if (!validateProduct()) return
    setProductSaving(true)
    try {
      const payload = {
        id_empresa: Number(productForm.id_empresa),
        nombre: productForm.nombre.trim(),
        categoria: productForm.categoria.trim(),
        descripcion: productForm.descripcion.trim() || null,
      }
      if (productModal?.mode === 'edit') {
        await actualizarProducto(productModal.producto.id_producto, payload)
        toast.success('Producto actualizado correctamente')
      } else {
        const creado = await crearProducto(payload)
        if (pendingProductPhoto && creado?.id_producto) {
          await persistPhoto(
            photoKeyProducto(creado.id_producto),
            pendingProductPhoto,
            { silent: true },
          )
        }
        toast.success('Producto registrado correctamente')
      }
      setProductModal(null)
      setPendingProductPhoto('')
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setProductSaving(false)
    }
  }

  const openCreatePresentation = () => {
    setPresentationForm({
      ...EMPTY_PRESENTATION,
      id_producto: presentationProductFilter || '',
    })
    setPresentationErrors({})
    setPendingPresentationPhoto('')
    setPresentationModal({ mode: 'create' })
  }

  const openEditPresentation = (presentacion) => {
    setPresentationForm({
      id_producto: String(presentacion.id_producto),
      nombre_presentacion: presentacion.nombre_presentacion,
      contenido: String(presentacion.contenido),
      unidad_medida: presentacion.unidad_medida,
      precio_venta: String(presentacion.precio_venta),
    })
    setPresentationErrors({})
    setPendingPresentationPhoto('')
    setPresentationModal({ mode: 'edit', presentacion })
  }

  const validatePresentation = () => {
    const next = {}
    if (!presentationForm.id_producto) next.id_producto = 'Selecciona un producto'
    if (!presentationForm.nombre_presentacion.trim()) {
      next.nombre_presentacion = 'El nombre de la presentación es obligatorio'
    }
    if (!presentationForm.unidad_medida.trim()) {
      next.unidad_medida = 'La unidad de medida es obligatoria'
    }
    const content = Number(presentationForm.contenido)
    const price = Number(presentationForm.precio_venta)
    if (!Number.isFinite(content) || content <= 0) {
      next.contenido = 'El contenido debe ser mayor a cero'
    }
    if (!Number.isFinite(price) || price < 0) {
      next.precio_venta = 'El precio no puede ser negativo'
    }
    setPresentationErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSavePresentation = async (event) => {
    event.preventDefault()
    if (!validatePresentation()) return
    setPresentationSaving(true)
    try {
      const payload = {
        id_producto: Number(presentationForm.id_producto),
        nombre_presentacion: presentationForm.nombre_presentacion.trim(),
        contenido: Number(presentationForm.contenido),
        unidad_medida: presentationForm.unidad_medida.trim(),
        precio_venta: Number(presentationForm.precio_venta),
      }
      if (presentationModal?.mode === 'edit') {
        await actualizarPresentacion(
          presentationModal.presentacion.id_presentacion,
          payload,
        )
        toast.success('Presentación actualizada correctamente')
      } else {
        const creada = await crearPresentacion(payload)
        if (pendingPresentationPhoto && creada?.id_presentacion) {
          await persistPhoto(
            photoKeyPresentacion(creada.id_presentacion),
            pendingPresentationPhoto,
            { silent: true },
          )
        }
        toast.success('Presentación registrada correctamente')
      }
      setPresentationModal(null)
      setPendingPresentationPhoto('')
      await reload({ silent: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setPresentationSaving(false)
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

  const askDeactivateProduct = (producto) => {
    setConfirmState({
      title: `Desactivar ${producto.nombre}`,
      message:
        'El producto dejará de aparecer en el catálogo. Es una baja lógica: no se elimina físicamente. Sus presentaciones no se desactivan automáticamente.',
      confirmLabel: 'Desactivar producto',
      variant: 'danger',
      run: async () => {
        await desactivarProducto(producto.id_producto)
        setDetailProduct(null)
        toast.success('Producto desactivado correctamente')
        await reload({ silent: true })
      },
    })
  }

  const askDeactivatePresentation = (presentacion) => {
    const producto = productoPorId.get(presentacion.id_producto)
    setConfirmState({
      title: `Desactivar ${presentacion.nombre_presentacion}`,
      message: `La presentación de ${producto?.nombre ?? 'producto'} dejará de estar disponible para compras y pedidos. Es una baja lógica.`,
      confirmLabel: 'Desactivar presentación',
      variant: 'danger',
      run: async () => {
        await desactivarPresentacion(presentacion.id_presentacion)
        toast.success('Presentación desactivada correctamente')
        await reload({ silent: true })
      },
    })
  }

  const productColumns = [
    {
      key: 'producto',
      header: 'Producto',
      render: (producto) => (
        <div className="cell-main">
          <span className="cell-avatar">
            <Package size={15} />
          </span>
          <div>
            <span className="cell-title">{producto.nombre}</span>
            <span className="cell-sub">{producto.categoria}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'foto',
      header: 'Foto',
      render: (producto) => {
        const photo = photos[photoKeyProducto(producto.id_producto)]
        return (
          <button
            type="button"
            className={`photo-thumb ${photo ? 'has-image' : ''}`.trim()}
            onClick={(event) => {
              event.stopPropagation()
              openPhotoManager('producto', producto)
            }}
            title={
              photo
                ? 'Cambiar foto de referencia'
                : 'Agregar foto de referencia'
            }
            aria-label={
              photo
                ? `Cambiar foto de ${producto.nombre}`
                : `Agregar foto de ${producto.nombre}`
            }
          >
            {photo ? (
              <img src={photo} alt={`Foto de ${producto.nombre}`} />
            ) : (
              <ImagePlus />
            )}
          </button>
        )
      },
    },
    {
      key: 'empresa',
      header: 'Empresa',
      render: (producto) =>
        empresaPorId.get(producto.id_empresa)?.nombre ?? `Empresa #${producto.id_empresa}`,
    },
    {
      key: 'presentaciones',
      header: 'Presentaciones',
      render: (producto) => (
        <span className="badge badge-blue">
          {(presentationsByProduct.get(producto.id_producto) ?? []).length}
        </span>
      ),
    },
    {
      key: 'descripcion',
      header: 'Descripción',
      render: (producto) => (
        <span
          className="text-muted"
          style={{
            display: 'inline-block',
            maxWidth: 260,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            verticalAlign: 'middle',
          }}
          title={producto.descripcion ?? ''}
        >
          {producto.descripcion || '—'}
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (producto) => <StatusBadge status={producto.activo ? 'ACTIVO' : 'INACTIVO'} />,
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (producto) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              setDetailProduct(producto)
            }}
            title="Ver detalle"
            aria-label={`Ver ${producto.nombre}`}
          >
            <Eye />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              openEditProduct(producto)
            }}
            title="Editar"
            aria-label={`Editar ${producto.nombre}`}
          >
            <Pencil />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={(event) => {
              event.stopPropagation()
              askDeactivateProduct(producto)
            }}
            title="Desactivar"
            aria-label={`Desactivar ${producto.nombre}`}
          >
            <Trash2 />
          </button>
        </div>
      ),
    },
  ]

  const presentationColumns = [
    {
      key: 'presentacion',
      header: 'Presentación',
      render: (presentacion) => (
        <div>
          <span className="cell-title">
            {productoPorId.get(presentacion.id_producto)?.nombre ?? 'Producto'}
          </span>
          <span className="cell-sub">{presentacion.nombre_presentacion}</span>
        </div>
      ),
    },
    {
      key: 'foto',
      header: 'Foto',
      render: (presentacion) => {
        const photo = photos[photoKeyPresentacion(presentacion.id_presentacion)]
        const productoNombre =
          productoPorId.get(presentacion.id_producto)?.nombre ?? 'Producto'
        return (
          <button
            type="button"
            className={`photo-thumb ${photo ? 'has-image' : ''}`.trim()}
            onClick={() => openPhotoManager('presentacion', presentacion)}
            title={
              photo
                ? 'Cambiar foto de la presentación'
                : 'Agregar foto de la presentación'
            }
            aria-label={
              photo
                ? `Cambiar foto de ${productoNombre} ${presentacion.nombre_presentacion}`
                : `Agregar foto de ${productoNombre} ${presentacion.nombre_presentacion}`
            }
          >
            {photo ? (
              <img
                src={photo}
                alt={`${productoNombre} ${presentacion.nombre_presentacion}`}
              />
            ) : (
              <ImagePlus />
            )}
          </button>
        )
      },
    },
    {
      key: 'contenido',
      header: 'Contenido',
      render: (presentacion) => (
        <span>
          {Number(presentacion.contenido)} {presentacion.unidad_medida}
        </span>
      ),
    },
    {
      key: 'precio',
      header: 'Precio de venta',
      render: (presentacion) => <strong>{formatMoney(presentacion.precio_venta)}</strong>,
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (presentacion) => (
        <StatusBadge status={presentacion.activo ? 'ACTIVO' : 'INACTIVO'} />
      ),
    },
    {
      key: 'acciones',
      header: '',
      className: 'text-right',
      render: (presentacion) => (
        <div className="cell-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => openEditPresentation(presentacion)}
            title="Editar presentación"
            aria-label={`Editar ${presentacion.nombre_presentacion}`}
          >
            <Pencil />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => askDeactivatePresentation(presentacion)}
            title="Desactivar presentación"
            aria-label={`Desactivar ${presentacion.nombre_presentacion}`}
          >
            <Trash2 />
          </button>
        </div>
      ),
    },
  ]

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="Productos y presentaciones" subtitle="Cargando catálogo..." />
        <div className="card card-pad">
          <Loading message="Consultando productos, empresas y presentaciones..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader title="Productos y presentaciones" subtitle="Administra el catálogo." />
        <ErrorMessage message={error} onRetry={reload} />
      </div>
    )
  }

  const detailPresentations = detailProduct
    ? presentationsByProduct.get(detailProduct.id_producto) ?? []
    : []
  const detailProductPhoto = detailProduct
    ? photos[photoKeyProducto(detailProduct.id_producto)] ?? ''
    : ''
  const photoTargetPhoto = photoTarget
    ? photos[photoKeyFor(photoTarget)] ?? ''
    : ''

  return (
    <div className="page">
      <PageHeader
        title="Productos y presentaciones"
        subtitle="Administra el catálogo de productos lácteos y sus precios de venta."
        actions={
          <Tabs
            active={tab}
            onChange={setTab}
            ariaLabel="Secciones de catálogo"
            tabs={[
              { key: 'productos', label: 'Productos', icon: Package },
              { key: 'presentaciones', label: 'Presentaciones', icon: Layers },
            ]}
          />
        }
      />

      <div className="photo-notice">
        <span className="photo-notice-icon">
          <Images />
        </span>
        <div className="photo-notice-text">
          <strong>Fotos de referencia del catálogo</strong>
          <p>
            Las fotos se guardan en este navegador, no en la base de datos,
            porque el backend todavía no tiene un campo de imagen ni carga de
            archivos. Usa Exportar/Importar para trasladarlas a otro equipo.
          </p>
        </div>
        <div className="photo-notice-actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportPhotos}
            disabled={!photosReady || photoImporting}
          >
            <Download />
            Exportar
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => importInputRef.current?.click()}
            loading={photoImporting}
          >
            <Upload />
            Importar
          </Button>
        </div>
      </div>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        onChange={(event) => handleImportPhotos(event.target.files?.[0])}
      />
      {photosError && (
        <div className="warning-box">
          <Images />
          <div>
            <strong>No se pudieron cargar las fotos</strong>
            <p>{photosError}</p>
          </div>
        </div>
      )}

      {tab === 'productos' && (
        <>
          <section className="stat-grid">
            <StatCard
              icon={Package}
              label="Productos activos"
              value={formatNumber(productos.length)}
              hint="El backend solo devuelve productos activos"
              tone="blue"
            />
            <StatCard
              icon={Tags}
              label="Categorías"
              value={formatNumber(categories.length)}
              hint="Categorías en uso"
              tone="violet"
            />
            <StatCard
              icon={Layers}
              label="Presentaciones activas"
              value={formatNumber(presentaciones.length)}
              hint="Disponibles para compra y venta"
              tone="green"
            />
            <StatCard
              icon={Boxes}
              label="Empresas proveedoras"
              value={formatNumber(empresas.length)}
              hint="Empresas activas"
              tone="amber"
            />
          </section>

          <section className="card card-pad">
            <div className="table-toolbar">
              <SearchBar
                value={productSearch}
                onChange={setProductSearch}
                placeholder="Buscar por nombre, categoría o descripción"
                ariaLabel="Buscar productos"
              />
              <FilterBar>
                <FormField label="Categoría" htmlFor="categoryFilter">
                  <select
                    id="categoryFilter"
                    className="select"
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                  >
                    <option value="">Todas</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </FormField>
                {(productSearch || categoryFilter) && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setProductSearch('')
                      setCategoryFilter('')
                    }}
                  >
                    Limpiar
                  </Button>
                )}
              </FilterBar>
              <Button variant="primary" onClick={openCreateProduct}>
                <BadgePlus />
                Nuevo producto
              </Button>
            </div>

            <DataTable
              columns={productColumns}
              rows={productsPage.items}
              keyField="id_producto"
              emptyIcon={Package}
              emptyTitle="Sin productos"
              emptyMessage="Registra el primer producto para comenzar el catálogo."
              ariaLabel="Listado de productos"
              onRowClick={setDetailProduct}
              footer={
                <Pagination
                  page={productsPage.page}
                  totalPages={productsPage.totalPages}
                  onChange={setProductPage}
                  total={productsPage.total}
                  pageSize={PAGINATION_SIZE}
                />
              }
            />
          </section>
        </>
      )}

      {tab === 'presentaciones' && (
        <section className="card card-pad">
          <div className="table-toolbar">
            <SearchBar
              value={presentationSearch}
              onChange={setPresentationSearch}
              placeholder="Buscar por producto, presentación o unidad"
              ariaLabel="Buscar presentaciones"
            />
            <FilterBar>
              <FormField label="Producto" htmlFor="presentationProductFilter">
                <select
                  id="presentationProductFilter"
                  className="select"
                  value={presentationProductFilter}
                  onChange={(event) => setPresentationProductFilter(event.target.value)}
                >
                  <option value="">Todos</option>
                  {productos.map((producto) => (
                    <option key={producto.id_producto} value={producto.id_producto}>
                      {producto.nombre}
                    </option>
                  ))}
                </select>
              </FormField>
              {(presentationSearch || presentationProductFilter) && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setPresentationSearch('')
                    setPresentationProductFilter('')
                  }}
                >
                  Limpiar
                </Button>
              )}
            </FilterBar>
            <Button variant="primary" onClick={openCreatePresentation}>
              <Plus />
              Nueva presentación
            </Button>
          </div>

          <DataTable
            columns={presentationColumns}
            rows={presentationsPage.items}
            keyField="id_presentacion"
            emptyIcon={Layers}
            emptyTitle="Sin presentaciones"
            emptyMessage="Agrega presentaciones y precios para poder vender los productos."
            ariaLabel="Listado de presentaciones"
            footer={
              <Pagination
                page={presentationsPage.page}
                totalPages={presentationsPage.totalPages}
                onChange={setPresentationPage}
                total={presentationsPage.total}
                pageSize={PAGINATION_SIZE}
              />
            }
          />
        </section>
      )}

      <Modal
        open={Boolean(productModal)}
        onClose={() => setProductModal(null)}
        title={productModal?.mode === 'edit' ? 'Editar producto' : 'Nuevo producto'}
        subtitle="Los campos marcados con * son obligatorios."
        footer={
          <>
            <Button variant="secondary" onClick={() => setProductModal(null)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSaveProduct} loading={productSaving}>
              Guardar producto
            </Button>
          </>
        }
      >
        <form className="form-grid" onSubmit={handleSaveProduct}>
          <FormField label="Empresa" htmlFor="productEmpresa" error={productErrors.id_empresa} required>
            <select
              id="productEmpresa"
              className={`select ${productErrors.id_empresa ? 'is-invalid' : ''}`}
              value={productForm.id_empresa}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  id_empresa: event.target.value,
                }))
              }
            >
              <option value="">Selecciona una empresa</option>
              {empresas.map((empresa) => (
                <option key={empresa.id_empresa} value={empresa.id_empresa}>
                  {empresa.nombre}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Categoría" htmlFor="productCategoria" error={productErrors.categoria} required>
            <input
              id="productCategoria"
              className={`input ${productErrors.categoria ? 'is-invalid' : ''}`}
              value={productForm.categoria}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  categoria: event.target.value,
                }))
              }
              placeholder="Leche, yogur, queso..."
              list="categorias-existentes"
            />
            <datalist id="categorias-existentes">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </FormField>
          <FormField
            label="Nombre"
            htmlFor="productNombre"
            error={productErrors.nombre}
            className="field-full"
            required
          >
            <input
              id="productNombre"
              className={`input ${productErrors.nombre ? 'is-invalid' : ''}`}
              value={productForm.nombre}
              onChange={(event) =>
                setProductForm((current) => ({ ...current, nombre: event.target.value }))
              }
              placeholder="Nombre del producto"
            />
          </FormField>
          <FormField label="Descripción" htmlFor="productDescripcion" className="field-full">
            <textarea
              id="productDescripcion"
              className="textarea"
              value={productForm.descripcion}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  descripcion: event.target.value,
                }))
              }
              placeholder="Descripción opcional del producto"
            />
          </FormField>
          <FormField
            label="Foto de referencia"
            htmlFor="productPhoto"
            className="field-full"
            hint={
              productModal?.mode === 'edit'
                ? 'Se guarda en este navegador. Puedes cambiarla cuando cambie la presentación.'
                : 'La foto se guardará al crear el producto.'
            }
          >
            <ImagePicker
              id="productPhoto"
              value={
                productModal?.mode === 'edit'
                  ? photos[photoKeyProducto(productModal.producto.id_producto)] ?? ''
                  : pendingProductPhoto
              }
              onChange={handleProductFormPhoto}
              label="Foto del producto"
              disabled={photoSaving}
            />
          </FormField>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.nombre}
        subtitle={detailProduct ? `${detailProduct.categoria} · Producto #${detailProduct.id_producto}` : ''}
        size="lg"
        footer={
          detailProduct ? (
            <>
              <Button variant="secondary" onClick={() => setDetailProduct(null)}>
                Cerrar
              </Button>
              <Button variant="primary" onClick={() => openEditProduct(detailProduct)}>
                <Pencil />
                Editar producto
              </Button>
            </>
          ) : null
        }
      >
        {detailProduct && (
          <div className="stack">
            <div className="detail-grid">
              <div className="detail-item">
                <span>Empresa</span>
                <strong>
                  {empresaPorId.get(detailProduct.id_empresa)?.nombre ??
                    `Empresa #${detailProduct.id_empresa}`}
                </strong>
              </div>
              <div className="detail-item">
                <span>Estado</span>
                <StatusBadge status={detailProduct.activo ? 'ACTIVO' : 'INACTIVO'} />
              </div>
              <div className="detail-item">
                <span>Foto de referencia</span>
                <div className="detail-photo">
                  {detailProductPhoto ? (
                    <img
                      src={detailProductPhoto}
                      alt={`Foto de ${detailProduct.nombre}`}
                    />
                  ) : (
                    <span className="detail-photo-empty">Sin foto</span>
                  )}
                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() => openPhotoManager('producto', detailProduct)}
                  >
                    <Camera />
                    {detailProductPhoto ? 'Cambiar' : 'Agregar'}
                  </Button>
                </div>
              </div>
              <div className="detail-item">
                <span>Fecha de registro</span>
                <strong>{formatDate(detailProduct.fecha_registro)}</strong>
              </div>
              <div className="detail-item">
                <span>Presentaciones activas</span>
                <strong>{detailPresentations.length}</strong>
              </div>
              <div className="detail-item full">
                <span>Descripción</span>
                <strong>{detailProduct.descripcion ?? 'Sin descripción'}</strong>
              </div>
            </div>

            <div>
              <div className="section-title">
                <h2>Presentaciones y precios</h2>
                <Button variant="soft" size="sm" onClick={() => {
                  setDetailProduct(null)
                  openCreatePresentation()
                }}>
                  <Plus />
                  Agregar presentación
                </Button>
              </div>
              {detailPresentations.length === 0 ? (
                <div className="info-box">
                  <Layers />
                  <div>
                    <strong>Sin presentaciones activas</strong>
                    <p>
                      Este producto no podrá venderse hasta que tenga al menos una presentación con
                      precio.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table" style={{ minWidth: 560 }}>
                    <thead>
                      <tr>
                        <th>Presentación</th>
                        <th>Foto</th>
                        <th>Contenido</th>
                        <th>Precio</th>
                        <th style={{ textAlign: 'right' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailPresentations.map((presentacion) => {
                        const presentacionPhoto =
                          photos[photoKeyPresentacion(presentacion.id_presentacion)]
                        return (
                          <tr key={presentacion.id_presentacion}>
                            <td>{presentacion.nombre_presentacion}</td>
                            <td>
                              <button
                                type="button"
                                className={`photo-thumb photo-thumb-sm ${
                                  presentacionPhoto ? 'has-image' : ''
                                }`.trim()}
                                onClick={() =>
                                  openPhotoManager('presentacion', presentacion)
                                }
                                title={
                                  presentacionPhoto
                                    ? 'Cambiar foto de la presentación'
                                    : 'Agregar foto de la presentación'
                                }
                                aria-label={`Foto de ${presentacion.nombre_presentacion}`}
                              >
                                {presentacionPhoto ? (
                                  <img
                                    src={presentacionPhoto}
                                    alt={presentacion.nombre_presentacion}
                                  />
                                ) : (
                                  <ImagePlus />
                                )}
                              </button>
                            </td>
                            <td>
                              {Number(presentacion.contenido)} {presentacion.unidad_medida}
                            </td>
                            <td>
                              <strong>{formatMoney(presentacion.precio_venta)}</strong>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn btn-sm btn-soft"
                                onClick={() => {
                                  setDetailProduct(null)
                                  openEditPresentation(presentacion)
                                }}
                              >
                                <Pencil />
                                Editar
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(presentationModal)}
        onClose={() => setPresentationModal(null)}
        title={
          presentationModal?.mode === 'edit' ? 'Editar presentación' : 'Nueva presentación'
        }
        subtitle="El precio de venta se usa al registrar pedidos."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPresentationModal(null)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleSavePresentation}
              loading={presentationSaving}
            >
              Guardar presentación
            </Button>
          </>
        }
      >
        <form className="form-grid" onSubmit={handleSavePresentation}>
          <FormField
            label="Producto"
            htmlFor="presentationProduct"
            error={presentationErrors.id_producto}
            className="field-full"
            required
          >
            <select
              id="presentationProduct"
              className={`select ${presentationErrors.id_producto ? 'is-invalid' : ''}`}
              value={presentationForm.id_producto}
              onChange={(event) =>
                setPresentationForm((current) => ({
                  ...current,
                  id_producto: event.target.value,
                }))
              }
            >
              <option value="">Selecciona un producto</option>
              {productos.map((producto) => (
                <option key={producto.id_producto} value={producto.id_producto}>
                  {producto.nombre}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Nombre de la presentación"
            htmlFor="presentationName"
            error={presentationErrors.nombre_presentacion}
            className="field-full"
            required
          >
            <input
              id="presentationName"
              className={`input ${presentationErrors.nombre_presentacion ? 'is-invalid' : ''}`}
              value={presentationForm.nombre_presentacion}
              onChange={(event) =>
                setPresentationForm((current) => ({
                  ...current,
                  nombre_presentacion: event.target.value,
                }))
              }
              placeholder="Botella 1 L, bolsa 500 ml, caja 12 unidades..."
            />
          </FormField>
          <FormField
            label="Contenido"
            htmlFor="presentationContent"
            error={presentationErrors.contenido}
            required
          >
            <input
              id="presentationContent"
              type="number"
              min="0.01"
              step="0.01"
              className={`input ${presentationErrors.contenido ? 'is-invalid' : ''}`}
              value={presentationForm.contenido}
              onChange={(event) =>
                setPresentationForm((current) => ({
                  ...current,
                  contenido: event.target.value,
                }))
              }
            />
          </FormField>
          <FormField
            label="Unidad de medida"
            htmlFor="presentationUnit"
            error={presentationErrors.unidad_medida}
            required
          >
            <select
              id="presentationUnit"
              className={`select ${presentationErrors.unidad_medida ? 'is-invalid' : ''}`}
              value={presentationForm.unidad_medida}
              onChange={(event) =>
                setPresentationForm((current) => ({
                  ...current,
                  unidad_medida: event.target.value,
                }))
              }
            >
              {UNIDADES_MEDIDA.map((unidad) => (
                <option key={unidad} value={unidad}>
                  {unidad}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Precio de venta"
            htmlFor="presentationPrice"
            error={presentationErrors.precio_venta}
            className="field-full"
            hint="Monto en bolivianos, mayor o igual a cero."
            required
          >
            <input
              id="presentationPrice"
              type="number"
              min="0"
              step="0.01"
              className={`input ${presentationErrors.precio_venta ? 'is-invalid' : ''}`}
              value={presentationForm.precio_venta}
              onChange={(event) =>
                setPresentationForm((current) => ({
                  ...current,
                  precio_venta: event.target.value,
                }))
              }
              placeholder="0.00"
            />
          </FormField>
          <div className="warning-box field-full">
            <Search />
            <div>
              <strong>El precio se toma al crear el pedido</strong>
              <p>
                Cambiar el precio aquí no modifica pedidos ya registrados. Las ventas históricas
                conservan su precio unitario.
              </p>
            </div>
          </div>
          <FormField
            label="Foto de la presentación"
            htmlFor="presentationPhoto"
            className="field-full"
            hint="Muestra el envase físico que verá el cliente en el catálogo."
          >
            <ImagePicker
              id="presentationPhoto"
              value={
                presentationModal?.mode === 'edit'
                  ? photos[
                      photoKeyPresentacion(
                        presentationModal.presentacion.id_presentacion,
                      )
                    ] ?? ''
                  : pendingPresentationPhoto
              }
              onChange={handlePresentationFormPhoto}
              label="Foto de la presentación"
              disabled={photoSaving}
            />
          </FormField>
        </form>
      </Modal>

      <Modal
        open={Boolean(photoTarget)}
        onClose={() => setPhotoTarget(null)}
        title={
          photoTarget?.type === 'producto'
            ? `Foto de ${photoTarget.entity.nombre}`
            : `Foto de ${photoTarget?.entity?.nombre_presentacion ?? 'la presentación'}`
        }
        subtitle="Esta imagen se muestra como referencia física del producto."
        footer={
          <Button variant="secondary" onClick={() => setPhotoTarget(null)}>
            Cerrar
          </Button>
        }
      >
        {photoTarget && (
          <div className="photo-manager">
            <ImagePicker
              id="photoManagerPicker"
              value={photoTargetPhoto}
              onChange={handlePhotoChange}
              label={
                photoTarget.type === 'producto'
                  ? 'Foto del producto'
                  : 'Foto de la presentación'
              }
              hint="Arrastra una imagen o haz clic para seleccionarla"
              disabled={photoSaving}
            />

            {photoTarget.type === 'presentacion' && (
              <div className="photo-manager-meta">
                <span>Producto</span>
                <strong>
                  {productoPorId.get(photoTarget.entity.id_producto)?.nombre ??
                    'Producto'}
                </strong>
                <span>Contenido</span>
                <strong>
                  {Number(photoTarget.entity.contenido)}{' '}
                  {photoTarget.entity.unidad_medida}
                </strong>
              </div>
            )}

            <div className="info-box">
              <Images />
              <div>
                <strong>Almacenamiento local</strong>
                <p>
                  La foto se guarda en este navegador porque el backend no tiene
                  un campo de imagen. Si cambia la presentación, actualiza la
                  foto aquí. Usa Exportar/Importar para copiarla a otro equipo.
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
