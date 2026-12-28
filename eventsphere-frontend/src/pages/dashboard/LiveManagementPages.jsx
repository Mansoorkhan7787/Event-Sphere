import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, Building2, CalendarDays, Check, Clock3, FileText, MapPin, Package, Users, XCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { LiveFloorPlan, SessionEditor } from './LivePlanning'
import { env } from '../../config/env'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState, PageHeader, StatusBadge } from '../../components/ui'
import { applicationService, boothService, eventService, registrationService } from '../../services'
import { mediaUrl } from '../../utils/mediaUrl'
import { useAppStore } from '../../stores/useAppStore'

const timeValue = (value) =>
  value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
const unwrap = (query) => query.data?.data

export { ExpoFormPage } from './ExpoFormPage'

export function ExpoManagementDetailPage() {
  const { eventId } = useParams()
  const query = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventService.getById(eventId),
  })
  const event = unwrap(query)
  if (query.isLoading)
    return (
      <div className="route-loader">
        <span />
        <p>Loading expo…</p>
      </div>
    )
  if (!event)
    return <EmptyState title="Expo not found" description="The requested expo is unavailable." />
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Expo overview"
        title={event.title}
        description={`${event.date} · ${event.venue}, ${event.city}`}
        actions={
          <Link className="button button--primary" to={`/admin/events/${event.id}/edit`}>
            Edit expo
          </Link>
        }
      />
      <section className="metrics-grid">
        <article>
          <CalendarDays />
          <span>Date</span>
          <strong>{event.date}</strong>
        </article>
        <article>
          <Users />
          <span>Registrations</span>
          <strong>
            {event.registrationCount || 0}/{event.maxAttendees}
          </strong>
        </article>
        <article>
          <StatusBadge status={event.status} />
          <span>Status</span>
          <strong>{event.status}</strong>
        </article>
        <article>
          <MapPin />
          <span>Venue</span>
          <strong>{event.city}</strong>
        </article>
      </section>
      <section className="management-link-grid">
        <Link to={`/admin/events/${event.id}/booths`}>
          <MapPin />
          <span>
            <strong>Booths</strong>
            <small>Manage booth inventory</small>
          </span>
        </Link>
        <Link to={`/admin/events/${event.id}/floor-plan`}>
          <MapPin />
          <span>
            <strong>Floor plan</strong>
            <small>View the live hall layout</small>
          </span>
        </Link>
        <Link to={`/admin/events/${event.id}/schedule`}>
          <Clock3 />
          <span>
            <strong>Schedule</strong>
            <small>Manage sessions</small>
          </span>
        </Link>
        <Link to={`/admin/applications?expoId=${encodeURIComponent(event.id)}`}>
          <Check />
          <span>
            <strong>Applications</strong>
            <small>Review participation requests</small>
          </span>
        </Link>
      </section>
    </div>
  )
}

export function ApplicationDetailPage({ exhibitorView = false }) {
  const { applicationId } = useParams()
  const [reason, setReason] = useState('')
  const [selectedBooth, setSelectedBooth] = useState('')
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['application', applicationId],
    queryFn: () => applicationService.getById(applicationId),
  })
  const application = unwrap(query)
  const myBooths = useQuery({
    queryKey: ['my-booths', application?.expoId],
    queryFn: () => boothService.getMyForExpo(application.expoId),
    enabled: exhibitorView && application?.status === 'approved' && Boolean(application?.expoId),
  })
  const canAssign = !exhibitorView && application?.status === 'approved' && Boolean(application?.expoId)
  const booths = useQuery({
    queryKey: ['booths', application?.expoId],
    queryFn: () => boothService.getByEvent(application.expoId),
    enabled: canAssign,
  })
  const boothAssignments = useQuery({
    queryKey: ['application-booths', applicationId],
    queryFn: async () => {
      const params = { expoId: application.expoId, exhibitorId: application.exhibitorId, limit: 100 }
      const responses = await Promise.all(['pending', 'confirmed'].map((status) => apiClient.get('/booth-reservations', { params: { ...params, status } })))
      return responses.flatMap((response) => response.data).filter((item) => item.status === 'confirmed' || new Date(item.expiresAt) > new Date())
    },
    enabled: canAssign && Boolean(application.exhibitorId),
  })
  const assign = useMutation({
    mutationFn: () => apiClient.post(`/applications/${applicationId}/allocate-booth`, { boothId: selectedBooth }),
    onSuccess: () => {
      setSelectedBooth('')
      client.invalidateQueries({ queryKey: ['booths', application.expoId] })
      client.invalidateQueries({ queryKey: ['application-booths', applicationId] })
      toast.success('Booth allocated to exhibitor')
    },
    onError: (error) => { client.invalidateQueries({ queryKey: ['booths', application.expoId] }); client.invalidateQueries({ queryKey: ['application-booths', applicationId] }); toast.error(error.message) },
  })
  const review = useMutation({
    mutationFn: (status) => applicationService.review(applicationId, status, status === 'rejected' ? reason : ''),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['application', applicationId] })
      client.invalidateQueries({ queryKey: ['resources', 'applications'] })
      toast.success('Application decision saved')
    },
    onError: (error) => toast.error(error.message),
  })
  if (query.isLoading)
    return (
      <div className="route-loader">
        <span />
        <p>Loading application…</p>
      </div>
    )
  if (!application)
    return <EmptyState title="Application not found" description="This record is unavailable." />
  const details = application.companyDetails || {}
  const allocatedBooth = myBooths.data?.data?.find((item) => item.reservationStatus === 'confirmed' && item.status === 'allocated')
  return (
    <div className="dashboard-page application-detail-page">
      <Link className="back-link" to={exhibitorView ? '/exhibitor/applications' : application.expoId ? `/admin/applications?expoId=${encodeURIComponent(application.expoId)}` : '/admin/applications'}>← Back to applications</Link>
      <PageHeader
        eyebrow="Application detail"
        title={details.companyName || 'Exhibitor application'}
        description={application.expoTitle ? `Expo: ${application.expoTitle}` : 'Expo unavailable'}
        actions={
          !exhibitorView && application.status === 'pending' && (
            <>
              <Button variant="secondary" disabled={review.isPending} onClick={() => review.mutate('rejected')}>
                <XCircle size={16} /> Reject
              </Button>
              <Button disabled={review.isPending} onClick={() => review.mutate('approved')}>
                <Check size={16} /> Approve
              </Button>
            </>
          )
        }
      />
      {exhibitorView && application.status === 'approved' && (
        <section className="panel application-allocation" aria-labelledby="your-booth-heading">
          <span className="application-details__icon"><MapPin size={20} aria-hidden="true" /></span>
          <div>
            <h2 id="your-booth-heading">Your booth</h2>
            {myBooths.isLoading ? <p>Loading booth allocation…</p> : myBooths.isError ? (
              <p role="alert">Unable to load your booth. <button type="button" onClick={() => myBooths.refetch()}>Try again</button></p>
            ) : allocatedBooth ? <p>Booth <strong>{allocatedBooth.boothNumber}</strong>{allocatedBooth.category ? ` · ${allocatedBooth.category}` : ''}</p> : <p>The organizer has not assigned a booth yet.</p>}
          </div>
        </section>
      )}
      {canAssign && (
        <section className="panel application-booth-assignment" aria-labelledby="assign-booth-heading">
          <h2 id="assign-booth-heading">Booth allocation</h2>
          <p>Choose an available booth for this approved exhibitor.</p>
          {booths.isLoading || boothAssignments.isLoading ? <p role="status">Loading booth availability…</p> : booths.isError || boothAssignments.isError ? (
            <div role="alert"><p>Unable to load booth availability.</p><Button variant="secondary" onClick={() => { booths.refetch(); boothAssignments.refetch() }}>Try again</Button></div>
          ) : boothAssignments.data?.length ? (
            <p>This exhibitor already has an active booth reservation. Review it on the floor plan before assigning another.</p>
          ) : (booths.data?.data || []).filter((booth) => booth.status === 'available').length ? (
            <form onSubmit={(event) => { event.preventDefault(); assign.mutate() }}>
              <label><span>Available booth</span><select value={selectedBooth} onChange={(event) => setSelectedBooth(event.target.value)} required><option value="">Select a booth</option>{booths.data.data.filter((booth) => booth.status === 'available').map((booth) => <option key={booth.id} value={booth.id}>{booth.boothNumber} — {booth.category}</option>)}</select></label>
              <Button type="submit" disabled={!selectedBooth} loading={assign.isPending}>Allocate booth</Button>
            </form>
          ) : <p>No booths are available. Add a booth on the floor plan first.</p>}
          <Link to={`/admin/events/${application.expoId}/floor-plan`}>View floor plan</Link>
        </section>
      )}
      <div className="application-details">
        <section className="panel application-details__card" aria-labelledby="company-info-heading">
          <div className="application-details__heading">
            <span className="application-details__icon"><Building2 size={20} /></span>
            <div><h2 id="company-info-heading">Company information</h2><p>Details supplied by the exhibitor.</p></div>
            <StatusBadge status={application.status} />
          </div>
          {details.logoUrl && <div className="application-details__logo"><img src={mediaUrl(details.logoUrl)} alt={`${details.companyName || 'Company'} logo`} /><div><strong>Company logo</strong><p>Submitted with this application</p></div></div>}
          {!exhibitorView && application.expoId && (
            <Link className="application-details__expo-link" to={`/admin/events/${application.expoId}`}>View the expo and its floor plan →</Link>
          )}
          <dl className="application-details__grid">
            <div><dt>Company</dt><dd>{details.companyName || 'Not supplied'}</dd></div>
            <div><dt>Industry</dt><dd>{details.industry || 'Not supplied'}</dd></div>
            <div><dt>Website</dt><dd>{details.website || 'Not supplied'}</dd></div>
            <div><dt>Contact email</dt><dd>{details.contactEmail || 'Not supplied'}</dd></div>
            {details.source === 'companyProfile' && <><div><dt>Contact phone</dt><dd>{details.contactPhone || 'Not supplied'}</dd></div><div><dt>Address</dt><dd>{[details.address?.line1, details.address?.line2, details.address?.city, details.address?.country, details.address?.postalCode].filter(Boolean).join(', ') || 'Not supplied'}</dd></div></>}
          </dl>
          {!exhibitorView && application.status === 'pending' && (
            <label className="application-details__reason"><span>Reason for rejection (optional)</span><textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={2000} /></label>
          )}
          {application.status === 'rejected' && application.rejectionReason && (
            <div className="application-details__rejection"><strong>Reason for rejection</strong><p>{application.rejectionReason}</p></div>
          )}
        </section>
        <section className="panel application-details__card" aria-labelledby="participation-heading">
          <div className="application-details__heading">
            <span className="application-details__icon"><Package size={20} /></span>
            <div><h2 id="participation-heading">{details.source === 'companyProfile' ? 'Company description' : 'Products and participation'}</h2><p>{details.source === 'companyProfile' ? 'Description saved with the company profile.' : 'What the exhibitor plans to showcase.'}</p></div>
          </div>
          <p className="application-details__description">{application.productsDescription || 'No description supplied.'}</p>
        </section>
        <section className="panel application-details__card" aria-labelledby="documents-heading">
          <div className="application-details__heading">
            <span className="application-details__icon"><FileText size={20} /></span>
            <div><h2 id="documents-heading">Supporting documents</h2><p>Files submitted with this application.</p></div>
          </div>
          {application.documents?.length ? (
            <ul className="application-details__documents">
              {application.documents.map((id, index) => (
                <li key={id}><FileText size={18} aria-hidden="true" /><span>Document {index + 1}</span><a href={`${env.apiBaseUrl}/uploads/${id}`} target="_blank" rel="noreferrer">Open document {index + 1} <span aria-hidden="true">↗</span></a></li>
              ))}
            </ul>
          ) : <p className="application-details__description">No documents supplied.</p>}
        </section>
      </div>
    </div>
  )
}

export function ExhibitorApplicationForm() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const userId = useAppStore((state) => state.currentUser?.id)
  const existing = useQuery({
    queryKey: ['expo-application-check', userId, eventId],
    queryFn: () => apiClient.get('/applications', { params: { expoId: eventId, limit: 1 } }),
    refetchOnMount: 'always',
  })
  const profileQuery = useQuery({
    queryKey: ['company-profile', userId],
    queryFn: () => apiClient.get('/profile/me'),
    enabled: !existing.isLoading && !existing.isError && !existing.data?.data?.length,
    refetchOnMount: 'always',
  })
  const expoQuery = useQuery({ queryKey: ['event', eventId], queryFn: () => eventService.getById(eventId) })
  const submit = useMutation({
    mutationFn: () => applicationService.create({ expoId: eventId, useCompanyProfile: true }),
    onSuccess: () => { toast.success('Application submitted for review'); navigate('/exhibitor/applications') },
    onError: (error) => { toast.error(error.message); existing.refetch() },
  })
  if (existing.isLoading || existing.isFetching) return <div className="route-loader" role="status">Checking your application…</div>
  if (existing.isError) return <EmptyState title="Unable to check your application" description="Please try again before applying." action={<Button onClick={() => existing.refetch()}>Try again</Button>} />
  if (existing.data?.data?.length) return <EmptyState title="Application already submitted" description="You have already applied for this expo. You can review the application and its status." action={<Link className="button button--primary" to={'/exhibitor/applications/' + existing.data.data[0].id}>View application</Link>} />
  if (profileQuery.isLoading) return <div className="route-loader" role="status">Loading your company profile…</div>
  if (profileQuery.isError) return <EmptyState title="Unable to load your company profile" description="Please try again before applying." action={<Button onClick={() => profileQuery.refetch()}>Try again</Button>} />
  const profile = profileQuery.data?.data
  if (!profile?.companyName?.trim() || !profile?.industry?.trim()) return <EmptyState title="Complete your company profile" description="Add your company name and industry before applying. Your saved company information will be sent to the organizer." action={<Link className="button button--primary" to="/exhibitor/company-profile">Go to company profile</Link>} />
  const expo = expoQuery.data?.data
  return (
    <div className="dashboard-page application-detail-page">
      <PageHeader eyebrow="Exhibitor application" title="Apply for this expo" description={expo?.title ? 'Your application for ' + expo.title : 'Review your saved company profile before applying.'} />
      <section className="panel application-details__card application-profile-review" aria-labelledby="application-profile-heading">
        <div className="application-details__heading">
          <span className="application-details__icon"><Building2 size={20} aria-hidden="true" /></span>
          <div><h2 id="application-profile-heading">Your company profile</h2><p>The organizer will receive a copy of these details for review.</p></div>
        </div>
        {profile.companyLogoUrl && <div className="application-details__logo"><img src={mediaUrl(profile.companyLogoUrl)} alt={profile.companyName + ' logo'} /><div><strong>{profile.companyName}</strong><p>Company logo</p></div></div>}
        <dl className="application-details__grid">
          <div><dt>Company</dt><dd>{profile.companyName}</dd></div>
          <div><dt>Industry</dt><dd>{profile.industry}</dd></div>
          <div><dt>Website</dt><dd>{profile.website || 'Not provided'}</dd></div>
          <div><dt>Contact email</dt><dd>{profile.contactEmail || 'Not provided'}</dd></div>
          <div><dt>Contact phone</dt><dd>{profile.contactPhone || 'Not provided'}</dd></div>
          <div><dt>Address</dt><dd>{[profile.address?.line1, profile.address?.line2, profile.address?.city, profile.address?.country, profile.address?.postalCode].filter(Boolean).join(', ') || 'Not provided'}</dd></div>
        </dl>
        <div className="application-profile-review__description"><strong>Company description</strong><p>{profile.description || 'No description provided.'}</p></div>
        <p className="application-profile-review__note">Your profile contact details will be shared with the organizer for this application.</p>
        <div className="application-profile-review__actions"><Link className="button button--secondary" to="/exhibitor/company-profile">Edit company profile</Link><Button loading={submit.isPending} disabled={submit.isPending || expoQuery.isLoading || expoQuery.isError || !expo} onClick={() => submit.mutate()}>Submit application</Button></div>
        {expoQuery.isError && <p role="alert">Unable to load this expo. <button type="button" onClick={() => expoQuery.refetch()}>Try again</button></p>}
      </section>
    </div>
  )
}

export function EventRegistrationPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const userId = useAppStore((state) => state.currentUser?.id)
  const existing = useQuery({
    queryKey: ['expo-registration-check', userId, eventId],
    queryFn: () => apiClient.get('/registrations/events', { params: { expoId: eventId, limit: 1 } }),
    refetchOnMount: 'always',
  })
  const eventQuery = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventService.getById(eventId),
  })
  const register = useMutation({
    mutationFn: () => registrationService.registerEvent({ expoId: eventId }),
    onSuccess: () => {
      toast.success('Registration confirmed')
      navigate('/attendee/registrations')
    },
    onError: (error) => { toast.error(error.message); existing.refetch() },
  })
  const event = unwrap(eventQuery)
  if (existing.isLoading || existing.isFetching) return <div className="route-loader" role="status">Checking your registration…</div>
  if (existing.isError) return <EmptyState title="Unable to check your registration" description="Please try again before registering." action={<Button onClick={() => existing.refetch()}>Try again</Button>} />
  if (existing.data?.data?.length) return <EmptyState title="Already registered" description="You have already registered for this expo. View your registration and ticket details." action={<Link className="button button--primary" to="/attendee/registrations">View my registrations</Link>} />
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Event registration"
        title={event ? `Register for ${event.title}` : 'Event registration'}
        description="Your authenticated profile will be used for this registration."
      />
      <section className="review-card">
        <h2>Confirm registration</h2>
        <p>
          {event?.date} · {event?.venue}, {event?.city}
        </p>
        <label className="checkbox-label">
          <input type="checkbox" required id="consent" />
          <span>I agree to event terms and consent to registration data processing.</span>
        </label>
        <Button
          size="lg"
          onClick={() =>
            document.getElementById('consent').checked
              ? register.mutate()
              : toast.error('Consent is required')
          }
          loading={register.isPending}
        >
          Confirm registration
        </Button>
      </section>
    </div>
  )
}

export function FloorPlanPage({ mode }) {
  return <LiveFloorPlan mode={mode} />
}

export function SchedulePage({ admin = false, exhibitor = false }) {
  return <SessionEditor admin={admin} exhibitor={exhibitor} />
}

export function SessionDetailPage() {
  const { sessionId } = useParams()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => apiClient.get(`/sessions/${sessionId}`),
  })
  const registrationQuery = useQuery({
    queryKey: ['session-registration', sessionId],
    queryFn: () => apiClient.get('/registrations/sessions', { params: { sessionId, status: 'confirmed', limit: 1 } }),
  })
  const bookmarkQuery = useQuery({
    queryKey: ['session-bookmark', sessionId],
    queryFn: () => apiClient.get('/bookmarks', { params: { sessionId, limit: 1 } }),
  })
  const session = unwrap(query)
  const register = useMutation({
    mutationFn: () => registrationService.registerSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['session-registration', sessionId] })
      queryClient.invalidateQueries({ queryKey: ['session', sessionId] })
      toast.success('Session registration confirmed')
    },
    onError: (error) => toast.error(error.message),
  })
  const bookmark = useMutation({
    mutationFn: () => registrationService.toggleBookmark(sessionId),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['session-bookmark', sessionId] })
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      toast.success(response.message)
    },
    onError: (error) => toast.error(error.message),
  })
  if (query.isLoading)
    return (
      <div className="route-loader">
        <span />
        <p>Loading session…</p>
      </div>
    )
  if (query.isError || !session)
    return (
      <EmptyState
        title="Unable to load session"
        description={query.error?.message || 'This session is unavailable.'}
        action={<Button onClick={() => query.refetch()}>Try again</Button>}
      />
    )
  return (
    <div className="dashboard-page">
      <div className="session-detail">
        <main>
          <StatusBadge status={session.status} /> <span>{session.sessionType}</span>
          <h1>{session.title}</h1>
          <p>{session.description}</p>
          <div className="session-detail__facts">
            <span>
              <Clock3 /> {timeValue(session.startTime)}–{timeValue(session.endTime)}
            </span>
            <span>
              <MapPin /> {session.location}
            </span>
            <span>
              <Users /> {session.registrationCount}/{session.capacity}
            </span>
          </div>
        </main>
        <aside>
          <h3>Build your agenda</h3>
          {registrationQuery.isError ? (
            <Button variant="secondary" onClick={() => registrationQuery.refetch()}>
              Retry registration status
            </Button>
          ) : (
            <Button
              onClick={() => register.mutate()}
              loading={registrationQuery.isLoading || register.isPending}
              disabled={Boolean(registrationQuery.data?.data?.length)}
            >
              {registrationQuery.data?.data?.length ? 'Registration confirmed' : 'Register for session'}
            </Button>
          )}
          {bookmarkQuery.isError ? (
            <Button variant="secondary" onClick={() => bookmarkQuery.refetch()}>Retry bookmark status</Button>
          ) : (
            <Button variant="secondary" onClick={() => bookmark.mutate()} loading={bookmarkQuery.isLoading || bookmark.isPending}>
              <Bookmark size={17} /> {bookmarkQuery.data?.data?.length ? 'Remove bookmark' : 'Bookmark and enable reminder'}
            </Button>
          )}
        </aside>
      </div>
    </div>
  )
}

export function BookmarksPage() {
  const query = useQuery({
    queryKey: ['bookmarks'],
    queryFn: () => apiClient.get('/bookmarks', { params: { limit: 100 } }),
  })
  const bookmarks = query.data?.data || []
  const sessions = useQueries({
    queries: bookmarks.map((item) => ({
      queryKey: ['session', item.sessionId],
      queryFn: () => apiClient.get(`/sessions/${item.sessionId}`),
      enabled: Boolean(item.sessionId),
    })),
  })
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Saved agenda"
        title="Bookmarked sessions"
        description="Keep track of the sessions you want to attend."
      />
      {query.isError ? (
        <EmptyState
          title="Unable to load bookmarks"
          description={query.error?.message || 'Please try again.'}
          action={<Button onClick={() => query.refetch()}>Try again</Button>}
        />
      ) : (
        <>
          <div className="bookmark-grid">
            {bookmarks.map((item, index) => {
              const session = sessions[index].data?.data
              return (
                <article key={item.id}>
                  <Bookmark />
                  <h2>
                    {session?.title ||
                      (sessions[index].isLoading ? 'Loading session…' : 'Session unavailable')}
                  </h2>
                  <p>
                    {session
                      ? `${timeValue(session.startTime)} · ${session.location}`
                      : 'Session details could not be loaded.'}
                  </p>
                  <Link
                    className="button button--primary button--sm"
                    to={`/attendee/sessions/${item.sessionId}`}
                  >
                    View session
                  </Link>
                </article>
              )
            })}
          </div>
          {!query.isLoading && !bookmarks.length && (
            <EmptyState title="No bookmarks" description="Bookmark a session to see it here." />
          )}
        </>
      )}
    </div>
  )
}
