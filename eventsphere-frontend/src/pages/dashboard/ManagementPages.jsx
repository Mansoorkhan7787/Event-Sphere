import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowLeft,
  Bookmark,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Edit3,
  FileCheck2,
  FileText,
  MapPin,
  UploadCloud,
  Users,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button, DemoDataNote, PageHeader, StatusBadge } from '../../components/ui'
import { events, resourceRows, sessions } from '../../data/mockData'
import { FloorPlan } from '../../features/floorplan/FloorPlan'
import { useAppStore } from '../../stores/useAppStore'

const expoSchema = z
  .object({
    title: z.string().min(4, 'Enter a descriptive event title.'),
    description: z.string().min(20, 'Add at least 20 characters.'),
    category: z.string().min(1, 'Choose a category.'),
    startDate: z.string().min(1, 'Choose a start date.'),
    endDate: z.string().min(1, 'Choose an end date.'),
    venue: z.string().min(3, 'Enter a venue.'),
    city: z.string().min(2, 'Enter a city.'),
    capacity: z.coerce.number().positive('Capacity must be positive.'),
    status: z.string(),
  })
  .refine(
    (data) =>
      !data.startDate || !data.endDate || new Date(data.endDate) >= new Date(data.startDate),
    { path: ['endDate'], message: 'End date must be on or after the start date.' },
  )

export function ExpoFormPage({ edit = false }) {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const source = events.find((item) => item.id === eventId)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(expoSchema),
    defaultValues:
      edit && source
        ? {
            title: source.title,
            description: source.description,
            category: source.category,
            startDate: source.isoDate,
            endDate: source.isoDate,
            venue: source.venue,
            city: source.city,
            capacity: source.attendees || 3000,
            status: source.status,
          }
        : { status: 'draft' },
  })
  const submit = async () => {
    await new Promise((resolve) => setTimeout(resolve, 450))
    toast.success(edit ? 'Expo changes saved in mock mode' : 'Expo draft created in mock mode')
    navigate('/admin/events')
  }
  const fieldError = (name) =>
    errors[name] && <small className="field-error">{errors[name].message}</small>
  return (
    <div className="dashboard-page">
      <Link className="back-link" to="/admin/events">
        <ArrowLeft size={16} /> Back to expos
      </Link>
      <PageHeader
        eyebrow={edit ? 'Edit expo' : 'New expo'}
        title={edit ? `Update ${source?.title || 'expo'}` : 'Create a complete expo draft'}
        description="Dates, capacity, publishing state, and media remain provisional until accepted by the backend."
      />
      <DemoDataNote />
      <form className="management-form" onSubmit={handleSubmit(submit)}>
        <section className="form-section">
          <div>
            <span>01</span>
            <h2>Core information</h2>
            <p>Give the public programme a clear identity.</p>
          </div>
          <div>
            <label className="field--wide">
              <span>Expo title</span>
              <input {...register('title')} placeholder="e.g. Global Tech Nexus 2027" />
              {fieldError('title')}
            </label>
            <label className="field--wide">
              <span>Description</span>
              <textarea
                rows="5"
                {...register('description')}
                placeholder="What will participants discover?"
              />
              {fieldError('description')}
            </label>
            <div className="field-row">
              <label>
                <span>Category</span>
                <select {...register('category')}>
                  <option value="">Select category</option>
                  <option>Technology</option>
                  <option>Architecture</option>
                  <option>Healthcare</option>
                  <option>Mobility</option>
                  <option>Hospitality</option>
                </select>
                {fieldError('category')}
              </label>
              <label>
                <span>Theme</span>
                <input placeholder="Optional programme theme" />
              </label>
            </div>
          </div>
        </section>
        <section className="form-section">
          <div>
            <span>02</span>
            <h2>Dates and location</h2>
            <p>Set the operating window and primary venue.</p>
          </div>
          <div>
            <div className="field-row">
              <label>
                <span>Start date</span>
                <input type="date" {...register('startDate')} />
                {fieldError('startDate')}
              </label>
              <label>
                <span>End date</span>
                <input type="date" {...register('endDate')} />
                {fieldError('endDate')}
              </label>
            </div>
            <div className="field-row">
              <label>
                <span>Opening time</span>
                <input type="time" defaultValue="09:00" />
              </label>
              <label>
                <span>Closing time</span>
                <input type="time" defaultValue="18:00" />
              </label>
            </div>
            <div className="field-row">
              <label>
                <span>Venue</span>
                <input {...register('venue')} placeholder="Convention venue" />
                {fieldError('venue')}
              </label>
              <label>
                <span>City</span>
                <input {...register('city')} placeholder="City" />
                {fieldError('city')}
              </label>
            </div>
          </div>
        </section>
        <section className="form-section">
          <div>
            <span>03</span>
            <h2>Capacity and status</h2>
            <p>Control readiness without overstating availability.</p>
          </div>
          <div>
            <div className="field-row">
              <label>
                <span>Maximum attendees</span>
                <input type="number" {...register('capacity')} />
                {fieldError('capacity')}
              </label>
              <label>
                <span>Status</span>
                <select {...register('status')}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>
            </div>
            <label className="upload-field">
              <UploadCloud />
              <span>
                <strong>Cover image</strong>
                <small>PNG, JPG, or WEBP · up to 8 MB</small>
              </span>
              <input type="file" accept="image/png,image/jpeg,image/webp" />
            </label>
          </div>
        </section>
        <footer className="form-actions">
          <Button type="button" variant="ghost" onClick={() => navigate('/admin/events')}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="secondary"
            onClick={() => toast.info('Draft values remain local until save completes')}
          >
            Save draft
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {edit ? 'Save changes' : 'Create expo'}
          </Button>
        </footer>
      </form>
    </div>
  )
}

export function ExpoManagementDetailPage() {
  const { eventId } = useParams()
  const event = events.find((item) => item.id === eventId) || events[0]
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Expo overview"
        title={event.title}
        description={`${event.date} · ${event.venue}, ${event.city}`}
        actions={
          <>
            <Link className="button button--secondary" to={`/admin/events/${event.id}/edit`}>
              <Edit3 size={16} /> Edit expo
            </Link>
            <Button onClick={() => toast.success('Expo published in demo mode')}>
              Publish expo
            </Button>
          </>
        }
      />
      <DemoDataNote />
      <div className="management-overview">
        <section className="management-overview__hero">
          <img src={event.image} alt="Exhibition overview" />
          <div>
            <StatusBadge status={event.status} />
            <h2>{event.description}</h2>
            <p>All operational values on this page are fictional development records.</p>
          </div>
        </section>
        <section className="metrics-grid">
          <article>
            <CalendarDays />
            <span>Date</span>
            <strong>{event.date}</strong>
          </article>
          <article>
            <Users />
            <span>Expected attendees</span>
            <strong>{event.attendees.toLocaleString()}</strong>
          </article>
          <article>
            <Building2 />
            <span>Exhibitors</span>
            <strong>{event.exhibitors}</strong>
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
              <small>Create, assign, and release booths</small>
            </span>
          </Link>
          <Link to={`/admin/events/${event.id}/floor-plan`}>
            <FileText />
            <span>
              <strong>Floor plan</strong>
              <small>Position and publish the hall layout</small>
            </span>
          </Link>
          <Link to={`/admin/events/${event.id}/schedule`}>
            <Clock3 />
            <span>
              <strong>Schedule</strong>
              <small>Build sessions and resolve conflicts</small>
            </span>
          </Link>
          <Link to="/admin/applications">
            <FileCheck2 />
            <span>
              <strong>Applications</strong>
              <small>Review exhibitor participation</small>
            </span>
          </Link>
        </section>
      </div>
    </div>
  )
}

export function ApplicationDetailPage({ exhibitorView = false }) {
  const { applicationId } = useParams()
  const application =
    resourceRows.applications.find((item) => item.id === applicationId) ||
    resourceRows.applications[0]
  const [status, setStatus] = useState(application.status)
  const decide = (next) => {
    setStatus(next)
    toast.success(`Application ${next} in demo mode`)
  }
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Application detail"
        title={application.primary}
        description={`${application.secondary} · ${application.id}`}
        actions={
          !exhibitorView && (
            <>
              <Button variant="secondary" onClick={() => decide('rejected')}>
                <XCircle size={16} /> Reject
              </Button>
              <Button onClick={() => decide('approved')}>
                <Check size={16} /> Approve
              </Button>
            </>
          )
        }
      />
      <DemoDataNote />
      <div className="detail-layout">
        <main className="panel detail-sections">
          <section>
            <div className="detail-section__heading">
              <h2>Company information</h2>
              <StatusBadge status={status} />
            </div>
            <dl className="detail-list">
              <div>
                <dt>Company name</dt>
                <dd>{application.primary}</dd>
              </div>
              <div>
                <dt>Industry</dt>
                <dd>Enterprise Technology</dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>https://example.test</dd>
              </div>
              <div>
                <dt>Contact person</dt>
                <dd>Hassan Malik</dd>
              </div>
              <div>
                <dt>Contact email</dt>
                <dd>hassan@example.test</dd>
              </div>
            </dl>
          </section>
          <section>
            <h2>Products and participation</h2>
            <p>
              The company plans to demonstrate operational intelligence software and host two small
              product clinics during the expo.
            </p>
            <div className="tag-row">
              <span>Enterprise software</span>
              <span>Applied AI</span>
              <span>Operations</span>
            </div>
          </section>
          <section>
            <h2>Supporting documents</h2>
            <button className="document-row" onClick={() => toast.info('Document preview opened')}>
              <FileText />
              <span>
                <strong>company-profile.pdf</strong>
                <small>PDF · 1.8 MB</small>
              </span>
              <span>Review</span>
            </button>
          </section>
          <section>
            <h2>Status history</h2>
            <div className="history-list">
              <article>
                <i />
                <div>
                  <strong>Application submitted</strong>
                  <span>02 Dec 2026 · 14:32</span>
                </div>
              </article>
              <article>
                <i />
                <div>
                  <strong>Document review started</strong>
                  <span>03 Dec 2026 · 09:18</span>
                </div>
              </article>
              {status !== 'pending' && (
                <article>
                  <i />
                  <div>
                    <strong>Application {status}</strong>
                    <span>Just now · Demo action</span>
                  </div>
                </article>
              )}
            </div>
          </section>
        </main>
        <aside className="panel detail-sidebar">
          <span className="eyebrow">Application summary</span>
          <dl>
            <div>
              <dt>Reference</dt>
              <dd className="mono">{application.id}</dd>
            </div>
            <div>
              <dt>Expo</dt>
              <dd>{application.secondary}</dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>02 Dec 2026</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={status} />
              </dd>
            </div>
          </dl>
          {exhibitorView && status === 'approved' && (
            <Link className="button button--primary" to="/exhibitor/events/global-tech-2027/booths">
              Select a booth
            </Link>
          )}
        </aside>
      </div>
    </div>
  )
}

const applicationSchema = z.object({
  company: z.string().min(2),
  industry: z.string().min(2),
  description: z.string().min(30, 'Describe the company in at least 30 characters.'),
  contact: z.string().min(2),
  email: z.string().email(),
  website: z.string().url('Enter a complete URL including https://'),
})

export function ExhibitorApplicationForm() {
  const { eventId } = useParams()
  const event = events.find((item) => item.id === eventId) || events[0]
  const [step, setStep] = useState(1)
  const [submitted, setSubmitted] = useState(false)
  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
    getValues,
  } = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      company: 'Nexora Systems',
      industry: 'Enterprise Technology',
      contact: 'Hassan Malik',
      email: 'hassan@example.test',
      website: 'https://example.test',
      description:
        'Nexora Systems builds secure operational intelligence for complex, fast-moving organizations.',
    },
  })
  const next = async () => {
    if (await trigger()) setStep(2)
  }
  if (submitted)
    return (
      <div className="dashboard-page">
        <section className="workflow-success">
          <CheckCircle2 />
          <span className="eyebrow">Application submitted</span>
          <h1>Your participation request is in review.</h1>
          <p>
            Reference <span className="mono">APP-DEMO-2048</span> was created locally. The
            production UI will wait for backend confirmation.
          </p>
          <Link className="button button--primary" to="/exhibitor/applications">
            View my applications
          </Link>
        </section>
      </div>
    )
  const values = getValues()
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Exhibitor application"
        title={`Apply for ${event.title}`}
        description="Review the company information and supporting documents before submitting."
      />
      <DemoDataNote />
      <div className="stepper">
        <span className={step >= 1 ? 'is-active' : ''}>
          <i>1</i> Company details
        </span>
        <b />
        <span className={step >= 2 ? 'is-active' : ''}>
          <i>2</i> Review and submit
        </span>
      </div>
      {step === 1 ? (
        <form
          className="management-form management-form--single"
          onSubmit={(e) => e.preventDefault()}
        >
          <section className="form-section">
            <div>
              <span>01</span>
              <h2>Company profile</h2>
              <p>Known information is prefilled from your exhibitor profile.</p>
            </div>
            <div>
              <div className="field-row">
                <label>
                  <span>Company name</span>
                  <input {...register('company')} />
                  {errors.company && <small className="field-error">Required</small>}
                </label>
                <label>
                  <span>Industry</span>
                  <input {...register('industry')} />
                  {errors.industry && <small className="field-error">Required</small>}
                </label>
              </div>
              <label>
                <span>Company description</span>
                <textarea rows="5" {...register('description')} />
                {errors.description && (
                  <small className="field-error">{errors.description.message}</small>
                )}
              </label>
              <div className="field-row">
                <label>
                  <span>Contact person</span>
                  <input {...register('contact')} />
                </label>
                <label>
                  <span>Contact email</span>
                  <input type="email" {...register('email')} />
                  {errors.email && <small className="field-error">Enter a valid email</small>}
                </label>
              </div>
              <label>
                <span>Company website</span>
                <input {...register('website')} />
                {errors.website && <small className="field-error">{errors.website.message}</small>}
              </label>
              <label className="upload-field">
                <UploadCloud />
                <span>
                  <strong>Supporting documents</strong>
                  <small>PDF, DOCX · up to 10 MB each</small>
                </span>
                <input type="file" multiple />
              </label>
            </div>
          </section>
          <footer className="form-actions">
            <Link className="button button--ghost" to="/exhibitor/events">
              Cancel
            </Link>
            <Button type="button" onClick={next}>
              Review application
            </Button>
          </footer>
        </form>
      ) : (
        <section className="review-card">
          <span className="eyebrow">Final review</span>
          <h2>Confirm what the organizer will receive.</h2>
          <dl>
            <div>
              <dt>Expo</dt>
              <dd>{event.title}</dd>
            </div>
            <div>
              <dt>Company</dt>
              <dd>{values.company}</dd>
            </div>
            <div>
              <dt>Industry</dt>
              <dd>{values.industry}</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>
                {values.contact} · {values.email}
              </dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd>{values.description}</dd>
            </div>
          </dl>
          <label className="checkbox-label">
            <input type="checkbox" required />{' '}
            <span>
              I confirm this information is accurate and may be reviewed by the organizer.
            </span>
          </label>
          <footer>
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back to edit
            </Button>
            <Button onClick={handleSubmit(() => setSubmitted(true))}>Submit application</Button>
          </footer>
        </section>
      )}
    </div>
  )
}

export function EventRegistrationPage() {
  const { eventId } = useParams()
  const event = events.find((item) => item.id === eventId) || events[0]
  const [complete, setComplete] = useState(false)
  const registerEvent = useAppStore((state) => state.registerEvent)
  if (complete)
    return (
      <div className="dashboard-page">
        <section className="workflow-success">
          <CheckCircle2 />
          <span className="eyebrow">Registration confirmed</span>
          <h1>You’re registered for {event.title}.</h1>
          <p>
            Your development reference is <span className="mono">ES-27-00882</span>. Production
            confirmation will come from the backend.
          </p>
          <div>
            <Link className="button button--primary" to="/attendee/registrations">
              View my registrations
            </Link>
            <Link className="button button--secondary" to={`/attendee/events/${event.id}/schedule`}>
              Build my agenda
            </Link>
          </div>
        </section>
      </div>
    )
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Event registration"
        title={`Register for ${event.title}`}
        description={`${event.date} · ${event.venue}, ${event.city}`}
      />
      <DemoDataNote />
      <form
        className="registration-card"
        onSubmit={(e) => {
          e.preventDefault()
          registerEvent(event.id)
          setComplete(true)
        }}
      >
        <section>
          <span className="eyebrow">Attendee details</span>
          <h2>Confirm how the organizer can identify you.</h2>
          <div className="field-row">
            <label>
              <span>Full name</span>
              <input required defaultValue="Sara Khan" />
            </label>
            <label>
              <span>Email</span>
              <input type="email" required defaultValue="attendee@demo.eventsphere.test" />
            </label>
          </div>
          <div className="field-row">
            <label>
              <span>Phone</span>
              <input required defaultValue="+92 300 0000000" />
            </label>
            <label>
              <span>Organization</span>
              <input placeholder="Optional" />
            </label>
          </div>
          <label>
            <span>Attendance interest</span>
            <select>
              <option>Technology and applied AI</option>
              <option>Industry partnerships</option>
              <option>Workshops and learning</option>
            </select>
          </label>
        </section>
        <aside>
          <h3>Registration summary</h3>
          <dl>
            <div>
              <dt>Expo</dt>
              <dd>{event.title}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{event.date}</dd>
            </div>
            <div>
              <dt>Venue</dt>
              <dd>{event.venue}</dd>
            </div>
            <div>
              <dt>Fee</dt>
              <dd>Not configured</dd>
            </div>
          </dl>
          <label className="checkbox-label">
            <input type="checkbox" required />
            <span>I agree to the event terms and consent to registration data processing.</span>
          </label>
          <Button type="submit" size="lg">
            Confirm registration
          </Button>
        </aside>
      </form>
    </div>
  )
}

export function FloorPlanPage({ mode }) {
  const title =
    mode === 'admin'
      ? 'Edit the published hall layout'
      : mode === 'exhibitor'
        ? 'Choose an eligible booth'
        : 'Find booths and exhibitors'
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={`${mode} floor plan`}
        title={title}
        description={
          mode === 'admin'
            ? 'Drag booths, review boundaries, and save layout changes through the adapter layer.'
            : 'Use search, zoom, filters, and the accessible list alternative.'
        }
        actions={
          mode === 'admin' && (
            <Button onClick={() => toast.success('Floor plan published in demo mode')}>
              Publish floor plan
            </Button>
          )
        }
      />
      <DemoDataNote />
      <FloorPlan mode={mode} />
    </div>
  )
}

export function SchedulePage({ admin = false }) {
  const bookmarks = useAppStore((state) => state.bookmarks)
  const toggleBookmark = useAppStore((state) => state.toggleBookmark)
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={admin ? 'Schedule management' : 'Event agenda'}
        title={
          admin ? 'Build a programme without time conflicts.' : 'Plan the sessions worth your time.'
        }
        description="Thursday, 18 March · Global Tech Nexus 2027"
        actions={
          admin && (
            <Button onClick={() => toast.success('Session editor opened')}>Add session</Button>
          )
        }
      />
      <DemoDataNote />
      <div className="schedule-layout">
        <aside>
          <span className="eyebrow">Event days</span>
          <button className="is-active">
            <strong>18</strong>
            <span>Thu</span>
          </button>
          <button>
            <strong>19</strong>
            <span>Fri</span>
          </button>
          <button>
            <strong>20</strong>
            <span>Sat</span>
          </button>
        </aside>
        <main>
          <div className="schedule-filters">
            <button className="is-active">All sessions</button>
            <button>Keynotes</button>
            <button>Workshops</button>
            <button>Panels</button>
          </div>
          {sessions.map((session) => (
            <article className="schedule-session" key={session.id}>
              <time>
                <strong className="mono">{session.time}</strong>
                <span>{session.end}</span>
              </time>
              <div>
                <StatusBadge status={session.type === 'Workshop' ? 'reserved' : 'published'}>
                  {session.type}
                </StatusBadge>
                <h2>{session.title}</h2>
                <p>{session.speaker}</p>
                <div>
                  <span>
                    <MapPin />
                    {session.location}
                  </span>
                  <span>
                    <Users />
                    {session.registered}/{session.capacity}
                  </span>
                </div>
              </div>
              {admin ? (
                <Button variant="secondary" onClick={() => toast.info('Session editor opened')}>
                  Edit
                </Button>
              ) : (
                <button
                  type="button"
                  className={`bookmark-button ${bookmarks.includes(session.id) ? 'is-active' : ''}`}
                  onClick={() => {
                    toggleBookmark(session.id)
                    toast.success(
                      bookmarks.includes(session.id) ? 'Bookmark removed' : 'Session bookmarked',
                    )
                  }}
                >
                  <Bookmark
                    size={18}
                    fill={bookmarks.includes(session.id) ? 'currentColor' : 'none'}
                  />
                  {bookmarks.includes(session.id) ? 'Saved' : 'Save'}
                </button>
              )}
            </article>
          ))}
        </main>
      </div>
    </div>
  )
}

export function SessionDetailPage() {
  const { sessionId } = useParams()
  const session = sessions.find((item) => item.id === sessionId) || sessions[0]
  const bookmarks = useAppStore((state) => state.bookmarks)
  const toggleBookmark = useAppStore((state) => state.toggleBookmark)
  const saved = bookmarks.includes(session.id)
  return (
    <div className="dashboard-page">
      <Link className="back-link" to="/attendee/events/global-tech-2027/schedule">
        <ArrowLeft size={16} /> Back to schedule
      </Link>
      <div className="session-detail">
        <main>
          <StatusBadge status="published">{session.type}</StatusBadge>
          <h1>{session.title}</h1>
          <p>
            Explore the operating principles, design choices, and practical governance behind
            systems that people can trust in complex event environments.
          </p>
          <div className="session-detail__facts">
            <span>
              <CalendarDays /> 18 March 2027
            </span>
            <span>
              <Clock3 /> {session.time}–{session.end}
            </span>
            <span>
              <MapPin /> {session.location}
            </span>
            <span>
              <Users /> {session.registered} of {session.capacity} registered
            </span>
          </div>
          <section>
            <span className="eyebrow">About the session</span>
            <h2>What you will take away</h2>
            <ul>
              <li>
                <Check /> A practical framework for trustworthy deployment
              </li>
              <li>
                <Check /> Patterns for cross-functional operational ownership
              </li>
              <li>
                <Check /> Lessons from real implementation constraints
              </li>
            </ul>
          </section>
          <section>
            <span className="eyebrow">Speaker</span>
            <div className="speaker-card">
              <span>AQ</span>
              <div>
                <h3>{session.speaker}</h3>
                <p>Research lead and industry systems advisor</p>
              </div>
            </div>
          </section>
        </main>
        <aside>
          <h3>Build your agenda</h3>
          <p>Register for this session separately from the main event.</p>
          <Button
            size="lg"
            onClick={() => toast.success('Session registration confirmed in demo mode')}
          >
            Register for session
          </Button>
          <Button size="lg" variant="secondary" onClick={() => toggleBookmark(session.id)}>
            <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Remove bookmark' : 'Bookmark session'}
          </Button>
        </aside>
      </div>
    </div>
  )
}

export function BookmarksPage() {
  const bookmarks = useAppStore((state) => state.bookmarks)
  const toggleBookmark = useAppStore((state) => state.toggleBookmark)
  const saved = sessions.filter((item) => bookmarks.includes(item.id))
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Saved agenda"
        title="Bookmarked sessions"
        description="Keep the sessions you care about close, then register when you are ready."
      />
      <DemoDataNote />
      <div className="bookmark-grid">
        {saved.map((session) => (
          <article key={session.id}>
            <StatusBadge status={session.type === 'Workshop' ? 'reserved' : 'published'}>
              {session.type}
            </StatusBadge>
            <h2>{session.title}</h2>
            <p>{session.speaker}</p>
            <div>
              <span>
                <Clock3 />
                {session.time}–{session.end}
              </span>
              <span>
                <MapPin />
                {session.location}
              </span>
            </div>
            <footer>
              <Link
                className="button button--primary button--sm"
                to={`/attendee/sessions/${session.id}`}
              >
                View session
              </Link>
              <Button size="sm" variant="ghost" onClick={() => toggleBookmark(session.id)}>
                Remove
              </Button>
            </footer>
          </article>
        ))}
      </div>
    </div>
  )
}
