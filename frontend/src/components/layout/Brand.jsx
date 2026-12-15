import { Milk } from 'lucide-react'

export function BrandMark({ className = 'brand-mark' }) {
  return (
    <span className={className} aria-hidden="true">
      <Milk />
    </span>
  )
}

export function BrandText({ subtitle = 'Agencia Distribuidora' }) {
  return (
    <div className="brand-text">
      <strong>Lácteos Plus</strong>
      <span>{subtitle}</span>
    </div>
  )
}
