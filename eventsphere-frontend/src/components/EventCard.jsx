import { CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Modal, StatusBadge } from './ui'
import { mediaUrl } from '../utils/mediaUrl'

export function EventCard({ event, compact = false }) {
  const [showDescription, setShowDescription] = useState(false)
  const [descriptionTruncated, setDescriptionTruncated] = useState(false)
  const descriptionRef = useRef(null)
  useEffect(() => {
    const element = descriptionRef.current
    if (!element) return undefined
    let active = true
    const measure = () => {
      if (active) setDescriptionTruncated(element.scrollHeight > element.clientHeight + 1)
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(element)
    window.addEventListener('resize', measure)
    document.fonts?.ready?.then(measure)
    return () => {
      active = false
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [event.description])
  return (
    <article
      className={`event-card ${compact ? 'event-card--compact' : ''}`}
      data-motion-spotlight="true"
    >
      <div className="event-card__media">
        <img
          src={mediaUrl(event.image || '/favicon.svg')}
          alt={`${event.title} expo`}
          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/favicon.svg' }}
          loading="lazy"
        />
        <div className="event-card__overlay" />
        <span className="event-card__category">{event.category}</span>
        <StatusBadge status={event.status}>{event.status}</StatusBadge>
      </div>
      <div className="event-card__body">
        <p className="mono event-card__date">
          <CalendarDays size={15} />
          {event.date}
        </p>
        <h3>{event.title}</h3>
        <p ref={descriptionRef} className="event-card__description">{event.description}</p>
        {descriptionTruncated && <button type="button" className="event-card__show-more" aria-label={`Show more about ${event.title}`} onClick={() => setShowDescription(true)}>Show more</button>}
        <div className="event-card__meta">
          <span>
            <MapPin size={15} />
            {event.city}
          </span>
          {event.exhibitors != null && <span>{event.exhibitors} exhibitors</span>}
        </div>
        <Link className="text-link" to={`/events/${event.id}`}>
          View expo details
        </Link>
      </div>
      {showDescription && createPortal(
        <Modal open title={event.title} onClose={() => setShowDescription(false)}>
          <p className="event-card__full-description">{event.description}</p>
        </Modal>, document.body,
      )}
    </article>
  )
}
