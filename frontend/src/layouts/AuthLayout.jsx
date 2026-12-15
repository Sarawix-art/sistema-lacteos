import { CheckCircle2, ShieldCheck, Truck } from 'lucide-react'
import { BrandMark, BrandText } from '../components/layout/Brand'

export default function AuthLayout({ children, heading, description }) {
  return (
    <div className="auth-page">
      <section className="auth-brand">
        <div className="auth-brand-top">
          <BrandMark />
          <BrandText />
        </div>

        <div className="auth-brand-body">
          <h1>La operación de tu distribuidora, en un solo lugar.</h1>
          <p>
            Inventario, compras, ventas, pagos y facturación conectados en una
            plataforma clara y profesional.
          </p>
          <div className="auth-features">
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <ShieldCheck />
              </span>
              Acceso seguro con roles de administrador y cliente
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <Truck />
              </span>
              Control de inventario y distribución en tiempo real
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <CheckCircle2 />
              </span>
              Facturación y seguimiento de pagos integrados
            </div>
          </div>
        </div>

        <div className="auth-brand-footer">
          Lácteos Plus · Sistema de gestión de inventario, ventas y distribución
        </div>
      </section>

      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <BrandMark />
            <strong>Lácteos Plus</strong>
          </div>
          {heading && <h2>{heading}</h2>}
          {description && <p>{description}</p>}
          {children}
          <div className="auth-footer">
            © {new Date().getFullYear()} Lácteos Plus · Agencia Distribuidora
          </div>
        </div>
      </main>
    </div>
  )
}
