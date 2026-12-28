import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, EmptyState, PageHeader } from '../../components/ui'
import { eventService } from '../../services'
import { apiClient } from '../../api/axiosClient'
import { mediaUrl } from '../../utils/mediaUrl'

const dateValue = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '')
const todayInZone = (timeZone = 'Asia/Karachi') => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const part = (name) => parts.find((item) => item.type === name).value
  return `${part('year')}-${part('month')}-${part('day')}`
}
const pastDateMessage = 'You cannot select a date before the current date.'

export function ExpoFormPage({ edit = false }) {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const [formError, setFormError] = useState('')
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState('')
  useEffect(() => () => { if (coverPreview) URL.revokeObjectURL(coverPreview) }, [coverPreview])
  const query = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventService.getById(eventId),
    enabled: edit,
  })
  const event = query.data?.data
  const today = todayInZone(event?.timeZone || 'Asia/Karachi')
  const minDate = (value) => edit && dateValue(value) && dateValue(value) < today ? dateValue(value) : today
  const dateInputProps = (value) => ({
    min: minDate(value),
    onInvalid: (e) => { if (e.currentTarget.validity.rangeUnderflow) e.currentTarget.setCustomValidity(pastDateMessage) },
    onInput: (e) => e.currentTarget.setCustomValidity(''),
  })
  const save = useMutation({
    mutationFn: async (payload) => {
      if (coverFile) {
        const upload = new FormData()
        upload.append('category', 'expoCover')
        upload.append('file', coverFile)
        payload.coverImageUrl = (await apiClient.post('/uploads', upload)).data.url
      }
      return edit ? eventService.update(eventId, payload) : eventService.create(payload)
    },
    onSuccess: (response) => {
      client.invalidateQueries({ queryKey: ['resources', 'events'] })
      client.invalidateQueries({ queryKey: ['dashboard'] })
      client.invalidateQueries({ queryKey: ['event', eventId] })
      toast.success(edit ? 'Expo updated' : 'Expo created')
      navigate(`/admin/events/${response.data.id || eventId}`)
    },
    onError: (error) =>
      setFormError(error.message || 'Unable to save this expo. Please try again.'),
  })
  if (edit && query.isLoading)
    return (
      <div className="route-loader">
        <span />
        <p>Loading expo…</p>
      </div>
    )
  if (edit && (query.isError || !event?.id))
    return (
      <EmptyState
        title="Unable to load this expo"
        description={query.error?.message || 'The expo could not be found.'}
        action={
          <Link className="button button--secondary" to="/admin/events">
            Back to expos
          </Link>
        }
      />
    )

  const submit = (e) => {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    delete values.coverImage
    if (coverFile && (!['image/png', 'image/jpeg', 'image/webp'].includes(coverFile.type) || !/\.(png|jpe?g|webp)$/i.test(coverFile.name))) {
      setFormError('Expo image must be PNG, JPG, JPEG or WebP.')
      return
    }
    if (coverFile?.size > 5 * 1024 * 1024) {
      setFormError('Expo image must be 5 MB or smaller.')
      return
    }
    const slug = edit
      ? event.slug
      : values.title
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
    if (
      !slug ||
      !values.title.trim() ||
      !values.description.trim() ||
      !values.category.trim() ||
      !values.venue.trim() ||
      !values.city.trim()
    ) {
      setFormError(
        'Please complete all required fields. The title must include letters or numbers.',
      )
      return
    }
    if (['startDate', 'endDate', 'registrationDeadline', 'applicationDeadline'].some((field) =>
      values[field] && values[field] < today && (!edit || values[field] !== dateValue(event?.[field]))
    )) {
      setFormError(pastDateMessage)
      return
    }
    if (values.endDate < values.startDate) {
      setFormError('The end date must be on or after the start date.')
      return
    }
    if (
      [values.applicationDeadline, values.registrationDeadline].some(
        (date) => date && date > values.startDate,
      )
    ) {
      setFormError('Registration and application deadlines must be on or before the start date.')
      return
    }
    if (values.openingTime && values.closingTime && values.closingTime <= values.openingTime) {
      setFormError('Closing time must be later than opening time.')
      return
    }
    setFormError('')
    const payload = {
      ...values,
      title: values.title.trim(),
      slug,
      maxAttendees: Number(values.maxAttendees),
    }
    if (!edit || event?.status === 'draft') payload.status = 'published'
    // An empty HTML date field cannot be cast as a MongoDB date.
    payload.applicationDeadline = values.applicationDeadline || null
    payload.registrationDeadline = values.registrationDeadline || null
    save.mutate(payload)
  }
  return (
    <div className="dashboard-page expo-editor">
      <Link className="back-link" to="/admin/events">
        ← Back to expos
      </Link>
      <PageHeader
        eyebrow={edit ? 'Expo management / Edit' : 'Expo management / Create'}
        title={edit ? `Edit ${event.title}` : 'Create an expo'}
        description="Start with the essentials, then add your floor plan and sessions."
      />
      <div className="expo-editor__layout">
        <form className="management-form expo-editor__form" onSubmit={submit}>
          <section className="expo-editor__section">
            <div className="expo-editor__heading">
              <span>01</span>
              <div>
                <h2>Expo details</h2>
                <p>Introduce your event to attendees and exhibitors.</p>
              </div>
            </div>
            <div className="expo-editor__fields">
              <label>
                <span>Expo title *</span>
                <input
                  name="title"
                  required
                  maxLength="180"
                  placeholder="e.g. Karachi Technology Expo"
                  defaultValue={event?.title}
                />
              </label>
              <label>
                <span>Description *</span>
                <textarea
                  name="description"
                  required
                  rows="5"
                  placeholder="Tell visitors what to expect at your expo."
                  defaultValue={event?.description}
                />
              </label>
              <label className="expo-cover-upload">
                <span>Expo image <small>(optional)</small></span>
                <span className="expo-cover-upload__body">
                  {coverPreview || event?.coverImageUrl ? <img src={coverPreview || mediaUrl(event.coverImageUrl)} alt="Expo image preview" /> : <span className="expo-cover-upload__placeholder"><ImagePlus size={25} aria-hidden="true" /></span>}
                  <span><input name="coverImage" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={(e) => { const file = e.target.files?.[0] || null; setCoverFile(file); setCoverPreview(file ? URL.createObjectURL(file) : '') }} /><small>PNG, JPG, JPEG or WebP, up to 5 MB. A landscape image works best.</small></span>
                </span>
              </label>
              <div className="field-row">
                <label>
                  <span>Category *</span>
                  <input
                    name="category"
                    required
                    placeholder="e.g. Technology"
                    defaultValue={event?.category}
                  />
                </label>
                <label>
                  <span>Theme</span>
                  <input
                    name="theme"
                    placeholder="e.g. Building the future"
                    defaultValue={event?.theme}
                  />
                </label>
              </div>
            </div>
          </section>
          <section className="expo-editor__section">
            <div className="expo-editor__heading">
              <span>02</span>
              <div>
                <h2>Location and schedule</h2>
                <p>Choose when and where the expo will take place.</p>
              </div>
            </div>
            <div className="expo-editor__fields">
              <div className="field-row">
                <label>
                  <span>Venue *</span>
                  <input
                    name="venue"
                    required
                    placeholder="e.g. Expo Centre"
                    defaultValue={event?.venue}
                  />
                </label>
                <label>
                  <span>City *</span>
                  <input
                    name="city"
                    required
                    placeholder="e.g. Karachi"
                    defaultValue={event?.city}
                  />
                </label>
              </div>
              <div className="field-row">
                <label>
                  <span>Start date *</span>
                  <input
                    name="startDate"
                    type="date"
                    {...dateInputProps(event?.startDate)}
                    required
                    defaultValue={dateValue(event?.startDate)}
                  />
                </label>
                <label>
                  <span>End date *</span>
                  <input
                    name="endDate"
                    type="date"
                    {...dateInputProps(event?.endDate)}
                    required
                    defaultValue={dateValue(event?.endDate)}
                  />
                </label>
              </div>
              <div className="field-row">
                <label>
                  <span>Opening time</span>
                  <input
                    name="openingTime"
                    type="time"
                    defaultValue={event?.openingTime || '09:00'}
                  />
                </label>
                <label>
                  <span>Closing time</span>
                  <input
                    name="closingTime"
                    type="time"
                    defaultValue={event?.closingTime || '18:00'}
                  />
                </label>
              </div>
            </div>
          </section>
          <section className="expo-editor__section">
            <div className="expo-editor__heading">
              <span>03</span>
              <div>
                <h2>Participation</h2>
                <p>Set capacity, optional deadlines and public visibility.</p>
              </div>
            </div>
            <div className="expo-editor__fields">
              <div className="field-row">
                <label>
                  <span>Maximum attendees *</span>
                  <input
                    name="maxAttendees"
                    type="number"
                    min="1"
                    required
                    defaultValue={event?.maxAttendees || 1000}
                  />
                </label>
              </div>
              <p>Expo status updates automatically from its dates and times.</p>
              <div className="field-row">
                <label>
                  <span>Registration deadline</span>
                  <input
                    name="registrationDeadline"
                    type="date"
                    {...dateInputProps(event?.registrationDeadline)}
                    defaultValue={dateValue(event?.registrationDeadline)}
                  />
                </label>
                <label>
                  <span>Exhibitor application deadline</span>
                  <input
                    name="applicationDeadline"
                    type="date"
                    {...dateInputProps(event?.applicationDeadline)}
                    defaultValue={dateValue(event?.applicationDeadline)}
                  />
                </label>
              </div>
            </div>
          </section>
          {formError && (
            <p className="expo-editor__error" role="alert">
              {formError}
            </p>
          )}
          <footer className="form-actions">
            <Button type="button" variant="ghost" onClick={() => navigate('/admin/events')}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              {edit ? 'Save changes' : 'Create expo'}
            </Button>
          </footer>
        </form>
        <aside className="expo-editor__guide">
          <span className="eyebrow">Getting started</span>
          <h2>Your expo, step by step</h2>
          <ol>
            <li>
              <strong>Enter the details</strong>
              <p>Add a title, venue and dates to publish your expo.</p>
            </li>
            <li>
              <strong>Build your floor plan</strong>
              <p>Add booth spaces on the floor plan from the expo overview.</p>
            </li>
            <li>
              <strong>Add sessions</strong>
              <p>Create the schedule and assign speakers and locations.</p>
            </li>
            <li>
              <strong>Publish your expo</strong>
              <p>New expos are visible to visitors and their status updates automatically.</p>
            </li>
          </ol>
          <p className="expo-editor__note">Fields marked * are required.</p>
        </aside>
      </div>
    </div>
  )
}
