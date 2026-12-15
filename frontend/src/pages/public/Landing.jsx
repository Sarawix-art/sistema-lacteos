import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Building2,
  ImageOff,
  KeyRound,
  LockKeyhole,
  MapPin,
  Package,
  Phone,
  ScrollText,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
  UserPlus,
  Users,
} from 'lucide-react'
import agencyImage from '../../assets/agencia-lacteos.svg'
import { useAuth } from '../../context/AuthContext'
import { useApiResource } from '../../hooks/useApiResource'
import { useProductPhotos } from '../../hooks/useProductPhotos'
import { homeForRole } from '../../routes/ProtectedRoute'
import { listarPresentaciones } from '../../services/presentacionesService'
import { listarProductos } from '../../services/productosService'
import {
  photoKeyPresentacion,
  photoKeyProducto,
} from '../../utils/productPhotos'
import { formatMoney, safeArray } from '../../utils/format'
import { AGENCY } from '../../utils/agency'

const MODULES = [
  {
    icon: ShoppingCart,
    title: 'Ventas y facturación',
    description:
      'Registra pedidos, confirma pagos y emite facturas con control de estados y numeración.',
  },
  {
    icon: Truck,
    title: 'Compras',
    description:
      'Compras a empresas proveedoras, recepción de mercadería y anulación con actualización de inventario.',
  },
  {
    icon: Boxes,
    title: 'Inventario',
    description:
      'Existencias por presentación, stock mínimo y alertas de stock bajo para decidir a tiempo.',
  },
  {
    icon: Package,
    title: 'Productos',
    description:
      'Catálogo de productos lácteos y presentaciones con precios, unidades de medida y baja lógica.',
  },
  {
    icon: Users,
    title: 'Clientes',
    description:
      'Registro de clientes con CI, contacto y dirección, con o sin cuenta de acceso al portal.',
  },
  {
    icon: BarChart3,
    title: 'Reportes',
    description:
      'Indicadores de ventas, compras, inventario y clientes calculados con la información del sistema.',
  },
  {
    icon: Building2,
    title: 'Empresas y agencias',
    description:
      'Administra empresas proveedoras y agencias de distribución con sus datos de contacto.',
  },
  {
    icon: ScrollText,
    title: 'Logs de acceso',
    description:
      'Auditoría de ingresos, salidas e intentos fallidos de inicio de sesión.',
  },
  {
    icon: ShieldCheck,
    title: 'Seguridad',
    description:
      'Autenticación con JWT, roles de administrador y cliente, y recuperación de contraseña por correo.',
  },
]

const AGENCY_HIGHLIGHTS = [
  { icon: Truck, label: 'Distribución de lácteos' },
  { icon: Package, label: 'Catálogo por presentaciones' },
  { icon: Phone, label: 'Atención directa' },
]

const MAX_RECOMMENDED = 4

function buildRecommended(productos, presentaciones) {
  const presentationByProduct = new Map()

  for (const presentacion of presentaciones) {
    if (!presentationByProduct.has(presentacion.id_producto)) {
      presentationByProduct.set(presentacion.id_producto, presentacion)
    }
  }

  const picks = []

  for (const producto of productos) {
    const presentacion = presentationByProduct.get(producto.id_producto)
    if (!presentacion) continue

    picks.push({ producto, presentacion })
    if (picks.length >= MAX_RECOMMENDED) break
  }

  return picks
}

export default function Landing() {
  const { isAuthenticated, usuario } = useAuth()
  const panelPath = homeForRole(usuario?.rol)
  const { photos } = useProductPhotos()

  const {
    data: catalog,
    loading: catalogLoading,
    error: catalogError,
    reload: reloadCatalog,
  } = useApiResource(async () => {
    const [productos, presentaciones] = await Promise.all([
      listarProductos(),
      listarPresentaciones(),
    ])
    return {
      productos: safeArray(productos),
      presentaciones: safeArray(presentaciones),
    }
  }, [])

  const recommended = useMemo(
    () =>
      buildRecommended(
        catalog?.productos ?? [],
        catalog?.presentaciones ?? [],
      ),
    [catalog],
  )

  const catalogButton = isAuthenticated ? (
    <Link to={panelPath} className="btn btn-secondary">
      <ArrowRight />
      Ir a mi panel
    </Link>
  ) : (
    <Link to="/login" className="btn btn-secondary">
      <LockKeyhole />
      Iniciar sesión para ver el catálogo
    </Link>
  )

  useEffect(() => {
    document.title = 'Lácteos Plus | Agencia distribuidora de lácteos'
  }, [])

  return (
    <>
      <section className="public-hero" id="inicio">
        <div className="public-hero-inner">
          <div>
            <span className="public-eyebrow">
              <Sparkles />
              Agencia distribuidora
            </span>
            <h1>Lácteos Plus, tu agencia de confianza.</h1>
            <p className="public-lead">
              Conoce nuestra agencia, contáctanos y descubre una selección del
              catálogo de productos lácteos. La operación completa de inventario,
              compras, ventas y facturación también vive aquí.
            </p>

            <div className="public-hero-actions">
              <a href={AGENCY.phoneHref} className="btn btn-primary btn-lg">
                <Phone />
                Llamar a la agencia
              </a>
              <a
                href={AGENCY.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-lg"
              >
                <MapPin />
                Cómo llegar
              </a>
              {!isAuthenticated && (
                <Link to="/registro" className="btn btn-secondary btn-lg">
                  <UserPlus />
                  Crear cuenta
                </Link>
              )}
            </div>

            <p className="public-hero-note">
              <ShieldCheck />
              Teléfono {AGENCY.phoneDisplay} · {AGENCY.city}
            </p>
          </div>

          <aside
            className="public-agency-visual"
            aria-label="Imagen de la agencia Lácteos Plus"
          >
            <div className="public-agency-visual-frame">
              <img
                src={agencyImage}
                alt="Fachada de la agencia distribuidora Lácteos Plus"
              />
              <span className="public-agency-visual-tag">
                <Building2 />
                Agencia Lácteos Plus
              </span>
            </div>
            <div className="public-agency-visual-foot">
              <div>
                <strong>{AGENCY.name}</strong>
                <span>Distribución de productos lácteos</span>
              </div>
              <div className="public-agency-visual-actions">
                <a
                  href={AGENCY.phoneHref}
                  aria-label={`Llamar al ${AGENCY.phoneDisplay}`}
                >
                  <Phone />
                </a>
                <a
                  href={AGENCY.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Abrir la ubicación de la agencia en Google Maps"
                >
                  <MapPin />
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="public-section public-agency" id="agencia">
        <div className="public-container public-agency-inner">
          <div className="public-agency-copy">
            <span className="public-kicker">Nuestra agencia</span>
            <h2>Atención directa desde nuestra agencia distribuidora.</h2>
            <p>
              Comunícate con nosotros para consultar productos, presentaciones y
              coordinar tu pedido. La agencia atiende en {AGENCY.city}; abre la
              ubicación exacta en Google Maps.
            </p>

            <ul className="public-agency-highlights">
              {AGENCY_HIGHLIGHTS.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.label}>
                    <Icon />
                    {item.label}
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="public-contact-card">
            <h3>Datos de contacto</h3>

            <a href={AGENCY.phoneHref} className="public-contact-row">
              <span className="public-contact-icon">
                <Phone />
              </span>
              <span className="public-contact-text">
                <small>Teléfono</small>
                <strong>{AGENCY.phoneDisplay}</strong>
              </span>
              <ArrowRight />
            </a>

            <a
              href={AGENCY.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="public-contact-row"
            >
              <span className="public-contact-icon">
                <MapPin />
              </span>
              <span className="public-contact-text">
                <small>Dirección y ubicación</small>
                <strong>{AGENCY.city}</strong>
              </span>
              <ArrowRight />
            </a>

            <div className="public-contact-actions">
              <a href={AGENCY.phoneHref} className="btn btn-primary">
                <Phone />
                Llamar ahora
              </a>
              <a
                href={AGENCY.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                <MapPin />
                Abrir mapa
              </a>
            </div>

            <p className="public-contact-note">
              <ShieldCheck />
              Datos de contacto publicados por la agencia.
            </p>
          </div>
        </div>
      </section>

      <section className="public-section public-section-alt" id="modulos">
        <div className="public-container">
          <div className="public-section-head">
            <span className="public-kicker">Módulos</span>
            <h2>Todo lo que tu distribuidora necesita, conectado.</h2>
            <p>
              Cada módulo comparte la misma información: una venta descuenta
              inventario, una compra lo repone y una factura deja el comprobante
              listo.
            </p>
          </div>

          <div className="feature-grid">
            {MODULES.map((module) => {
              const Icon = module.icon
              return (
                <article className="feature-card" key={module.title}>
                  <span className="feature-card-icon">
                    <Icon />
                  </span>
                  <h3>{module.title}</h3>
                  <p>{module.description}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="public-section" id="productos">
        <div className="public-container">
          <div className="public-section-head public-section-head-row">
            <div>
              <span className="public-kicker">Productos recomendados</span>
              <h2>Una selección de nuestro catálogo.</h2>
              <p>
                Mostramos una muestra de los productos publicados, con una
                presentación por producto. Los precios y la disponibilidad se
                confirman al momento de tu pedido.
              </p>
            </div>
            {!catalogLoading && !catalogError && recommended.length > 0 && (
              <span className="badge badge-blue">
                <Package />
                {recommended.length}{' '}
                {recommended.length === 1 ? 'producto' : 'productos'}
              </span>
            )}
          </div>

          {catalogLoading ? (
            <div className="public-products-state">
              <Package />
              <strong>Cargando productos del catálogo...</strong>
              <p>Consultando los productos y presentaciones publicados.</p>
            </div>
          ) : catalogError ? (
            <div className="public-products-state">
              <ImageOff />
              <strong>No pudimos cargar el catálogo.</strong>
              <p>{catalogError}</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => reloadCatalog()}
              >
                Reintentar
              </button>
            </div>
          ) : recommended.length === 0 ? (
            <div className="public-products-state">
              <Package />
              <strong>Todavía no hay productos publicados.</strong>
              <p>
                Cuando el administrador registre productos y presentaciones,
                aparecerán en esta selección.
              </p>
            </div>
          ) : (
            <div className="public-product-grid">
              {recommended.map(({ producto, presentacion }) => {
                const photo =
                  photos[photoKeyPresentacion(presentacion.id_presentacion)] ??
                  photos[photoKeyProducto(producto.id_producto)]

                return (
                  <article
                    className="public-product-card"
                    key={presentacion.id_presentacion}
                  >
                    <div className="public-product-photo">
                      {photo ? (
                        <img
                          src={photo}
                          alt={`${producto.nombre} ${presentacion.nombre_presentacion}`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="public-product-photo-empty">
                          <ImageOff />
                          <span>Sin foto de referencia</span>
                        </div>
                      )}
                      <span className="public-product-category">
                        {producto.categoria}
                      </span>
                    </div>

                    <div className="public-product-body">
                      <h3>{producto.nombre}</h3>
                      <p>{presentacion.nombre_presentacion}</p>
                      {producto.descripcion && (
                        <p className="public-product-desc">
                          {producto.descripcion}
                        </p>
                      )}
                      <div className="public-product-meta">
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
          )}

          <div className="public-products-footer">
            <p className="public-products-note">
              <ShieldCheck />
              Selección editorial del catálogo público: no es un ranking de
              ventas ni una promoción. Las fotos de referencia se guardan en
              este navegador.
            </p>
            {catalogButton}
          </div>
        </div>
      </section>

      <section className="public-cta" id="acceso">
        <div className="public-cta-card">
          <div>
            <h2>Tu operación empieza con un inicio de sesión.</h2>
            <p>
              Accede con la cuenta que te asignó el administrador. Las cuentas se
              crean y administran internamente en el sistema.
            </p>
          </div>
          <div className="public-cta-actions">
            {isAuthenticated ? (
              <Link to={panelPath} className="btn btn-primary btn-lg">
                <ArrowRight />
                Ir a mi panel
              </Link>
            ) : (
              <Link to="/login" className="btn btn-primary btn-lg">
                <LockKeyhole />
                Iniciar sesión
              </Link>
            )}
            <Link to="/recuperar-password" className="btn btn-secondary btn-lg">
              <KeyRound />
              Recuperar contraseña
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
