import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Home } from 'lucide-react'

export default function NotFound() {
  useEffect(() => {
    document.title = 'Página no encontrada | Lácteos Plus'
  }, [])

  return (
    <div className="not-found">
      <div className="not-found-card">
        <div className="not-found-code">404</div>
        <h1>Página no encontrada</h1>
        <p>
          La dirección que intentaste abrir no existe o ya no está disponible.
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link to="/" className="btn btn-primary">
            <Home />
            Ir al inicio
          </Link>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => window.history.back()}
          >
            <ArrowLeft />
            Volver
          </button>
        </div>
      </div>
    </div>
  )
}
