import { useEffect, useMemo, useState } from 'react'
import {
  Boxes,
  Building2,
  ImageOff,
  Layers,
  Package,
  Tags,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import FormField from '../../components/ui/FormField'
import Button from '../../components/ui/Button'
import { ErrorMessage, Loading } from '../../components/ui/Feedback'
import { useApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useProductPhotos } from '../../hooks/useProductPhotos'
import { listarProductos } from '../../services/productosService'
import { listarPresentaciones } from '../../services/presentacionesService'
import { listarEmpresas } from '../../services/empresasService'
import {
  photoKeyPresentacion,
  photoKeyProducto,
} from '../../utils/productPhotos'
import { formatMoney, formatNumber, safeArray } from '../../utils/format'

export default function Catalogo() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const debouncedSearch = useDebouncedValue(search, 250)

  const { photos } = useProductPhotos()

  const { data, loading, error, reload } = useApiResource(
    async () => {
      const [productos, presentaciones, empresas] = await Promise.all([
        listarProductos(),
        listarPresentaciones(),
        listarEmpresas(),
      ])
      return {
        productos: safeArray(productos),
        presentaciones: safeArray(presentaciones),
        empresas: safeArray(empresas),
      }
    },
    [],
  )

  useEffect(() => {
    document.title = 'Catálogo de productos | Lácteos Plus'
  }, [])

  const productos = data?.productos ?? []
  const presentaciones = data?.presentaciones ?? []
  const empresas = data?.empresas ?? []

  const productoPorId = useMemo(
    () => new Map(productos.map((producto) => [producto.id_producto, producto])),
    [productos],
  )
  const empresaPorId = useMemo(
    () => new Map(empresas.map((empresa) => [empresa.id_empresa, empresa])),
    [empresas],
  )
  const categories = useMemo(
    () => [...new Set(productos.map((producto) => producto.categoria))].sort(),
    [productos],
  )

  const groups = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    const map = new Map()

    presentaciones.forEach((presentacion) => {
      const producto = productoPorId.get(presentacion.id_producto)
      if (!producto) return
      if (category && producto.categoria !== category) return

      const empresa = empresaPorId.get(producto.id_empresa)
      const haystack = [
        producto.nombre,
        producto.categoria,
        presentacion.nombre_presentacion,
        presentacion.unidad_medida,
        empresa?.nombre ?? '',
      ]
        .join(' ')
        .toLowerCase()

      if (term && !haystack.includes(term)) return

      const current = map.get(producto.id_producto) ?? {
        producto,
        presentaciones: [],
      }
      current.presentaciones.push(presentacion)
      map.set(producto.id_producto, current)
    })

    return [...map.values()].sort((left, right) =>
      left.producto.nombre.localeCompare(right.producto.nombre),
    )
  }, [presentaciones, productoPorId, empresaPorId, category, debouncedSearch])

  const totalPresentaciones = groups.reduce(
    (total, group) => total + group.presentaciones.length,
    0,
  )

  if (loading) {
    return (
      <div className="page">
        <PageHeader
          title="Catálogo de productos"
          subtitle="Cargando presentaciones y fotos de referencia..."
        />
        <div className="card card-pad">
          <Loading message="Consultando productos, presentaciones y empresas..." />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader
          title="Catálogo de productos"
          subtitle="Consulta las presentaciones disponibles."
        />
        <ErrorMessage message={error} onRetry={reload} />
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Catálogo de productos"
        subtitle="Conoce cómo se ve físicamente cada presentación antes de comprar."
      />

      <section className="catalog-hero">
        <div>
          <h2>Presentaciones publicadas</h2>
          <p>
            Cada ficha muestra el envase, el contenido, la unidad de medida y el
            precio de venta registrado por el administrador.
          </p>
        </div>
        <span className="badge badge-blue">
          <Layers />
          {formatNumber(totalPresentaciones)} presentaciones
        </span>
      </section>

      <section className="stat-grid">
        <StatCard
          icon={Package}
          label="Productos"
          value={formatNumber(groups.length)}
          hint="Con presentaciones en el catálogo"
          tone="blue"
        />
        <StatCard
          icon={Layers}
          label="Presentaciones"
          value={formatNumber(totalPresentaciones)}
          hint="Disponibles para consulta"
          tone="green"
        />
        <StatCard
          icon={Tags}
          label="Categorías"
          value={formatNumber(categories.length)}
          hint="Categorías registradas"
          tone="violet"
        />
        <StatCard
          icon={Building2}
          label="Empresas"
          value={formatNumber(empresas.length)}
          hint="Proveedores del catálogo"
          tone="amber"
        />
      </section>

      <section className="card card-pad">
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar producto, presentación o empresa"
            ariaLabel="Buscar en el catálogo"
          />
          <FilterBar>
            <FormField label="Categoría" htmlFor="catalogCategory">
              <select
                id="catalogCategory"
                className="select"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">Todas</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormField>
            {(search || category) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setCategory('')
                }}
              >
                Limpiar
              </Button>
            )}
          </FilterBar>
        </div>

        {groups.length === 0 ? (
          <div className="catalog-empty">
            <Boxes />
            <strong>Sin presentaciones para mostrar</strong>
            <p>
              No hay productos que coincidan con la búsqueda o todavía no se
              registraron presentaciones activas.
            </p>
          </div>
        ) : (
          <div className="catalog-groups">
            {groups.map(({ producto, presentaciones: items }) => {
              const productPhoto = photos[photoKeyProducto(producto.id_producto)]
              const empresa = empresaPorId.get(producto.id_empresa)

              return (
                <section className="catalog-group" key={producto.id_producto}>
                  <header className="catalog-group-head">
                    <span className="catalog-group-cover">
                      {productPhoto ? (
                        <img
                          src={productPhoto}
                          alt={`Foto de ${producto.nombre}`}
                          loading="lazy"
                        />
                      ) : (
                        <Package />
                      )}
                    </span>
                    <div className="catalog-group-text">
                      <h3>{producto.nombre}</h3>
                      <p>
                        {producto.categoria}
                        {empresa?.nombre ? ` · ${empresa.nombre}` : ''}
                      </p>
                    </div>
                    <span className="badge badge-blue">
                      {items.length}{' '}
                      {items.length === 1 ? 'presentación' : 'presentaciones'}
                    </span>
                  </header>

                  <div className="catalog-grid">
                    {items.map((presentacion) => {
                      const ownPhoto =
                        photos[photoKeyPresentacion(presentacion.id_presentacion)]
                      const photo = ownPhoto || productPhoto

                      return (
                        <article
                          className="catalog-card"
                          key={presentacion.id_presentacion}
                        >
                          <div className="catalog-photo">
                            {photo ? (
                              <img
                                src={photo}
                                alt={`${producto.nombre} ${presentacion.nombre_presentacion}`}
                                loading="lazy"
                              />
                            ) : (
                              <div className="catalog-photo-empty">
                                <ImageOff />
                                <span>Sin foto de referencia</span>
                              </div>
                            )}
                            {!ownPhoto && productPhoto && (
                              <span className="catalog-photo-tag">
                                Foto del producto
                              </span>
                            )}
                          </div>
                          <div className="catalog-body">
                            <span className="catalog-presentation">
                              {presentacion.nombre_presentacion}
                            </span>
                            <div className="catalog-meta">
                              <span className="badge badge-blue">
                                {Number(presentacion.contenido)}{' '}
                                {presentacion.unidad_medida}
                              </span>
                              <strong>
                                {formatMoney(presentacion.precio_venta)}
                              </strong>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </section>

      <div className="info-box">
        <ImageOff />
        <div>
          <strong>Sobre las fotos de referencia</strong>
          <p>
            Las fotos se guardan en el navegador donde el administrador las
            cargó, porque el backend todavía no almacena imágenes. Si no ves una
            foto, pide al administrador que la agregue en este mismo equipo o
            que importe el archivo de fotos.
          </p>
        </div>
      </div>
    </div>
  )
}
