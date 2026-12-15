import { Search, X } from 'lucide-react'

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Buscar...',
  ariaLabel = 'Buscar',
  className = '',
}) {
  return (
    <div className={`search-bar ${className}`.trim()}>
      <Search aria-hidden="true" />
      <input
        type="search"
        className="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className="password-toggle"
          style={{ right: 4 }}
          onClick={() => onChange('')}
          aria-label="Limpiar búsqueda"
        >
          <X />
        </button>
      )}
    </div>
  )
}
