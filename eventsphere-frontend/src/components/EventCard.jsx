import { CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from './ui'

export function EventCard({ event, compact = false }) {
  return (
    <article
      className={`event-card ${compact ? 'event-card--compact' : ''}`}
      data-motion-spotlight="true"
    >
      <div className="event-card__media">
        <img
          src={event.image}
          alt="Professional attendees at a contemporary exhibition"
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
        <p>{event.description}</p>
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
    </article>
  )
}
