import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, ContactRound, Image, ShieldCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState, PageHeader } from '../../components/ui'
import { env } from '../../config/env'

export function CompanyProfileSettings() {
  const client = useQueryClient()
  const [error, setError] = useState('')
  const logoInput = useRef(null)
  const descriptionInput = useRef(null)
  const query = useQuery({
    queryKey: ['company-profile'],
    queryFn: () => apiClient.get('/profile/me'),
  })
  const profile = query.data?.data
  const applications = useQuery({
    queryKey: ['company-profile-applications', profile?.id],
    queryFn: () => apiClient.get('/applications', { params: { limit: 100 } }),
    enabled: Boolean(profile?.id),
  })
  const savedDescriptions = (Array.isArray(applications.data?.data) ? applications.data.data : []).filter((item) => typeof item.productsDescription === 'string' && item.productsDescription.trim())
  const save = useMutation({
    mutationFn: async ({ values, file }) => {
      let companyLogoUrl = profile?.companyLogoUrl
      if (file?.size) {
        const upload = new FormData()
        upload.append('category', 'companyLogo')
        upload.append('file', file)
        const result = await apiClient.post('/uploads', upload)
        companyLogoUrl = result.data.url
      }
      return apiClient.put('/profile/me', { ...values, companyLogoUrl })
    },
    onSuccess: () => {
      setError('')
      if (logoInput.current) logoInput.current.value = ''
      client.invalidateQueries({ queryKey: ['company-profile'] })
      toast.success('Company profile saved')
    },
    onError: (err) =>
      setError(err.message || 'Unable to save the company profile. Please try again.'),
  })
  if (query.isLoading)
    return (
      <div className="route-loader">
        <span />
        <p>Loading company profile…</p>
      </div>
    )
  if (query.isError)
    return (
      <div className="dashboard-page">
        <EmptyState
          title="Unable to load company profile"
          description={query.error?.message || 'Please try again.'}
          action={<Button onClick={() => query.refetch()}>Try again</Button>}
        />
      </div>
    )
  const logo = profile?.companyLogoUrl?.startsWith('/api/')
    ? `${new URL(env.apiBaseUrl).origin}${profile.companyLogoUrl}`
    : profile?.companyLogoUrl
  const initials = (profile?.companyName || 'Company')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  const submit = (event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const companyName = String(data.get('companyName')).trim()
    const industry = String(data.get('industry')).trim()
    if (!companyName || !industry) {
      setError('Please enter your company name and industry.')
      return
    }
    setError('')
    save.mutate({
      file: data.get('logo'),
      values: {
        companyName,
        industry,
        description: String(data.get('description')).trim(),
        website: String(data.get('website')).trim(),
        contactEmail: String(data.get('contactEmail')).trim(), contactPhone: String(data.get('contactPhone')).trim(),
        publicContactEnabled: data.has('publicContactEnabled'),
      },
    })
  }
  return (
    <div className="dashboard-page account-settings company-settings">
      <PageHeader
        eyebrow="Exhibitor workspace"
        title="Company profile"
        description="Present your company and manage the information visitors can see."
      />
      <div className="account-settings__layout">
        <aside className="account-settings__identity company-settings__identity">
          <div className="account-settings__avatar company-settings__logo">
            {logo ? <img src={logo} alt={`${profile.companyName} logo`} /> : initials}
          </div>
          <h2>{profile?.companyName || 'Your company'}</h2>
          <p>{profile?.industry || 'Add your industry'}</p>
          <span className="account-settings__role">Exhibitor</span>
          <div className="account-settings__identity-note">
            <ShieldCheck size={17} />
            <span>Contact details are shown according to your sharing preference.</span>
          </div>
          {profile?.id && (
            <Link className="company-settings__preview" to={`/exhibitors/${profile.id}`}>
              View public profile →
            </Link>
          )}
        </aside>
        <form className="account-settings__form" key={profile?.id || 'new'} onSubmit={submit}>
          <section className="account-settings__card">
            <div className="account-settings__section-heading">
              <span className="account-settings__icon">
                <Building2 size={19} />
              </span>
              <div>
                <h2>Company information</h2>
                <p>Introduce your organization to attendees and organizers.</p>
              </div>
            </div>
            <div className="account-settings__fields">
              <label>
                <span>Company name</span>
                <input
                  name="companyName"
                  required
                  maxLength="180"
                  placeholder="Your company name"
                  defaultValue={profile?.companyName || ''}
                />
              </label>
              <label>
                <span>Industry</span>
                <input
                  name="industry"
                  required
                  maxLength="120"
                  placeholder="e.g. Technology"
                  defaultValue={profile?.industry || ''}
                />
              </label>
              <label className="account-settings__wide">
                <span>
                  Company description <small>Optional</small>
                </span>
                <textarea
                  ref={descriptionInput}
                  name="description"
                  rows="5"
                  maxLength="3000"
                  placeholder="Tell visitors about your company and what you offer."
                  defaultValue={profile?.description || ''}
                />
                <small>This description appears on your public company profile.</small>
              </label>
              {applications.isError && <p className="account-settings__wide" role="status">Saved application descriptions could not be loaded. You can still write your company description above.</p>}
              {savedDescriptions.length > 0 && (
                <label className="account-settings__wide">
                  <span>Use text from an expo application <small>Optional</small></span>
                  <select defaultValue="" onChange={(event) => {
                    const selected = savedDescriptions.find((item) => item.id === event.target.value)
                    if (selected && descriptionInput.current) descriptionInput.current.value = selected.productsDescription.slice(0, 3000)
                  }}>
                    <option value="">Choose an application</option>
                    {savedDescriptions.map((item) => (
                      <option key={item.id} value={item.id}>{`${item.companyDetails?.companyName || 'Application'} · ${item.createdAt ? new Date(item.createdAt).toLocaleDateString() : item.id.slice(-6)} · ${item.productsDescription.slice(0, 60)}`}</option>
                    ))}
                  </select>
                  <small>Review the copied text and save your profile to make it public. Up to 3,000 characters are copied; contact details and documents are not copied.</small>
                </label>
              )}
            </div>
          </section>
          <section className="account-settings__card">
            <div className="account-settings__section-heading">
              <span className="account-settings__icon">
                <Image size={19} />
              </span>
              <div>
                <h2>Company logo</h2>
                <p>Add a recognizable image to your exhibitor profile.</p>
              </div>
            </div>
            <div className="account-settings__fields">
              <label className="account-settings__wide">
                <span>
                  Choose an image <small>Optional</small>
                </span>
                <input
                  ref={logoInput}
                  name="logo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                />
                <small>JPEG, PNG or WebP. Leave empty to keep your current logo.</small>
              </label>
            </div>
          </section>
          <section className="account-settings__card">
            <div className="account-settings__section-heading">
              <span className="account-settings__icon">
                <ContactRound size={19} />
              </span>
              <div>
                <h2>Public contact</h2>
                <p>Help visitors connect with your company.</p>
              </div>
            </div>
            <div className="account-settings__fields">
              <label>
                <span>
                  Website <small>Optional</small>
                </span>
                <input
                  name="website"
                  type="url"
                  placeholder="https://example.com"
                  defaultValue={profile?.website || ''}
                />
              </label>
              <label>
                <span>
                  Contact email <small>Optional</small>
                </span>
                <input
                  name="contactEmail"
                  type="email"
                  placeholder="hello@example.com"
                  defaultValue={profile?.contactEmail || ''}
                />
              </label>
              <label><span>Contact phone <small>Private · optional</small></span><input name="contactPhone" type="tel" maxLength="40" placeholder="Company phone number" defaultValue={profile?.contactPhone || ''} /></label>
              <div className="account-settings__wide account-settings__options">
                <label className="account-settings__option">
                  <span>
                    <strong>Allow public contact</strong>
                    <small>
                      Show contact information and allow eligible attendees to send inquiries.
                    </small>
                  </span>
                  <input
                    name="publicContactEnabled"
                    type="checkbox"
                    defaultChecked={profile?.publicContactEnabled ?? false}
                  />
                </label>
              </div>
            </div>
          </section>
          <div className="account-settings__actions">
            {error && (
              <p className="account-settings__error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" loading={save.isPending}>
              Save company profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
