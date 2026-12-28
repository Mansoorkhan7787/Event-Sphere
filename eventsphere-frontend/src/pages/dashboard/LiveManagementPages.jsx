import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, Building2, CalendarDays, Check, Clock3, FileText, MapPin, Package, Users, XCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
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
            <div><h2 id="participation-heading">Products and participation</h2><p>What the exhibitor plans to showcase.</p></div>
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
  const [logo, setLogo] = useState(null)
  const [logoPreview, setLogoPreview] = useState('')
  useEffect(() => () => { if (logoPreview) URL.revokeObjectURL(logoPreview) }, [logoPreview])
  const submit = useMutation({
    mutationFn: async (form) => {
      const formData = new FormData(form)
      const values = Object.fromEntries(formData)
      const logoFile = logo
      if (logoFile?.size && (!['image/png', 'image/jpeg', 'image/webp'].includes(logoFile.type) || !/\.(png|jpe?g|webp)$/i.test(logoFile.name)))
        throw new Error('Company logo must be a PNG, JPG, JPEG or WebP image.')
      if (logoFile?.size > 5 * 1024 * 1024) throw new Error('Company logo must be 5 MB or smaller.')
      const files = formData.getAll('documents').filter((file) => file.size)
      if (files.length > 10) throw new Error('Please select no more than 10 PDF documents.')
      if (files.some((file) => file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf'))) throw new Error('Supporting documents must be PDF files.')
      const currentProfile = await apiClient.get('/profile/me')
      if (!currentProfile.data)
        await apiClient.put('/profile/me', {
          companyName: values.companyName,
          industry: values.industry,
          contactEmail: values.contactEmail,
          website: values.website,
        })
      let logoUrl = ''
      if (logoFile?.size) {
        const upload = new FormData()
        upload.append('category', 'companyLogo')
        upload.append('file', logoFile)
        logoUrl = (await apiClient.post('/uploads', upload)).data.url
      }
      const documents = []
      for (const file of files) {
        const data = new FormData()
        data.append('category', 'applicationDocument')
        data.append('file', file)
        const uploaded = await apiClient.post('/uploads', data)
        documents.push(uploaded.data.id)
      }
      return applicationService.create({
        expoId: eventId,
        companyDetails: {
          companyName: values.companyName,
          industry: values.industry,
          website: values.website,
          contactEmail: values.contactEmail,
          ...(logoUrl ? { logoUrl } : {}),
        },
        productsDescription: values.productsDescription,
        documents,
      })
    },
    onSuccess: () => {
      toast.success('Application submitted')
      navigate('/exhibitor/applications')
    },
    onError: (error) => { toast.error(error.message); existing.refetch() },
  })
  if (existing.isLoading || existing.isFetching) return <div className="route-loader" role="status">Checking your application…</div>
  if (existing.isError) return <EmptyState title="Unable to check your application" description="Please try again before applying." action={<Button onClick={() => existing.refetch()}>Try again</Button>} />
  if (existing.data?.data?.length) return <EmptyState title="Application already submitted" description="You have already applied for this expo. You can review the application and its status." action={<Link className="button button--primary" to={`/exhibitor/applications/${existing.data.data[0].id}`}>View application</Link>} />
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Exhibitor application"
        title="Apply for this expo"
        description="Your application is submitted directly to the organizer."
      />
      <form
        className="management-form management-form--single exhibitor-application-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit.mutate(e.currentTarget)
        }}
      >
        <section className="form-section">
          <div>
            <span>01</span>
            <h2>Company and participation</h2>
          </div>
          <div>
            <div className="field-row">
              <label>
                <span>Company name</span>
                <input name="companyName" required />
              </label>
              <label>
                <span>Industry</span>
                <input name="industry" required />
              </label>
            </div>
            <div className="field-row">
              <label>
                <span>Website</span>
                <input name="website" type="url" />
              </label>
              <label>
                <span>Contact email</span>
                <input name="contactEmail" type="email" required />
              </label>
            </div>
            <label className="application-logo-upload">
              <span>Company logo or image <small>(optional)</small></span>
              <span className="application-logo-upload__body">
                {logoPreview ? <img src={logoPreview} alt="Company logo preview" /> : <span className="application-logo-upload__placeholder"><Building2 size={24} aria-hidden="true" /></span>}
                <span><input name="companyLogo" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={(event) => { const file = event.target.files?.[0] || null; setLogo(file); setLogoPreview(file ? URL.createObjectURL(file) : '') }} /><small>PNG, JPG, JPEG or WebP, up to 5 MB.</small></span>
              </span>
            </label>
            <label>
              <span>Products and participation</span>
              <textarea name="productsDescription" rows="6" required />
            </label>
            <label>
              <span>Supporting documents (PDF, up to 10 files)</span>
              <input name="documents" type="file" accept="application/pdf" multiple />
            </label>
          </div>
        </section>
        <footer className="form-actions">
          <Button type="submit" loading={submit.isPending}>
            Submit application
          </Button>
        </footer>
      </form>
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
