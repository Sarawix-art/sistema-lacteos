import { Route, Routes } from 'react-router-dom'
import AdminLayout from '../layouts/AdminLayout'
import ClientLayout from '../layouts/ClientLayout'
import PublicLayout from '../layouts/PublicLayout'
import ProtectedRoute from './ProtectedRoute'
import Landing from '../pages/public/Landing'
import Login from '../pages/auth/Login'
import Registro from '../pages/auth/Registro'
import ForgotPassword from '../pages/auth/ForgotPassword'
import ResetPassword from '../pages/auth/ResetPassword'
import NotFound from '../pages/NotFound'
import Dashboard from '../pages/admin/Dashboard'
import Ventas from '../pages/admin/Ventas'
import Compras from '../pages/admin/Compras'
import Inventario from '../pages/admin/Inventario'
import Productos from '../pages/admin/Productos'
import Clientes from '../pages/admin/Clientes'
import Facturas from '../pages/admin/Facturas'
import FacturaDetalle from '../pages/admin/FacturaDetalle'
import Reportes from '../pages/admin/Reportes'
import Usuarios from '../pages/admin/Usuarios'
import EmpresasAgencias from '../pages/admin/EmpresasAgencias'
import Logs from '../pages/admin/Logs'
import Configuracion from '../pages/admin/Configuracion'
import ClienteInicio from '../pages/cliente/ClienteInicio'
import Catalogo from '../pages/cliente/Catalogo'
import MisPedidos from '../pages/cliente/MisPedidos'
import MisFacturas from '../pages/cliente/MisFacturas'
import MiPerfil from '../pages/cliente/MiPerfil'

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/recuperar-password" element={<ForgotPassword />} />
      <Route path="/restablecer-password" element={<ResetPassword />} />

      <Route element={<ProtectedRoute role="ADMINISTRADOR" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="ventas" element={<Ventas />} />
          <Route path="compras" element={<Compras />} />
          <Route path="inventario" element={<Inventario />} />
          <Route path="productos" element={<Productos />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="facturas" element={<Facturas />} />
          <Route path="facturas/:id" element={<FacturaDetalle />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="empresas" element={<EmpresasAgencias />} />
          <Route path="logs" element={<Logs />} />
          <Route path="configuracion" element={<Configuracion />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="CLIENTE" />}>
        <Route path="/cliente" element={<ClientLayout />}>
          <Route index element={<ClienteInicio />} />
          <Route path="catalogo" element={<Catalogo />} />
          <Route path="pedidos" element={<MisPedidos />} />
          <Route path="facturas" element={<MisFacturas />} />
          <Route path="perfil" element={<MiPerfil />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
