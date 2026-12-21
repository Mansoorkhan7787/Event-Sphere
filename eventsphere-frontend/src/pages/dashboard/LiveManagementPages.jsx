import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, CalendarDays, Check, Clock3, MapPin, Users, XCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LiveFloorPlan, SessionEditor } from './LivePlanning'
import { env } from '../../config/env'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState, PageHeader, StatusBadge } from '../../components/ui'
import { applicationService, eventService, registrationService } from '../../services'
import { useAppStore } from '../../stores/useAppStore'

const dateValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : ''
const timeValue = (value) => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
const unwrap = (query) => query.data?.data

export function ExpoFormPage({ edit = false }) {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const currentUser = useAppStore((state) => state.currentUser)
  const eventQuery = useQuery({ queryKey: ['event', eventId], queryFn: () => eventService.getById(eventId), enabled: edit })
  const event = unwrap(eventQuery)
  const save = useMutation({
    mutationFn: async (form) => {
      const values = Object.fromEntries(new FormData(form))
      const payload = { ...values, organizerId: currentUser?.id, slug: values.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), maxAttendees: Number(values.maxAttendees), openingTime: values.openingTime, closingTime: values.closingTime }
      return edit ? eventService.update(eventId, payload) : eventService.create(payload)
    },
    onSuccess: (response) => { toast.success(edit ? 'Expo updated' : 'Expo created'); navigate(`/admin/events/${response.data.id || eventId}`) },
    onError: (error) => toast.error(error.message),
  })
  if (eventQuery.isLoading) return <div className="route-loader"><span /><p>Loading expo…</p></div>
  return <div className="dashboard-page"><PageHeader eyebrow={edit ? 'Edit expo' : 'New expo'} title={edit ? `Update ${event?.title || 'expo'}` : 'Create a complete expo'} description="Saved directly to the EventSphere API and MongoDB." /><form className="management-form management-form--single" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget) }}><section className="form-section"><div><span>01</span><h2>Expo information</h2><p>Public identity, schedule and capacity.</p></div><div><label><span>Title</span><input name="title" required defaultValue={event?.title} /></label><label><span>Description</span><textarea name="description" required rows="5" defaultValue={event?.description} /></label><div className="field-row"><label><span>Category</span><input name="category" required defaultValue={event?.category} /></label><label><span>Theme</span><input name="theme" defaultValue={event?.theme} /></label></div><div className="field-row"><label><span>Venue</span><input name="venue" required defaultValue={event?.venue} /></label><label><span>City</span><input name="city" required defaultValue={event?.city} /></label></div><div className="field-row"><label><span>Start date</span><input name="startDate" type="date" required defaultValue={dateValue(event?.startDate)} /></label><label><span>End date</span><input name="endDate" type="date" required defaultValue={dateValue(event?.endDate)} /></label></div><div className="field-row"><label><span>Opening time</span><input name="openingTime" type="time" defaultValue={event?.openingTime || '09:00'} /></label><label><span>Closing time</span><input name="closingTime" type="time" defaultValue={event?.closingTime || '18:00'} /></label></div><div className="field-row"><label><span>Maximum attendees</span><input name="maxAttendees" type="number" min="1" required defaultValue={event?.maxAttendees || 1000} /></label><label><span>Status</span><select name="status" defaultValue={event?.status || 'draft'}><option value="draft">Draft</option><option value="published">Published</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label></div></div></section><footer className="form-actions"><Button type="button" variant="ghost" onClick={() => navigate('/admin/events')}>Cancel</Button><Button type="submit" loading={save.isPending}>{edit ? 'Save changes' : 'Create expo'}</Button></footer></form></div>
}

export function ExpoManagementDetailPage() {
  const { eventId } = useParams()
  const query = useQuery({ queryKey: ['event', eventId], queryFn: () => eventService.getById(eventId) })
  const event = unwrap(query)
  if (query.isLoading) return <div className="route-loader"><span /><p>Loading expo…</p></div>
  if (!event) return <EmptyState title="Expo not found" description="The requested expo is unavailable." />
  return <div className="dashboard-page"><PageHeader eyebrow="Expo overview" title={event.title} description={`${event.date} · ${event.venue}, ${event.city}`} actions={<Link className="button button--primary" to={`/admin/events/${event.id}/edit`}>Edit expo</Link>} /><section className="metrics-grid"><article><CalendarDays /><span>Date</span><strong>{event.date}</strong></article><article><Users /><span>Registrations</span><strong>{event.registrationCount || 0}/{event.maxAttendees}</strong></article><article><StatusBadge status={event.status} /><span>Status</span><strong>{event.status}</strong></article><article><MapPin /><span>Venue</span><strong>{event.city}</strong></article></section><section className="management-link-grid"><Link to={`/admin/events/${event.id}/booths`}><MapPin /><span><strong>Booths</strong><small>Manage booth inventory</small></span></Link><Link to={`/admin/events/${event.id}/floor-plan`}><MapPin /><span><strong>Floor plan</strong><small>View the live hall layout</small></span></Link><Link to={`/admin/events/${event.id}/schedule`}><Clock3 /><span><strong>Schedule</strong><small>Manage sessions</small></span></Link><Link to="/admin/applications"><Check /><span><strong>Applications</strong><small>Review participation requests</small></span></Link></section></div>
}

export function ApplicationDetailPage({ exhibitorView = false }) {
  const { applicationId } = useParams()
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['application', applicationId], queryFn: () => applicationService.getById(applicationId) })
  const application = unwrap(query)
  const review = useMutation({ mutationFn: (status) => applicationService.review(applicationId, status), onSuccess: () => { client.invalidateQueries({ queryKey: ['application', applicationId] }); toast.success('Application decision saved') }, onError: (error) => toast.error(error.message) })
  if (query.isLoading) return <div className="route-loader"><span /><p>Loading application…</p></div>
  if (!application) return <EmptyState title="Application not found" description="This record is unavailable." />
  const details = application.companyDetails || {}
  return <div className="dashboard-page"><PageHeader eyebrow="Application detail" title={details.companyName || 'Exhibitor application'} description={`Reference ${application.id}`} actions={!exhibitorView && <><Button variant="secondary" onClick={() => review.mutate('rejected')}><XCircle size={16} /> Reject</Button><Button onClick={() => review.mutate('approved')}><Check size={16} /> Approve</Button></>} /><section className="panel detail-sections"><div className="detail-section__heading"><h2>Company information</h2><StatusBadge status={application.status} /></div><dl className="detail-list"><div><dt>Company</dt><dd>{details.companyName || 'Not supplied'}</dd></div><div><dt>Industry</dt><dd>{details.industry || 'Not supplied'}</dd></div><div><dt>Website</dt><dd>{details.website || 'Not supplied'}</dd></div><div><dt>Contact</dt><dd>{details.contactEmail || 'Not supplied'}</dd></div></dl><h2>Products and participation</h2><p>{application.productsDescription}</p><h2>Supporting documents</h2>{application.documents?.length ? <ul>{application.documents.map((id, index) => <li key={id}><a href={`${env.apiBaseUrl}/uploads/${id}`} target="_blank" rel="noreferrer">Open document {index + 1}</a></li>)}</ul> : <p>No documents supplied.</p>}</section></div>
}

export function ExhibitorApplicationForm() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const submit = useMutation({ mutationFn: async (form) => { const formData = new FormData(form); const values = Object.fromEntries(formData); const files = formData.getAll('documents').filter((file) => file.size); const documents = []; for (const file of files) { const data = new FormData(); data.append('category', 'applicationDocument'); data.append('file', file); const uploaded = await apiClient.post('/uploads', data); documents.push(uploaded.data.id) } return applicationService.create({ expoId: eventId, companyDetails: { companyName: values.companyName, industry: values.industry, website: values.website, contactEmail: values.contactEmail }, productsDescription: values.productsDescription, documents }) }, onSuccess: () => { toast.success('Application submitted'); navigate('/exhibitor/applications') }, onError: (error) => toast.error(error.message) })
  return <div className="dashboard-page"><PageHeader eyebrow="Exhibitor application" title="Apply for this expo" description="Your application is submitted directly to the organizer." /><form className="management-form management-form--single" onSubmit={(e) => { e.preventDefault(); submit.mutate(e.currentTarget) }}><section className="form-section"><div><span>01</span><h2>Company and participation</h2></div><div><div className="field-row"><label><span>Company name</span><input name="companyName" required /></label><label><span>Industry</span><input name="industry" required /></label></div><div className="field-row"><label><span>Website</span><input name="website" type="url" /></label><label><span>Contact email</span><input name="contactEmail" type="email" required /></label></div><label><span>Products and participation</span><textarea name="productsDescription" rows="6" required /></label><label><span>Supporting documents (PDF, up to 10 files)</span><input name="documents" type="file" accept="application/pdf" multiple /></label></div></section><footer className="form-actions"><Button type="submit" loading={submit.isPending}>Submit application</Button></footer></form></div>
}

export function EventRegistrationPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const eventQuery = useQuery({ queryKey: ['event', eventId], queryFn: () => eventService.getById(eventId) })
  const register = useMutation({ mutationFn: () => registrationService.registerEvent({ expoId: eventId }), onSuccess: () => { toast.success('Registration confirmed'); navigate('/attendee/registrations') }, onError: (error) => toast.error(error.message) })
  const event = unwrap(eventQuery)
  return <div className="dashboard-page"><PageHeader eyebrow="Event registration" title={event ? `Register for ${event.title}` : 'Event registration'} description="Your authenticated profile will be used for this registration." /><section className="review-card"><h2>Confirm registration</h2><p>{event?.date} · {event?.venue}, {event?.city}</p><label className="checkbox-label"><input type="checkbox" required id="consent" /><span>I agree to event terms and consent to registration data processing.</span></label><Button size="lg" onClick={() => document.getElementById('consent').checked ? register.mutate() : toast.error('Consent is required')} loading={register.isPending}>Confirm registration</Button></section></div>
}

export function FloorPlanPage({ mode }) { return <LiveFloorPlan mode={mode} /> }

export function SchedulePage({ admin = false }) { return <SessionEditor admin={admin} /> }

export function SessionDetailPage() {
  const { sessionId } = useParams()
  const query = useQuery({ queryKey: ['session', sessionId], queryFn: () => apiClient.get(`/sessions/${sessionId}`) })
  const session = unwrap(query)
  const register = useMutation({ mutationFn: () => registrationService.registerSession(sessionId), onSuccess: () => toast.success('Session registration confirmed'), onError: (error) => toast.error(error.message) })
  const bookmark = useMutation({ mutationFn: () => registrationService.toggleBookmark(sessionId), onSuccess: (response) => toast.success(response.message), onError: (error) => toast.error(error.message) })
  if (!session) return <div className="route-loader"><span /><p>Loading session…</p></div>
  return <div className="dashboard-page"><div className="session-detail"><main><StatusBadge status={session.status}>{session.sessionType}</StatusBadge><h1>{session.title}</h1><p>{session.description}</p><div className="session-detail__facts"><span><Clock3 /> {timeValue(session.startTime)}–{timeValue(session.endTime)}</span><span><MapPin /> {session.location}</span><span><Users /> {session.registrationCount}/{session.capacity}</span></div></main><aside><h3>Build your agenda</h3><Button onClick={() => register.mutate()}>Register for session</Button><Button variant="secondary" onClick={() => bookmark.mutate()}><Bookmark size={17} /> Toggle bookmark</Button></aside></div></div>
}

export function BookmarksPage() {
  const query = useQuery({ queryKey: ['bookmarks'], queryFn: () => apiClient.get('/bookmarks', { params: { limit: 100 } }) })
  const bookmarks = query.data?.data || []
  return <div className="dashboard-page"><PageHeader eyebrow="Saved agenda" title="Bookmarked sessions" description="Your saved session records from the live API." /><div className="bookmark-grid">{bookmarks.map((item) => <article key={item.id}><Bookmark /><h2>Saved session</h2><p className="mono">{item.sessionId}</p><Link className="button button--primary button--sm" to={`/attendee/sessions/${item.sessionId}`}>View session</Link></article>)}</div>{!query.isLoading && !bookmarks.length && <EmptyState title="No bookmarks" description="Bookmark a session to see it here." />}</div>
}
