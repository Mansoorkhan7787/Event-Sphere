import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Archive, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState, PageHeader, StatusBadge } from '../../components/ui'
import { useAppStore } from '../../stores/useAppStore'

const date = (value) =>
  value
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(
        new Date(value),
      )
    : 'Date unavailable'

export function EventHistoryPage({ admin = false, exhibitor = false }) {
  const [page, setPage] = useState(1)
  const userId = useAppStore((state) => state.currentUser?.id)
  const history = useQuery({
    queryKey: ['event-history', userId, admin ? 'admin' : exhibitor ? 'exhibitor' : 'attendee', page],
    queryFn: () => apiClient.get('/history/events', { params: { page, limit: 12 } }),
  })
  const entries = history.data?.data || []
  const pagination = history.data?.pagination
  return (
    <div className="dashboard-page event-history">
      <PageHeader
        eyebrow={admin ? 'Expo management' : 'Your participation'}
        title="Event history"
        description={
          admin
            ? 'Browse all completed expos.'
            : exhibitor ? 'Your approved expo participation appears here when the expo is completed.' : 'Your confirmed or attended events appear here when the expo is completed.'
        }
      />
      {history.isLoading ? (
        <div className="event-history__loading" role="status">
          Loading event history…
        </div>
      ) : history.isError ? (
        <EmptyState
          title="Unable to load event history"
          description={history.error?.message || 'Please try again.'}
          action={<Button onClick={() => history.refetch()}>Try again</Button>}
        />
      ) : !entries.length ? (
        <EmptyState
          icon={Archive}
          title="No past events yet"
          description={
            admin
              ? 'Completed expos will appear here.'
              : exhibitor ? 'Your approved expos will appear here once completed.' : 'When an event you registered for is completed, you will find it here.'
          }
          action={
            <Link
              className="button button--secondary"
              to={admin ? '/admin/events' : exhibitor ? '/exhibitor/events' : '/attendee/events'}
            >
              {admin ? 'View expos' : 'Discover expos'}
            </Link>
          }
        />
      ) : (
        <>
          <div className="event-history__summary">
            <span>
              {pagination?.total ?? entries.length} past{' '}
              {pagination?.total === 1 ? 'event' : 'events'}
            </span>
            <small>Most recent first</small>
          </div>
          <div className="event-history__grid">
            {entries.map((event) => (
              <article
                className="event-history__card"
                key={`${event.id}-${event.registrationNumber || ''}`}
              >
                <div className="event-history__card-top">
                  <span className="event-history__icon">
                    <CalendarDays size={20} />
                  </span>
                  <StatusBadge status={event.status === 'cancelled' ? 'cancelled' : 'completed'} />
                </div>
                <span className="eyebrow">{event.category || 'Expo'}</span>
                <h2>{event.title}</h2>
                <div className="event-history__details">
                  <span>
                    <CalendarDays size={16} /> {date(event.startDate)} – {date(event.endDate)}
                  </span>
                  <span>
                    <MapPin size={16} />{' '}
                    {[event.venue, event.city].filter(Boolean).join(', ') || 'Location unavailable'}
                  </span>
                </div>
                <div className="event-history__footer">
                  <small>
                    {admin
                      ? `${event.registrationCount ?? 0} registrations`
                      : exhibitor ? 'Approved participation' : `Registration: ${event.registrationNumber}`}
                  </small>
                  <Link
                    className="text-link"
                    to={admin ? `/admin/events/${event.id}` : `/events/${event.id}`}
                  >
                    View event
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {pagination?.pages > 1 && (
            <nav className="event-history__pagination" aria-label="Event history pages">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <span>
                Page {page} of {pagination.pages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= pagination.pages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
