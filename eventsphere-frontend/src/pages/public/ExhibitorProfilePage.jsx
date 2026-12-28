import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Building2, Globe, Mail, MapPin, Package } from 'lucide-react'
import '../../styles/exhibitor-profile.css'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState } from '../../components/ui'
import { env } from '../../config/env'
import { boothService, exhibitorService } from '../../services'
import { useAppStore } from '../../stores/useAppStore'

export function ExhibitorProfilePage() {
  const { exhibitorId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const eventId = searchParams.get('eventId')
  const [page, setPage] = useState(1)
  const currentUser = useAppStore((state) => state.currentUser)
  const query = useQuery({
    queryKey: ['exhibitor', exhibitorId],
    queryFn: () => exhibitorService.getById(exhibitorId),
  })
  const products = useQuery({
    queryKey: ['exhibitor-products', exhibitorId, eventId, page],
    queryFn: () =>
      eventId
        ? apiClient.get(`/events/${eventId}/exhibitors/${exhibitorId}/products`, {
            params: { page, limit: 12 },
          })
        : apiClient.get('/products', {
            params: { exhibitorId, isPublished: true, page, limit: 12 },
          }),
    enabled: !env.useMocks,
  })
  const booths = useQuery({
    queryKey: ['public-booths', eventId],
    queryFn: () => boothService.getByEvent(eventId),
    enabled: !env.useMocks && Boolean(eventId),
  })
  const inquiry = useMutation({
    mutationFn: () => apiClient.post('/conversations', { participantId: query.data.data.userId, ...(eventId ? { expoId: eventId } : {}) }),
    onSuccess: (result) =>
      navigate(`/${currentUser.role}/messages`, { state: { conversationId: result.data.id } }),
    onError: (error) => toast.error(error.message),
  })
  if (query.isLoading)
    return (
      <div className="route-loader">
        <span />
        <p>Loading exhibitor…</p>
      </div>
    )
  if (eventId && !env.useMocks && products.isLoading)
    return (
      <div className="route-loader">
        <span />
        <p>Checking event participation…</p>
      </div>
    )
  if (eventId && !env.useMocks && products.isError)
    return (
      <EmptyState
        title="Event exhibitor unavailable"
        description="This exhibitor could not be verified for this event. Please return to the event directory and try again."
        action={
          <Link to={`/exhibitors?eventId=${encodeURIComponent(eventId)}`}>
            Back to event exhibitors
          </Link>
        }
      />
    )
  const exhibitor = query.data?.data
  if (!exhibitor)
    return <EmptyState title="Exhibitor not found" description="This profile is unavailable." />
  const logo = exhibitor.companyLogoUrl?.startsWith('/api/')
    ? `${new URL(env.apiBaseUrl).origin}${exhibitor.companyLogoUrl}`
    : exhibitor.companyLogoUrl
  const catalogue = env.useMocks ? exhibitor.products || [] : products.data?.data || []
  const isOwner = Boolean(currentUser?.id && exhibitor.userId && String(currentUser.id) === String(exhibitor.userId))
  const locations = (booths.data?.data || []).filter((booth) =>
    booth.status === 'allocated' && String(booth.allocatedExhibitorId?.id || booth.allocatedExhibitorId) === exhibitorId,
  )
  return (
    <article className="company-profile-public">
      <Link className="company-profile-public__back" to={eventId ? `/exhibitors?eventId=${encodeURIComponent(eventId)}` : '/exhibitors'}><ArrowLeft size={16} aria-hidden="true" /> Back to exhibitors</Link>
      <header>
        <div className="company-profile-public__logo">
          {logo ? (
            <img
              src={logo}
              alt={`${exhibitor.name} logo`}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            exhibitor.initials || exhibitor.name?.slice(0, 2).toUpperCase() || 'EX'
          )}
        </div>
        <div>
          <span className="eyebrow">{eventId ? 'Approved event exhibitor' : 'Exhibitor'}</span>
          <h1>{exhibitor.name}</h1>
          <p>{exhibitor.industry}</p>
        </div>
        {!env.useMocks &&
          exhibitor.publicContactEnabled &&
          (currentUser ? (
            <Button onClick={() => inquiry.mutate()} loading={inquiry.isPending}>
              Send inquiry
            </Button>
          ) : (
            <Link className="button button--primary" to="/login">
              Sign in to send inquiry
            </Link>
          ))}
      </header>
      <div className="company-profile-public__grid">
        <main>
          <section>
            <div className="company-profile-public__section-heading"><span className="company-profile-public__section-icon"><Building2 size={20} aria-hidden="true" /></span><div><span className="eyebrow">About the company</span><h2>Company overview</h2></div></div>
            <p className="company-profile-public__description">{exhibitor.description || 'This company has not added a public description yet.'}</p>
            {isOwner && <Link className="company-profile-public__website" to="/exhibitor/company-profile">Edit company profile <ArrowUpRight size={15} aria-hidden="true" /></Link>}
            {exhibitor.website && (
              <a className="company-profile-public__website" href={exhibitor.website} target="_blank" rel="noreferrer">
                <Globe size={16} aria-hidden="true" /> Visit company website <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )}
          </section>
          <section>
            <div className="company-profile-public__section-heading"><span className="company-profile-public__section-icon"><Package size={20} aria-hidden="true" /></span><div><span className="eyebrow">Company catalogue</span><h2>Products and services</h2></div></div>
            <div className="product-showcase">
              {catalogue.map((product, index) => (
                <article key={product.id || index}>
                  <span className="product-showcase__icon"><Package size={18} aria-hidden="true" /></span>
                  <h3>{typeof product === 'string' ? product : product.name}</h3>
                  {product.description && <p>{product.description}</p>}
                  {typeof product !== 'string' && (product.category || product.type) && (
                    <div className="product-showcase__details">
                      {product.type && <span>{product.type === 'service' ? 'Service' : 'Product'}</span>}
                      {product.category && <span>{product.category}</span>}
                    </div>
                  )}
                </article>
              ))}
            </div>
            {products.isLoading && <p>Loading products…</p>}
            {products.isError && <p>Products could not be loaded. Please try again.</p>}
            {!products.isLoading && !products.isError && !catalogue.length && (
              <p>
                {eventId
                  ? 'No published products assigned to a booth at this event yet.'
                  : 'No published products yet.'}
                {isOwner && <> <Link to="/exhibitor/products">Manage products and services</Link>.</>}
              </p>
            )}
            {products.data?.pagination?.pages > 1 && (
              <div className="result-toolbar">
                <Button variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <span>
                  Page {page} of {products.data.pagination.pages}
                </span>
                <Button
                  variant="ghost"
                  disabled={page >= products.data.pagination.pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </section>
        </main>
        <aside>
          <div className="company-profile-public__aside-heading"><span className="company-profile-public__section-icon"><Building2 size={19} aria-hidden="true" /></span><div><span className="eyebrow">At a glance</span><h2>Company details</h2></div></div>
          <dl>
            <div>
              <dt>Industry</dt>
              <dd>{exhibitor.industry || 'Not specified'}</dd>
            </div>
            {eventId && (
              <div>
                <dt>Booth location</dt>
                <dd>
                  {booths.isLoading ? 'Loading booth location…' : booths.isError ? 'Booth location unavailable' : locations.length ? locations.map((booth) => booth.boothNumber).join(', ') : 'Not assigned yet'}
                  <Link className="company-profile-public__detail-link" to={`/events/${encodeURIComponent(eventId)}#floor-plan`}><MapPin size={15} aria-hidden="true" /> View floor plan <ArrowUpRight size={14} aria-hidden="true" /></Link>
                </dd>
              </div>
            )}
            {exhibitor.publicContactEnabled && exhibitor.contactEmail && (
              <div>
                <dt>Public email</dt>
                <dd>
                  <a className="company-profile-public__detail-link" href={`mailto:${exhibitor.contactEmail}`}><Mail size={15} aria-hidden="true" /> {exhibitor.contactEmail}</a>
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </article>
  )
}
