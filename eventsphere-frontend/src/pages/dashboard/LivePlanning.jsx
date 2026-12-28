import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, ClipboardCheck, LayoutGrid, MapPin, Mic2, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState, PageHeader, StatusBadge } from '../../components/ui'
import { boothService, eventService, sessionService } from '../../services'

const localDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function SessionEditor({ admin, exhibitor = false }) {
  const { eventId } = useParams()
  const client = useQueryClient()
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)
  const [sessionError, setSessionError] = useState('')
  const [openedAt, setOpenedAt] = useState(() => new Date())
  const expoQuery = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventService.getById(eventId),
    enabled: Boolean(eventId) && admin,
  })
  const expo = expoQuery.data?.data
  const completedExpo = expo?.status === 'completed'
  const expoStart = expo?.startDate?.slice(0, 10)
  const expoEnd = expo?.endDate?.slice(0, 10)
  const zone = expo?.timeZone || 'Asia/Karachi'
  const deviceMatchesExpo = Intl.DateTimeFormat().resolvedOptions().timeZone === zone
  const dateInZone = (value) => {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value)
    const get = (type) => parts.find((part) => part.type === type).value
    return `${get('year')}-${get('month')}-${get('day')}`
  }
  const today = dateInZone(openedAt)
  const query = useQuery({
    queryKey: ['sessions', eventId],
    queryFn: () => sessionService.getByEvent(eventId),
  })
  const save = useMutation({
    mutationFn: (form) => {
      const v = Object.fromEntries(new FormData(form))
      if (new Date(v.endTime) <= new Date(v.startTime))
        throw new Error('End time must be later than start time')
      if (!expoStart || !expoEnd) throw new Error('Expo dates could not be loaded. Please try again.')
      const startDate = dateInZone(new Date(v.startTime))
      const endDate = dateInZone(new Date(v.endTime))
      const unchangedStart = editing && new Date(v.startTime).getTime() === new Date(editing.startTime).getTime()
      if (!unchangedStart && startDate < dateInZone(new Date()))
        throw new Error('Session start date cannot be before the current date.')
      if (startDate < expoStart || endDate > expoEnd)
        throw new Error('Session start and end must be within the expo dates.')
      const payload = {
        expoId: eventId,
        title: v.title,
        description: v.description,
        topic: v.topic,
        sessionType: v.sessionType,
        startTime: new Date(v.startTime).toISOString(),
        endTime: new Date(v.endTime).toISOString(),
        location: v.location,
        capacity: Number(v.capacity),
        ...(v.cancelSession === 'on' ? { status: 'cancelled' } : {}),
        speakers: v.speaker.trim()
          ? v.speaker
              .split(',')
              .map((name) => {
                const fullName = name.trim()
                const existing = editing?.speakers?.find((speaker) => speaker.fullName === fullName)
                return { ...existing, fullName }
              })
              .filter((speaker) => speaker.fullName)
          : [],
      }
      return editing
        ? apiClient.patch(`/sessions/${editing.id}`, payload)
        : apiClient.post('/sessions', payload)
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['sessions', eventId] })
      setOpen(false)
      setEditing(null)
      toast.success('Session saved')
    },
    onError: (error) => setSessionError(error.message || 'Unable to save this session.'),
  })
  const remove = useMutation({
    mutationFn: (id) => apiClient.delete(`/sessions/${id}`),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['sessions', eventId] })
      toast.success('Session deleted')
    },
    onError: (error) => toast.error(error.message),
  })
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Event agenda"
        title={admin ? 'Manage sessions' : 'Event schedule'}
        actions={
          admin && (
            <Button
              disabled={!expo || expoQuery.isError || completedExpo}
              onClick={() => {
                setEditing(null)
                setSessionError('')
                setOpenedAt(new Date())
                setOpen(true)
              }}
            >
              Add session
            </Button>
          )
        }
      />
      {admin && completedExpo && <p className="expo-closed-notice" role="status">This expo is complete. New sessions cannot be added.</p>}
      {open && (editing || !completedExpo) && (
        <form
          key={editing?.id || 'new'}
          className="support-form"
          onSubmit={(e) => {
            e.preventDefault()
            setSessionError('')
            save.mutate(e.currentTarget)
          }}
        >
          <h2>{editing ? 'Edit session' : 'New session'}</h2>
          {expoQuery.isError && <p role="alert">Unable to load expo dates. Please reload and try again.</p>}
          {sessionError && <p className="expo-editor__error" role="alert">{sessionError}</p>}
          <label>
            <span>Title</span>
            <input name="title" required defaultValue={editing?.title} />
          </label>
          <label>
            <span>Description</span>
            <textarea name="description" required defaultValue={editing?.description} />
          </label>
          <div className="field-row">
            <label>
              <span>Topic</span>
              <input name="topic" defaultValue={editing?.topic} />
            </label>
            <label>
              <span>Type</span>
              <select name="sessionType" defaultValue={editing?.sessionType || 'seminar'}>
                <option value="seminar">Seminar</option>
                <option value="workshop">Workshop</option>
                <option value="keynote">Keynote</option>
                <option value="panelDiscussion">Panel discussion</option>
                <option value="networking">Networking</option>
              </select>
            </label>
          </div>
          <div className="field-row">
            <label>
              <span>Start</span>
              <input
                name="startTime"
                type="datetime-local"
                required
                min={!editing && deviceMatchesExpo && expoStart ? `${expoStart > today ? expoStart : today}T00:00` : undefined}
                max={!editing && deviceMatchesExpo && expoEnd ? `${expoEnd}T23:59` : undefined}
                onInvalid={(e) => { if (e.currentTarget.validity.rangeUnderflow || e.currentTarget.validity.rangeOverflow) { const message = 'Session date must be within the expo dates and not before today.'; e.currentTarget.setCustomValidity(message); setSessionError(message) } }}
                onInput={(e) => { e.currentTarget.setCustomValidity(''); setSessionError('') }}
                defaultValue={localDate(editing?.startTime)}
              />
            </label>
            <label>
              <span>End</span>
              <input
                name="endTime"
                type="datetime-local"
                required
                min={!editing && deviceMatchesExpo && expoStart ? `${expoStart > today ? expoStart : today}T00:00` : undefined}
                max={!editing && deviceMatchesExpo && expoEnd ? `${expoEnd}T23:59` : undefined}
                onInvalid={(e) => { if (e.currentTarget.validity.rangeUnderflow || e.currentTarget.validity.rangeOverflow) { const message = 'Session date must be within the expo dates and not before today.'; e.currentTarget.setCustomValidity(message); setSessionError(message) } }}
                onInput={(e) => { e.currentTarget.setCustomValidity(''); setSessionError('') }}
                defaultValue={localDate(editing?.endTime)}
              />
            </label>
          </div>
          <div className="field-row">
            <label>
              <span>Location</span>
              <input name="location" required defaultValue={editing?.location} />
            </label>
            <label>
              <span>Capacity</span>
              <input
                name="capacity"
                type="number"
                min={Math.max(1, editing?.registrationCount || 0)}
                required
                defaultValue={editing?.capacity || 100}
              />
            </label>
          </div>
          <label>
            <span>Speakers (comma separated)</span>
            <input
              name="speaker"
              defaultValue={editing?.speakers?.map((x) => x.fullName).join(', ')}
            />
          </label>
          <p>Session status updates automatically based on its start and end times.</p>
          {editing && editing.status !== 'cancelled' && (
            <label className="checkbox-label">
              <input type="checkbox" name="cancelSession" />
              <span>Cancel this session</span>
            </label>
          )}
          {editing?.status === 'cancelled' && <p>This session is cancelled.</p>}
          <div>
            <Button type="submit" loading={save.isPending} disabled={!expo || expoQuery.isError}>
              Save session
            </Button>{' '}
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      <div className="dashboard-session-list">
          {query.data?.data?.map((session) => (
            <article className="session-card" key={session.id}>
              <div className="session-card__date">
                <CalendarDays size={19} aria-hidden="true" />
                <span>Starts</span>
                <time dateTime={session.startTime}>{new Date(session.startTime).toLocaleDateString(undefined, { dateStyle: 'medium' })}<br />{new Date(session.startTime).toLocaleTimeString(undefined, { timeStyle: 'short' })}</time>
                <span>Ends</span>
                <time dateTime={session.endTime}>{new Date(session.endTime).toLocaleDateString(undefined, { dateStyle: 'medium' })}<br />{new Date(session.endTime).toLocaleTimeString(undefined, { timeStyle: 'short' })}</time>
              </div>
              <div className="session-card__content">
                <div className="session-card__badges"><StatusBadge status={session.status} /><span className="session-card__type">{session.sessionType?.replace(/([a-z])([A-Z])/g, '$1 $2')}</span></div>
                <h2>{session.title}</h2>
                {session.topic && <p className="session-card__topic">Topic: {session.topic}</p>}
                {session.description && <p className="session-card__description">{session.description}</p>}
                <div className="session-card__details">
                  <span><MapPin size={16} aria-hidden="true" />{session.location || 'Location to be announced'}</span>
                  {session.speakers?.length > 0 && <span><Mic2 size={16} aria-hidden="true" />{session.speakers.map((speaker) => speaker.fullName).filter(Boolean).join(', ')}</span>}
                  <span><Users size={16} aria-hidden="true" />{session.registrationCount || 0} / {session.capacity} registered</span>
                </div>
              </div>
              {admin ? (
                <div className="session-card__actions">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditing(session)
                      setSessionError('')
                      setOpenedAt(new Date())
                      setOpen(true)
                    }}
                  >
                    Edit
                  </Button>{' '}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (window.confirm('Delete this session?')) remove.mutate(session.id)
                    }}
                  >
                    Delete
                  </Button>
                </div>
              ) : !exhibitor ? (
                <a className="button button--secondary" href={`/attendee/sessions/${session.id}`}>
                  View
                </a>
              ) : null}
            </article>
          ))}
      </div>
      {query.isLoading && <p>Loading schedule...</p>}
      {query.isError && <p role="alert">Unable to load the schedule. Please try again.</p>}
      {!query.isLoading && !query.isError && !query.data?.data?.length && (
        <EmptyState title="No sessions yet" description="The schedule has not been published." />
      )}
    </div>
  )
}

export function LiveFloorPlan({ mode }) {
  const { eventId } = useParams()
  const client = useQueryClient()
  const [selected, setSelected] = useState(null)
  const boothFormRef = useRef(null)
  const boothNumberRef = useRef(null)
  const expoQuery = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventService.getById(eventId),
    enabled: mode === 'admin' && Boolean(eventId),
  })
  const expo = expoQuery.data?.data
  const completedExpo = expo?.status === 'completed'
  useEffect(() => {
    if (!selected || mode !== 'admin') return
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    boothFormRef.current?.scrollIntoView?.({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    boothNumberRef.current?.focus({ preventScroll: true })
  }, [selected, mode])
  const query = useQuery({
    queryKey: ['booths', eventId],
    queryFn: () => boothService.getByEvent(eventId),
  })
  const reservations = useQuery({
    queryKey: ['reservations', eventId],
    queryFn: () => boothService.getPendingReservations(eventId),
    enabled: mode === 'admin',
  })
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['booths', eventId] })
    client.invalidateQueries({ queryKey: ['reservations', eventId] })
    client.invalidateQueries({ queryKey: ['my-booths', eventId] })
  }
  const save = useMutation({
    mutationFn: (form) => {
      const v = Object.fromEntries(new FormData(form))
      const data = {
        expoId: eventId,
        hallId: selected?.hallId || eventId,
        boothNumber: v.boothNumber,
        category: v.category,
        positionX: Number(v.positionX),
        positionY: Number(v.positionY),
        width: Number(v.width),
        height: Number(v.height),
        description: v.description,
      }
      return selected?.id
        ? apiClient.patch(`/booths/${selected.id}`, data)
        : apiClient.post('/booths', data)
    },
    onSuccess: () => {
      refresh()
      setSelected(null)
      toast.success('Booth saved')
    },
    onError: (e) => toast.error(e.message),
  })
  const allocate = useMutation({
    mutationFn: (id) => apiClient.patch(`/booth-reservations/${id}/allocate`),
    onSuccess: () => {
      refresh()
      toast.success('Booth allocated')
    },
    onError: (e) => toast.error(e.message),
  })
  const booths = query.data?.data || []
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Floor plan"
        title="Booth layout"
        description="Select a booth to inspect its position and availability."
        actions={mode === 'admin' && <Button disabled={!expo || expoQuery.isError || completedExpo} onClick={() => setSelected({})}>Add booth</Button>}
      />
      {mode === 'admin' && completedExpo && <p className="expo-closed-notice" role="status">This expo is complete. New booths cannot be added.</p>}
      {mode === 'admin' && expoQuery.isError && <p role="alert">Unable to load expo details. Please reload and try again.</p>}
      {query.isLoading && <p role="status">Loading the floor plan…</p>}
      {query.isError && (
        <EmptyState
          title="Unable to load the floor plan"
          description={query.error?.message || 'Please try again.'}
          action={<Button onClick={() => query.refetch()}>Try again</Button>}
        />
      )}
      <div className="floorplan__viewport" style={{ overflow: 'auto' }}>
        <div
          className="floorplan__surface"
          style={{ position: 'relative', minWidth: 800, minHeight: 500 }}
        >
          {booths.map((booth) => (
            <button
              key={booth.id}
              type="button"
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
              onClick={() => setSelected(booth)}
              aria-label={`${booth.boothNumber}, ${booth.status}`}
            >
              <span>{booth.boothNumber}</span>
            </button>
          ))}
        </div>
      </div>
      <section className="floorplan-list" aria-labelledby="floorplan-booths-heading">
        <div className="floorplan-list__heading">
          <span className="floorplan-list__icon"><LayoutGrid size={20} /></span>
          <div><h2 id="floorplan-booths-heading">Booth directory</h2><p>Review booths and select one to see its details.</p></div>
          {!query.isLoading && !query.isError && <span className="floorplan-list__count">{booths.length} {booths.length === 1 ? 'booth' : 'booths'}</span>}
        </div>
        {!query.isLoading && !query.isError && booths.length > 0 ? <div className="table-wrap floorplan-list__table">
        <table>
          <thead>
            <tr>
              <th>Booth</th>
              <th>Category</th>
              <th>Status</th>
              <th>Position</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {booths.map((booth) => (
              <tr key={booth.id}>
                <td>{booth.boothNumber}</td>
                <td>{booth.category}</td>
                <td>
                  <StatusBadge status={booth.status} />
                </td>
                <td>
                  {booth.positionX}, {booth.positionY}
                </td>
                <td>
                  <button className="floorplan-list__select" type="button" onClick={() => setSelected(booth)}>
                    Select
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div> : !query.isLoading && !query.isError ? (
          <div className="floorplan-list__empty"><strong>No booths added yet</strong><p>{mode === 'admin' ? completedExpo ? 'No booths were added to this completed expo.' : 'Add a booth to start building your floor plan.' : 'Booths will appear here when the organizer adds them.'}</p></div>
        ) : null}
      </section>
      {selected && mode === 'admin' && (selected.id || !completedExpo) && (
        <form
          key={selected.id || 'new'}
          className="support-form floorplan-booth-form"
          ref={boothFormRef}
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate(e.currentTarget)
          }}
        >
          <h2>{selected.id ? 'Edit booth' : 'Add booth'}</h2>
          <div className="field-row">
            <label>
              <span>Booth number</span>
              <input ref={boothNumberRef} name="boothNumber" required defaultValue={selected.boothNumber} />
            </label>
            <label>
              <span>Category</span>
              <input name="category" required defaultValue={selected.category} />
            </label>
          </div>
          <div className="field-row">
            <label>
              <span>Horizontal position</span>
              <input
                name="positionX"
                type="number"
                min="0"
                required
                defaultValue={selected.positionX ?? 0}
              />
            </label>
            <label>
              <span>Vertical position</span>
              <input
                name="positionY"
                type="number"
                min="0"
                required
                defaultValue={selected.positionY ?? 0}
              />
            </label>
          </div>
          <div className="field-row">
            <label>
              <span>Width</span>
              <input
                name="width"
                type="number"
                min="1"
                required
                defaultValue={selected.width ?? 80}
              />
            </label>
            <label>
              <span>Height</span>
              <input
                name="height"
                type="number"
                min="1"
                required
                defaultValue={selected.height ?? 60}
              />
            </label>
          </div>
          <label>
            <span>Description</span>
            <textarea name="description" defaultValue={selected.description} />
          </label>
          <div>
            <Button type="submit" loading={save.isPending}>
              Save booth
            </Button>{' '}
            <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      {selected?.id && mode !== 'admin' && (
        <section className="panel">
          <h2>{selected.boothNumber}</h2>
          <p>
            {selected.description || selected.category} · {selected.status}
          </p>
          {mode === 'exhibitor' && <p>Booths are assigned by the organizer after your application is approved.</p>}
        </section>
      )}
      {mode === 'admin' && (
        <section className="floorplan-list" aria-labelledby="floorplan-reservations-heading">
          <div className="floorplan-list__heading">
            <span className="floorplan-list__icon"><ClipboardCheck size={20} /></span>
            <div><h2 id="floorplan-reservations-heading">Pending reservations</h2><p>Review booth requests awaiting allocation.</p></div>
            {!reservations.isLoading && !reservations.isError && <span className="floorplan-list__count">{reservations.data?.data?.length || 0} pending</span>}
          </div>
          {reservations.data?.data?.map((item) => (
            <div className="floorplan-reservation" key={item.id}>
              <div><strong>Booth {booths.find((booth) => booth.id === item.boothId)?.boothNumber || item.boothId}</strong>
              <p>Exhibitor: {item.exhibitorName || item.exhibitorId}</p></div>
              <Button
                size="sm"
                disabled={allocate.isPending}
                onClick={() => allocate.mutate(item.id)}
              >
                Allocate
              </Button>
            </div>
          ))}
          {reservations.isLoading && <div className="floorplan-list__empty" role="status">Loading reservations…</div>}
          {reservations.isError && (
            <div className="floorplan-list__empty" role="alert"><p>Unable to load reservations. Please try again.</p><Button size="sm" variant="secondary" onClick={() => reservations.refetch()}>Try again</Button></div>
          )}
          {!reservations.isLoading && !reservations.isError && !reservations.data?.data?.length && (
            <div className="floorplan-list__empty"><strong>No pending reservations</strong><p>New booth requests will appear here for review.</p></div>
          )}
        </section>
      )}
    </div>
  )
}
