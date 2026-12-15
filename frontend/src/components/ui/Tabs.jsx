export default function Tabs({ tabs, active, onChange, ariaLabel = 'Secciones' }) {
  return (
    <div className="tabs" role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const Icon = tab.icon
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active === tab.key}
            className={`tab ${active === tab.key ? 'active' : ''}`}
            onClick={() => onChange(tab.key)}
          >
            {Icon && <Icon />}
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
