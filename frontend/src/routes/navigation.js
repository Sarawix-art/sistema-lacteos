import {
  BarChart3,
  Boxes,
  Building2,
  FileText,
  Images,
  LayoutDashboard,
  Package,
  ReceiptText,
  ScrollText,
  Settings,
  ShoppingCart,
  Truck,
  UserCog,
  UserRound,
  Users,
} from 'lucide-react'

export const ADMIN_NAV = [
  {
    label: 'Principal',
    items: [
      { to: '/admin', label: 'Inicio', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Operaciones',
    items: [
      { to: '/admin/ventas', label: 'Ventas y facturación', icon: ShoppingCart },
      { to: '/admin/compras', label: 'Compras', icon: Truck },
      { to: '/admin/inventario', label: 'Inventario', icon: Boxes },
      { to: '/admin/productos', label: 'Productos', icon: Package },
    ],
  },
  {
    label: 'Gestión',
    items: [
      { to: '/admin/clientes', label: 'Clientes', icon: Users },
      { to: '/admin/facturas', label: 'Facturas', icon: ReceiptText },
      { to: '/admin/reportes', label: 'Reportes', icon: BarChart3 },
    ],
  },
  {
    label: 'Administración',
    items: [
      { to: '/admin/usuarios', label: 'Usuarios', icon: UserCog },
      { to: '/admin/empresas', label: 'Empresas y agencias', icon: Building2 },
      { to: '/admin/logs', label: 'Logs', icon: ScrollText },
      { to: '/admin/configuracion', label: 'Configuración', icon: Settings },
    ],
  },
]

export const CLIENT_NAV = [
  {
    label: 'Mi cuenta',
    items: [
      { to: '/cliente', label: 'Inicio', icon: LayoutDashboard, end: true },
      { to: '/cliente/catalogo', label: 'Catálogo', icon: Images },
      { to: '/cliente/pedidos', label: 'Mis pedidos', icon: ShoppingCart },
      { to: '/cliente/facturas', label: 'Mis facturas', icon: FileText },
      { to: '/cliente/perfil', label: 'Mi perfil', icon: UserRound },
    ],
  },
]

const PAGE_META = [
  { path: '/admin/ventas', title: 'Ventas y facturación', subtitle: 'Registra pedidos, gestiona pagos y emite facturas.' },
  { path: '/admin/compras', title: 'Compras', subtitle: 'Registra compras a proveedores y recibe mercadería.' },
  { path: '/admin/inventario', title: 'Inventario', subtitle: 'Controla existencias, stock mínimo y disponibilidad.' },
  { path: '/admin/productos', title: 'Productos y presentaciones', subtitle: 'Administra el catálogo de productos lácteos.' },
  { path: '/admin/clientes', title: 'Clientes', subtitle: 'Gestiona clientes con y sin cuenta de acceso.' },
  { path: '/admin/facturas', title: 'Facturas', subtitle: 'Consulta el historial y descarga comprobantes.' },
  { path: '/admin/reportes', title: 'Reportes', subtitle: 'Analiza ventas, compras, inventario y clientes.' },
  { path: '/admin/usuarios', title: 'Usuarios', subtitle: 'Estado de las cuentas y roles del sistema.' },
  { path: '/admin/empresas', title: 'Empresas y agencias', subtitle: 'Administra proveedores y puntos de distribución.' },
  { path: '/admin/logs', title: 'Logs de acceso', subtitle: 'Registro de ingresos, salidas y fallos de login.' },
  { path: '/admin/configuracion', title: 'Configuración', subtitle: 'Información del sistema y conexión con la API.' },
  { path: '/admin', title: 'Panel de control', subtitle: 'Resumen general de la operación de Lácteos Plus.' },
  { path: '/cliente/catalogo', title: 'Catálogo de productos', subtitle: 'Presentaciones, precios y fotos de referencia.' },
  { path: '/cliente/pedidos', title: 'Mis pedidos', subtitle: 'Consulta los pedidos asociados a tu cuenta.' },
  { path: '/cliente/facturas', title: 'Mis facturas', subtitle: 'Historial de comprobantes de tu cuenta.' },
  { path: '/cliente/perfil', title: 'Mi perfil', subtitle: 'Información de tu cuenta en Lácteos Plus.' },
  { path: '/cliente', title: 'Mi panel', subtitle: 'Bienvenido a tu espacio de cliente.' },
]

export function getPageMeta(pathname) {
  if (/^\/admin\/facturas\/\d+/.test(pathname)) {
    return {
      title: 'Detalle de factura',
      subtitle: 'Visualiza, imprime o descarga el comprobante.',
    }
  }
  const match = PAGE_META.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  )
  return match ?? { title: 'Lácteos Plus', subtitle: '' }
}
