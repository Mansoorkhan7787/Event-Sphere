import { useMutation, useQuery } from '@tanstack/react-query'
import { Accessibility, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState, StatusBadge } from '../../components/ui'
import { env } from '../../config/env'
import { boothService } from '../../services'
import { FloorPlan } from './FloorPlan'
import { apiClient } from '../../api/axiosClient'
import { useAppStore } from '../../stores/useAppStore'
import { toast } from 'sonner'

export function PublicFloorPlan({ eventId: suppliedEventId, embedded = false }) {
  const params = useParams()
  const eventId = suppliedEventId || params.eventId
  const currentUser = useAppStore((state) => state.currentUser)
  const query = useQuery({
    queryKey: ['public-booths', eventId],
    queryFn: () => boothService.getByEvent(eventId),
    enabled: !env.useMocks && Boolean(eventId),
  })
  const visit = useMutation({
    mutationFn: (boothId) =>
      apiClient.post(`/analytics/booths/${boothId}/visit`, { source: 'floorPlan' }),
    onSuccess: (response) => toast.success(response.message),
    onError: (error) => toast.error(error.message),
  })
  if (env.useMocks) return <FloorPlan embedded={embedded} mode="attendee" />
  if (!eventId)
    return (
      <EmptyState
        icon={MapPin}
        title="Explore a published floor plan"
        description="Open an expo to view its current booth locations and availability."
      />
    )
  if (query.isError)
    return <EmptyState icon={MapPin} title="Unable to load floor plan" description="Please try again." action={<button type="button" className="button button--secondary" onClick={() => query.refetch()}>Try again</button>} />
  const booths = query.data?.data || []
  if (!query.isLoading && !booths.length)
    return (
      <EmptyState
        icon={MapPin}
        title="Floor plan coming soon"
        description="The organizer has not published booth locations for this expo."
      />
    )
  return (
    <section className={`floorplan ${embedded ? 'floorplan--embedded' : ''}`}>
      <div className="floorplan__viewport" style={{ overflow: 'auto' }}>
        <div
          className="floorplan__surface"
          style={{ position: 'relative', minWidth: 800, minHeight: 500 }}
        >
          {booths.map((booth) => (
            <span
              key={booth.id}
              className={`booth booth--${booth.status}`}
              style={{
                position: 'absolute',
                left: booth.positionX,
                top: booth.positionY,
                width: booth.width,
                height: booth.height,
                minWidth: 45,
                minHeight: 35,
              }}
            >
              {booth.boothNumber}
            </span>
          ))}
        </div>
      </div>
      <div className="floorplan__toolbar">
        <span>
          <Accessibility size={18} /> Published accessible booth list
        </span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Booth</th>
              <th>Category</th>
              <th>Status</th>
              <th>Location</th>
              <th>Exhibitor</th>
              {currentUser?.role === 'attendee' && <th>Visit</th>}
            </tr>
          </thead>
          <tbody>
            {booths.map((booth) => (
              <tr key={booth.id}>
                <td className="mono">{booth.boothNumber}</td>
                <td>{booth.category}</td>
                <td>
                  <StatusBadge status={booth.status} />
                </td>
                <td>
                  {booth.positionX}, {booth.positionY}
                </td>
                <td>
                  {booth.allocatedExhibitorId ? (
                    <Link to={`/exhibitors/${booth.allocatedExhibitorId}?eventId=${encodeURIComponent(eventId)}`}>View profile</Link>
                  ) : (
                    '—'
                  )}
                </td>
                {currentUser?.role === 'attendee' && (
                  <td>
                    <button
                      className="button button--ghost button--sm"
                      onClick={() => visit.mutate(booth.id)}
                    >
                      Check in
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
