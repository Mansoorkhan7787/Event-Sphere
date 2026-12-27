import { useQueries, useQuery } from '@tanstack/react-query'
import { Building2, CalendarDays, MessageSquare, Store, TicketCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiClient } from '../../api/axiosClient'
import { MetricCard, PageHeader, StatusBadge } from '../../components/ui'
import { useAppStore } from '../../stores/useAppStore'

const configs = {
  admin: [
    ['Expos', '/events', CalendarDays],
    ['Applications', '/applications', Building2],
    ['Exhibitor accounts', '/users?role=exhibitor', Store],
    ['Attendee accounts', '/users?role=attendee', Users],
  ],
  exhibitor: [
    ['Applications', '/applications', Building2],
    ['Booths', '/booths/mine', Store],
    ['Products', '/products', TicketCheck],
    ['Messages', '/conversations', MessageSquare],
  ],
  attendee: [
    ['Registrations', '/registrations/events', TicketCheck],
    ['Bookmarks', '/bookmarks', CalendarDays],
    ['Exhibitors', '/exhibitors', Store],
    ['Messages', '/conversations', MessageSquare],
  ],
}

export function DashboardHome({ role }) {
  const currentUser = useAppStore((state) => state.currentUser)
  const profile = useQuery({
    queryKey: ['company-profile'],
    queryFn: () => apiClient.get('/profile/me'),
    enabled: role === 'exhibitor',
  })
  const metrics = configs[role]
  const queries = useQueries({
    queries: metrics.map(([, path]) => ({
      queryKey: ['dashboard', role, path],
      queryFn: () => apiClient.get(path, { params: { limit: 5 } }),
    })),
  })
  const recent = queries[0].data?.data || []
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={`${role} workspace`}
        title={`Welcome, ${currentUser?.name?.split(' ')[0] || currentUser?.fullName?.split(' ')[0] || role}.`}
        description={
          role === 'admin'
            ? 'Track expos, applications and participants in one place.'
            : role === 'exhibitor'
              ? 'Manage your participation and company activity.'
              : 'Keep track of your registrations and event activity.'
        }
        actions={
          <Link
            className="button button--primary"
            to={
              role === 'admin'
                ? '/admin/events/create'
                : role === 'exhibitor'
                  ? '/exhibitor/events'
                  : '/attendee/events'
            }
          >
            {role === 'admin' ? 'Create expo' : 'Explore expos'}
          </Link>
        }
      />
      {role === 'exhibitor' && profile.isSuccess && !profile.data?.data && (
        <section className="panel">
          <div className="panel__header">
            <div>
              <h2>Complete your company profile</h2>
              <p>Add your company details before applying to an expo.</p>
            </div>
            <Link className="button button--secondary" to="/exhibitor/company-profile">
              Set up profile
            </Link>
          </div>
        </section>
      )}
      <section className="metrics-grid">
        {metrics.map(([label, , Icon], index) => (
          <MetricCard
            key={label}
            label={label}
            value={
              queries[index].data?.pagination?.total ?? queries[index].data?.data?.length ?? '—'
            }
            change={
              queries[index].isLoading
                ? 'Loading current records'
                : queries[index].isError
                  ? 'Unable to load records'
                  : 'Total records'
            }
            icon={Icon}
            tone={index === 1 ? 'green' : index === 2 ? 'amber' : undefined}
          />
        ))}
      </section>
      <section className="panel">
        <div className="panel__header">
          <div>
            <span className="eyebrow">Recent activity</span>
            <h2>{metrics[0][0]}</h2>
          </div>
        </div>
        <div className="action-list dashboard-recent-list">
          {!queries[0].isLoading && !queries[0].isError && recent.length === 0 && (
            <p className="dashboard-recent-empty">No recent activity yet.</p>
          )}
          {recent.map((item) => (
            <article key={item.id}>
              <div>
                <strong>
                  {item.title ||
                    item.companyDetails?.companyName ||
                    item.registrationNumber ||
                    item.subject ||
                    item.id}
                </strong>
                <small>{item.city || item.status || item.category || 'Current record'}</small>
              </div>
              <StatusBadge status={item.status || 'active'} />
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
