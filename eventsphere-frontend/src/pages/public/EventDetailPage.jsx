import { useMemo } from 'react'
import { Bookmark, CalendarDays, Clock3, Map, MapPin, TicketCheck, Users } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, EmptyState, StatusBadge } from '../../components/ui'
import { events, exhibitors as mockExhibitors, sessions as mockSessions } from '../../data/mockData'
import { useQuery } from '@tanstack/react-query'
import { eventService, exhibitorService, registrationService, sessionService } from '../../services'
import { env } from '../../config/env'
import { PublicFloorPlan as FloorPlan } from '../../features/floorplan/PublicFloorPlan'
import { useAppStore } from '../../stores/useAppStore'
import { mediaUrl } from '../../utils/mediaUrl'

export function EventDetailPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const fallbackEvent = useMemo(
    () => events.find((item) => item.id === eventId) || events[0],
    [eventId],
  )
  const eventQuery = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventService.getById(eventId),
    enabled: !env.useMocks,
  })
  const { data: sessionResponse } = useQuery({
    queryKey: ['sessions', eventId],
    queryFn: () => sessionService.getByEvent(eventId),
    enabled: !env.useMocks,
  })
  const exhibitorQuery = useQuery({
    queryKey: ['exhibitors', 'event', eventId],
    queryFn: () => exhibitorService.getAll({ eventId, limit: 3 }),
    enabled: !env.useMocks && Boolean(eventId),
  })
  const exhibitorResponse = exhibitorQuery.data
  const event = eventQuery.data?.data || (env.useMocks ? fallbackEvent : null)
  const sessions = sessionResponse?.data || (env.useMocks ? mockSessions : [])
  const exhibitors = exhibitorResponse?.data || (env.useMocks ? mockExhibitors : [])
  const currentUser = useAppStore((state) => state.currentUser)
  const registrations = useAppStore((state) => state.registrations)
  const registerEvent = useAppStore((state) => state.registerEvent)
  const toggleMockBookmark = useAppStore((state) => state.toggleBookmark)
  const registrationQuery = useQuery({
    queryKey: ['event-registration', eventId],
    queryFn: () => registrationService.getMyEvents(eventId),
    enabled: !env.useMocks && currentUser?.role === 'attendee' && Boolean(eventId),
  })
  const registered = env.useMocks
    ? registrations.includes(event?.id)
    : Boolean(registrationQuery.data?.data?.some((item) => item.status === 'confirmed'))
  if (!event && eventQuery.isError)
    return (
      <div className="dashboard-page">
        <EmptyState
          title="Unable to load this expo"
          description={eventQuery.error?.message || 'The expo may no longer be available.'}
          action={
            <Link className="button button--primary" to="/events">
              Browse expos
            </Link>
          }
        />
      </div>
    )
  if (!event)
    return (
      <div className="route-loader">
        <span />
        <p>Loading expo…</p>
      </div>
    )
  const action = async () => {
    if (!currentUser)
      return navigate('/login', { state: { from: `/attendee/events/${event.id}/register` } })
    if (currentUser.role === 'attendee') {
      if (env.useMocks) {
        registerEvent(event.id)
        toast.success('Event registration confirmed')
      } else navigate(`/attendee/events/${event.id}/register`)
    }
    if (currentUser.role === 'exhibitor') navigate(`/exhibitor/events/${event.id}/apply`)
    if (currentUser.role === 'admin') navigate(`/admin/events/${event.id}`)
  }
  return (
    <article className="event-detail">
      <header className="event-detail__hero">
        <img src={mediaUrl(event.image)} alt={`${event.title} expo`} />
        <div className="event-detail__veil" />
        <div className="event-detail__content">
          <div>
            <StatusBadge status={event.status} />
            <span className="event-detail__category">{event.category}</span>
          </div>
          <h1>{event.title}</h1>
          <p>{event.description}</p>
          <div className="event-detail__facts">
            <span>
              <CalendarDays />
              {event.date}
            </span>
            <span>
              <Clock3 />
              {event.time}
            </span>
            <span>
              <MapPin />
              {event.venue}, {event.city}
            </span>
          </div>
          <div className="event-detail__actions">
            <Button size="lg" onClick={action}>
              {registered
                ? 'Registration confirmed'
                : currentUser?.role === 'exhibitor'
                  ? 'Apply as exhibitor'
                  : currentUser?.role === 'admin'
                    ? 'Manage this expo'
                    : 'Register as attendee'}
            </Button>
            <a className="button button--glass button--lg" href="#floor-plan">
              View floor plan
            </a>
          </div>
        </div>
      </header>
      <div className="event-detail__body">
        <main>
          <section>
            <span className="eyebrow">About this expo</span>
            <h2>A focused meeting point for ambitious industries.</h2>
            <p>
              {event.description} EventSphere brings the programme, participating companies, spatial
              plan, and attendee journey into one coordinated experience.
            </p>
          </section>
          <section>
            <div className="section-heading">
              <div>
                <span className="eyebrow">Programme highlights</span>
                <h2>Sessions and workshops</h2>
              </div>
              <Link className="text-link" to={`/${currentUser?.role === 'admin' ? 'admin' : currentUser?.role === 'exhibitor' ? 'exhibitor' : 'attendee'}/events/${event.id}/schedule`}>
                Full schedule
              </Link>
            </div>
            <div className="session-list">
              {!sessions.length && (
                <div className="event-detail__empty">
                  <CalendarDays size={21} />
                  <div>
                    <strong>Programme coming soon</strong>
                    <p>Sessions and workshops will appear here when they are announced.</p>
                  </div>
                </div>
              )}
              {sessions.slice(0, 3).map((session) => (
                <article key={session.id}>
                  <time className="mono" dateTime={session.startTime}>{session.startTime ? new Date(session.startTime).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : session.time}</time>
                  <div>
                    <StatusBadge status={session.type === 'Workshop' ? 'reserved' : 'published'}>
                      {session.type}
                    </StatusBadge>
                    <h3>{session.title}</h3>
                    <p>
                      {session.speaker} · {session.location}
                    </p>
                  </div>
                  <button
                    className="icon-button"
                    onClick={async () => {
                      if (currentUser?.role !== 'attendee')
                        return toast.info('Sign in as an attendee to bookmark sessions')
                      try {
                        if (env.useMocks) {
                          toggleMockBookmark(session.id)
                          toast.success('Bookmark updated')
                        } else {
                          const response = await registrationService.toggleBookmark(session.id)
                          toast.success(response.message)
                        }
                      } catch (error) {
                        toast.error(error.message)
                      }
                    }}
                    aria-label="Bookmark session"
                  >
                    <Bookmark size={17} />
                  </button>
                </article>
              ))}
            </div>
          </section>
          <section>
            <div className="section-heading">
              <div>
                <span className="eyebrow">Exhibitor directory</span>
                <h2>Discover exhibitors</h2>
              </div>
              <Link
                className="text-link"
                to={`/exhibitors?eventId=${encodeURIComponent(event.id)}`}
              >
                Browse directory
              </Link>
            </div>
            <div className="compact-exhibitors">
              {!env.useMocks && exhibitorQuery.isLoading && (
                <p role="status">Loading exhibitors…</p>
              )}
              {!env.useMocks && exhibitorQuery.isError && (
                <div className="event-detail__empty">
                  <div>
                    <strong>Unable to load exhibitors</strong>
                    <p>Please try again later.</p>
                  </div>
                </div>
              )}
              {!exhibitors.length &&
                (env.useMocks || (!exhibitorQuery.isLoading && !exhibitorQuery.isError)) && (
                  <div className="event-detail__empty">
                    <Users size={21} />
                    <div>
                      <strong>Exhibitors coming soon</strong>
                      <p>Discover participating companies here as they join.</p>
                    </div>
                  </div>
                )}
              {exhibitors.slice(0, 3).map((item) => (
                <Link
                  key={item.id}
                  to={`/exhibitors/${item.id}?eventId=${encodeURIComponent(event.id)}`}
                >
                  <span>{item.initials}</span>
                  <div>
                    <h3>{item.name}</h3>
                    <p>{item.industry}</p>
                  </div>
                  <small className="mono">{item.booth}</small>
                </Link>
              ))}
            </div>
          </section>
          <section id="floor-plan">
            <span className="eyebrow">Hall A preview</span>
            <h2>Find your way before you arrive.</h2>
            <FloorPlan mode="attendee" />
          </section>
        </main>
        <aside>
          <div className="event-detail__info-card">
            <h3>Event information</h3>
            <dl>
              <div>
                <dt>Organizer</dt>
                <dd>EventSphere Management</dd>
              </div>
              <div>
                <dt>Registration deadline</dt>
                <dd>
                  {event.registrationDeadline
                    ? new Date(event.registrationDeadline).toLocaleDateString()
                    : 'Not set'}
                </dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>{event.venue}</dd>
              </div>
              <div>
                <dt>Availability</dt>
                <dd>{event.availability}</dd>
              </div>
            </dl>
          </div>
          <div className="event-detail__numbers">
            <article>
              <Users />
              <strong>{event.attendees.toLocaleString()}</strong>
              <span>expected attendees</span>
            </article>
            <article>
              <Map />
              <strong>{event.halls?.length || 0}</strong>
              <span>exhibition halls</span>
            </article>
            <article>
              <TicketCheck />
              <strong>{sessions.length}</strong>
              <span>programme sessions</span>
            </article>
          </div>
        </aside>
      </div>
    </article>
  )
}
