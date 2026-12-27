import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CircleHelp, LockKeyhole, Palette, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState, PageHeader, StatusBadge } from '../../components/ui'
import { useAppStore } from '../../stores/useAppStore'
import { mediaUrl } from '../../utils/mediaUrl'
import { CompanyProfileSettings } from './CompanyProfileSettings'

export function SupportPage({ admin = false }) {
  const client = useQueryClient()
  const [feedbackPage, setFeedbackPage] = useState(1)
  const [contactPage, setContactPage] = useState(1)
  const query = useQuery({
    queryKey: ['feedback', feedbackPage],
    queryFn: () => apiClient.get('/feedback', { params: { limit: 25, page: feedbackPage } }),
  })
  const inquiries = useQuery({
    queryKey: ['contact-inquiries', contactPage],
    queryFn: () => apiClient.get('/contact', { params: { limit: 25, page: contactPage } }),
    enabled: admin,
  })
  const records = [
    ...(query.data?.data || []).map((record) => ({ ...record, source: 'feedback' })),
    ...(inquiries.data?.data || []).map((record) => ({
      ...record,
      source: 'contact',
      category: 'Website inquiry',
    })),
  ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  const submit = useMutation({
    mutationFn: (form) => {
      const values = Object.fromEntries(new FormData(form))
      return apiClient.post('/feedback', {
        subject: values.subject,
        category: values.category,
        description: values.description,
        rating: values.rating ? Number(values.rating) : undefined,
      })
    },
    onSuccess: (_result, form) => {
      form.reset()
      client.invalidateQueries({ queryKey: ['feedback'] })
      toast.success('Support request submitted')
    },
    onError: (error) => toast.error(error.message),
  })
  const resolve = useMutation({
    mutationFn: (item) =>
      item.source === 'contact'
        ? apiClient.patch(`/contact/${item.id}/resolve`)
        : apiClient.patch(`/feedback/${item.id}`, { status: 'resolved' }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['feedback'] })
      client.invalidateQueries({ queryKey: ['contact-inquiries'] })
    },
    onError: (error) => toast.error(error.message),
  })
  if (admin)
    return (
      <div className="dashboard-page">
        <PageHeader
          eyebrow="Support operations"
          title="Feedback and support requests"
          description="Review suggestions and issues submitted by users."
        />
        <section className="resource-panel">
          {(query.isLoading || inquiries.isLoading) && <p>Loading support requests…</p>}
          {(query.isError || inquiries.isError) && (
            <div role="alert">
              <p>Could not load all support requests. Please try again.</p>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  query.refetch()
                  inquiries.refetch()
                }}
              >
                Retry
              </Button>
            </div>
          )}
          <div className="resource-list">
            {records.map((item) => (
              <article key={item.id}>
                <span className="avatar avatar--square">
                  <CircleHelp />
                </span>
                <div className="resource-list__primary">
                  <strong>{item.subject}</strong>
                  <small>{item.category}</small>
                  {item.source === 'contact' && (
                    <small>
                      {item.fullName} · {item.email}
                    </small>
                  )}
                </div>
                <span className="resource-list__context">{item.description}</span>
                <StatusBadge status={item.status} />
                <span className="mono resource-list__id">{item.id}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={item.status === 'resolved' || resolve.isPending}
                  onClick={() => resolve.mutate(item)}
                >
                  Resolve
                </Button>
              </article>
            ))}
          </div>
          {!query.isLoading &&
            !inquiries.isLoading &&
            !query.isError &&
            !inquiries.isError &&
            !records.length && (
              <EmptyState title="No support requests" description="The queue is currently clear." />
            )}
          {[
            ['Account feedback', feedbackPage, setFeedbackPage, query.data?.pagination?.pages],
            ['Website inquiries', contactPage, setContactPage, inquiries.data?.pagination?.pages],
          ].map(
            ([label, page, setPage, pages]) =>
              pages > 1 && (
                <div className="event-history__pagination" key={label}>
                  <span>
                    {label}: page {page} of {pages}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    aria-label={`Previous ${label} page`}
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    aria-label={`Next ${label} page`}
                    disabled={page >= pages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              ),
          )}
        </section>
      </div>
    )
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Help and feedback"
        title="Tell us what you need."
        description="Send a suggestion or report an issue to the support team."
      />
      <form
        className="support-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit.mutate(e.currentTarget)
        }}
      >
        <div className="field-row">
          <label>
            <span>Subject</span>
            <input name="subject" required maxLength={180} />
          </label>
          <label>
            <span>Category</span>
            <select name="category" required>
              <option value="technical">Technical issue</option>
              <option value="registration">Registration</option>
              <option value="floorPlan">Floor plan</option>
              <option value="suggestion">Suggestion</option>
            </select>
          </label>
        </div>
        <label>
          <span>Description</span>
          <textarea name="description" rows="7" required maxLength={5000} />
        </label>
        <label>
          <span>Optional rating</span>
          <select name="rating">
            <option value="">No rating</option>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        {submit.isError && (
          <p role="alert">
            {submit.error?.message || 'Could not submit your request. Please try again.'}
          </p>
        )}
        <Button type="submit" loading={submit.isPending} disabled={submit.isPending}>
          Submit request
        </Button>
      </form>
    </div>
  )
}

export function SettingsPage({ company = false }) {
  return company ? <CompanyProfileSettings /> : <AccountSettings />
}

function AccountSettings() {
  const currentUser = useAppStore((state) => state.currentUser)
  const restoreSession = useAppStore((state) => state.restoreSession)
  const setTheme = useAppStore((state) => state.setTheme)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview)
    },
    [photoPreview],
  )
  const preferences = currentUser?.preferences || {}
  const fullName = currentUser?.fullName || currentUser?.name || 'Your account'
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  const save = useMutation({
    mutationFn: async (values) => {
      let avatarUrl
      if (photo) {
        const form = new FormData()
        form.append('category', 'avatar')
        form.append('file', photo)
        const result = await apiClient.post('/uploads', form)
        avatarUrl = result.data.url
      }
      await apiClient.patch('/users/me', {
        fullName: values.fullName,
        phone: values.phone,
        ...(avatarUrl ? { avatarUrl } : {}),
      })
      await apiClient.patch('/users/me/preferences', {
        theme: values.theme,
        emailNotifications: values.emailNotifications,
        pushNotifications: values.pushNotifications,
      })
      setTheme(values.theme)
      await restoreSession()
    },
    onSuccess: () => {
      setPhoto(null)
      setPhotoPreview('')
      setSaveError('')
      toast.success('Settings saved')
    },
    onError: (error) => setSaveError(error.message || 'Unable to save settings. Please try again.'),
  })
  const password = useMutation({
    mutationFn: (values) => apiClient.patch('/users/me/password', values),
    onSuccess: () => {
      setPasswordOpen(false)
      setPasswordError('')
      toast.success('Password changed')
    },
    onError: (error) =>
      setPasswordError(error.message || 'Unable to change password. Please try again.'),
  })
  const submitSettings = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaveError('')
    save.mutate({
      fullName: String(form.get('fullName')).trim(),
      phone: String(form.get('phone')).trim(),
      theme: form.get('theme'),
      emailNotifications: form.has('emailNotifications'),
      pushNotifications: form.has('pushNotifications'),
    })
  }
  const selectPhoto = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const extensions = {
      'image/png': /\.png$/i,
      'image/jpeg': /\.jpe?g$/i,
      'image/webp': /\.webp$/i,
    }
    if (!extensions[file.type]?.test(file.name) || file.size > 5 * 1024 * 1024 || file.size === 0) {
      setPhoto(null)
      setPhotoPreview('')
      setPhotoError('Choose a PNG, JPG, JPEG or WebP image up to 5 MB.')
      event.target.value = ''
      return
    }
    setPhotoError('')
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
    event.target.value = ''
  }
  const submitPassword = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPasswordError('')
    password.mutate({
      currentPassword: form.get('currentPassword'),
      newPassword: form.get('newPassword'),
    })
  }
  return (
    <div className="dashboard-page account-settings">
      <PageHeader
        eyebrow="Your workspace"
        title="Settings"
        description="Manage your account details, preferences and security."
      />
      <div className="account-settings__layout">
        <aside className="account-settings__identity">
          <div className="account-settings__avatar" aria-hidden="true">
            {photoPreview || currentUser?.avatarUrl ? (
              <img src={photoPreview || mediaUrl(currentUser.avatarUrl)} alt="" />
            ) : (
              initials
            )}
          </div>
          <h2>{fullName}</h2>
          <p>{currentUser?.email}</p>
          <span className="account-settings__role">{currentUser?.role || 'Account'}</span>
          <div className="account-settings__identity-note">
            <ShieldCheck size={17} />
            <span>Your account settings are private to you.</span>
          </div>
        </aside>
        <div className="account-settings__content">
          <form
            className="account-settings__form"
            key={currentUser?.id || 'account'}
            onSubmit={submitSettings}
          >
            <section className="account-settings__card">
              <div className="account-settings__section-heading">
                <span className="account-settings__icon">
                  <UserRound size={19} />
                </span>
                <div>
                  <h2>Profile photo</h2>
                  <p>Add a photo to personalize your account.</p>
                </div>
              </div>
              <div className="account-settings__photo">
                <div className="account-settings__avatar" aria-hidden="true">
                  {photoPreview || currentUser?.avatarUrl ? (
                    <img src={photoPreview || mediaUrl(currentUser.avatarUrl)} alt="" />
                  ) : (
                    initials
                  )}
                </div>
                <div>
                  <label className="account-settings__upload">
                    Choose photo
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={selectPhoto}
                      aria-label="Choose profile photo"
                    />
                  </label>
                  <p>PNG, JPG, JPEG or WebP. Maximum 5 MB.</p>
                  {photo && <small>{photo.name} — save changes to upload.</small>}
                  {photoError && (
                    <p className="account-settings__error" role="alert">
                      {photoError}
                    </p>
                  )}
                </div>
              </div>
            </section>
            <section className="account-settings__card">
              <div className="account-settings__section-heading">
                <span className="account-settings__icon">
                  <UserRound size={19} />
                </span>
                <div>
                  <h2>Profile information</h2>
                  <p>Update the details associated with your account.</p>
                </div>
              </div>
              <div className="account-settings__fields">
                <label>
                  <span>Full name</span>
                  <input
                    name="fullName"
                    required
                    minLength="2"
                    maxLength="120"
                    autoComplete="name"
                    defaultValue={fullName === 'Your account' ? '' : fullName}
                  />
                </label>
                <label>
                  <span>
                    Phone number <small>Optional</small>
                  </span>
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Add a phone number"
                    defaultValue={currentUser?.phone || ''}
                  />
                </label>
                <label className="account-settings__wide">
                  <span>Email address</span>
                  <input type="email" value={currentUser?.email || ''} disabled />
                  <small>Your email address is used to sign in.</small>
                </label>
              </div>
            </section>
            <section className="account-settings__card">
              <div className="account-settings__section-heading">
                <span className="account-settings__icon">
                  <Palette size={19} />
                </span>
                <div>
                  <h2>Appearance</h2>
                  <p>Choose how EventSphere looks on this device.</p>
                </div>
              </div>
              <div className="account-settings__fields">
                <label>
                  <span>Theme</span>
                  <select name="theme" defaultValue={preferences.theme || 'system'}>
                    <option value="system">Use system setting</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
              </div>
            </section>
            <section className="account-settings__card">
              <div className="account-settings__section-heading">
                <span className="account-settings__icon">
                  <Bell size={19} />
                </span>
                <div>
                  <h2>Notifications</h2>
                  <p>Choose how you would like to receive updates.</p>
                </div>
              </div>
              <div className="account-settings__options">
                <label className="account-settings__option">
                  <span>
                    <strong>Email notifications</strong>
                    <small>Receive updates by email when available.</small>
                  </span>
                  <input
                    name="emailNotifications"
                    type="checkbox"
                    defaultChecked={preferences.emailNotifications ?? true}
                  />
                </label>
                <label className="account-settings__option">
                  <span>
                    <strong>In-app notifications</strong>
                    <small>Receive updates in your notification centre.</small>
                  </span>
                  <input
                    name="pushNotifications"
                    type="checkbox"
                    defaultChecked={preferences.pushNotifications ?? true}
                  />
                </label>
              </div>
            </section>
            <div className="account-settings__actions">
              {saveError && (
                <p className="account-settings__error" role="alert">
                  {saveError}
                </p>
              )}
              <Button type="submit" loading={save.isPending}>
                Save changes
              </Button>
            </div>
          </form>
          <section className="account-settings__card account-settings__security">
            <div className="account-settings__section-heading">
              <span className="account-settings__icon">
                <LockKeyhole size={19} />
              </span>
              <div>
                <h2>Password and security</h2>
                <p>Change your password to keep your account secure.</p>
              </div>
            </div>
            {!passwordOpen ? (
              <Button type="button" variant="secondary" onClick={() => setPasswordOpen(true)}>
                Change password
              </Button>
            ) : (
              <form className="account-settings__password" onSubmit={submitPassword}>
                <div className="account-settings__fields">
                  <label>
                    <span>Current password</span>
                    <input
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <label>
                    <span>New password</span>
                    <input
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength="10"
                      required
                    />
                    <small>Use at least 10 characters.</small>
                  </label>
                </div>
                {passwordError && (
                  <p className="account-settings__error" role="alert">
                    {passwordError}
                  </p>
                )}
                <div className="account-settings__password-actions">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setPasswordOpen(false)
                      setPasswordError('')
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" loading={password.isPending}>
                    Update password
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
