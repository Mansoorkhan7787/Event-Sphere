import { useQuery } from '@tanstack/react-query'
import { Building2, Download, Eye, MousePointerClick, TicketCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { EmptyState, MetricCard, PageHeader } from '../../components/ui'
import { analyticsService, eventService } from '../../services'

export function AnalyticsPage() {
  const eventsQuery = useQuery({
    queryKey: ['events', 'analytics'],
    queryFn: () => eventService.getAllForAnalytics(),
  })
  const events = eventsQuery.data?.data || []
  const [chosen, setChosen] = useState('')
  const eventId = chosen || events[0]?.id
  const summaryQuery = useQuery({
    queryKey: ['analytics', eventId],
    queryFn: () => analyticsService.summary(eventId),
    enabled: Boolean(eventId),
    refetchInterval: 15000,
  })
  const summary = summaryQuery.data?.data
  const download = async () => {
    try {
    const blob = await apiClient.get(`/analytics/expos/${eventId}/report.csv`, {
      responseType: 'blob',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'eventsphere-analytics.csv'
    link.click()
    URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(error.message || 'Unable to export the report')
    }
  }
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Analytics and reporting"
        title="Expo performance from recorded data."
        description="Every metric below is calculated by the backend; physical attendance is never inferred from digital activity."
        actions={
          eventId && (
            <button className="button button--secondary" onClick={download}>
              <Download size={16} /> Export CSV
            </button>
          )
        }
      />
      <div className="analytics-filters">
        <label>
          <span>Expo</span>
          <select value={eventId || ''} onChange={(event) => setChosen(event.target.value)}>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {eventsQuery.isError && <p role="alert">Unable to load expos. Please try again.</p>}
      {summaryQuery.isError && <p role="alert">Unable to load analytics. Please try again.</p>}
      {(eventsQuery.isLoading || summaryQuery.isLoading) && <p>Loading analytics...</p>}
      {summary ? (
        <>
          <section className="metrics-grid">
            <MetricCard
              label="Registrations"
              value={summary.registrations}
              change="Confirmed event registrations"
              icon={TicketCheck}
            />
            <MetricCard
              label="Session registrations"
              value={summary.sessionRegistrations}
              change="Recorded programme registrations"
              icon={MousePointerClick}
              tone="amber"
            />
            <MetricCard
              label="Approved exhibitors"
              value={summary.approvedExhibitors}
              change="Approved applications"
              icon={Building2}
              tone="blue"
            />
            <MetricCard
              label="Booth visits"
              value={(summary.boothTraffic || []).reduce((total, booth) => total + booth.visits, 0)}
              change="Recorded attendee booth visits"
              icon={Eye}
              tone="green"
            />
          </section>
          <section className="panel analytics-definition">
            <h2>Recorded booth traffic</h2>
            <dl className="detail-list">
              {(summary.boothTraffic || []).map((item) => (
                <div key={item.boothId}>
                  <dt>Booth {item.boothNumber}</dt>
                  <dd>{item.visits} visits</dd>
                </div>
              ))}
            </dl>
            {!summary.boothTraffic?.length && (
              <p>No attendee booth visits have been recorded.</p>
            )}
          </section>
          <section className="panel analytics-definition">
            <h2>Session popularity</h2>
            <dl className="detail-list">
              {(summary.sessionPopularity || []).map((item) => (
                <div key={item.sessionId}>
                  <dt>{item.title}</dt>
                  <dd>{item.registrations} registrations</dd>
                </div>
              ))}
            </dl>
            {!summary.sessionPopularity?.length && (
              <p>No session registrations have been recorded.</p>
            )}
          </section>
        </>
      ) : (
        !eventsQuery.isLoading && !eventsQuery.isError && !summaryQuery.isLoading && !summaryQuery.isError && (
          <EmptyState
            title="No analytics available"
            description="Select an expo with recorded activity."
          />
        )
      )}
    </div>
  )
}
