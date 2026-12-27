import { Link } from 'react-router-dom'

export function Brand({ compact = false }) {
  return (
    <Link
      to="/"
      className={`brand ${compact ? 'brand--compact' : ''}`}
      aria-label="EventSphere home"
    >
      <span className="brand__mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {!compact && (
        <span className="brand__word">
          Event<span>Sphere</span>
        </span>
      )}
    </Link>
  )
}
