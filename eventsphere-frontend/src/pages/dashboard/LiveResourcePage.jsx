import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  Download,
  FilePlus2,
  PackageOpen,
  Plus,
  SearchX,
  Store,
  Trash2,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import '../../styles/registration-list.css'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Button,
  EmptyState,
  Modal,
  PageHeader,
  SearchField,
  StatusBadge,
} from '../../components/ui'
import { apiClient } from '../../api/axiosClient'
import { resourceRow, resourceService } from '../../services/resourceService'
import { boothService, eventService } from '../../services'
const config = {
  events: ['Expo management', 'Expos', 'expo', CalendarDays, '/admin/events/create'],
  applications: ['Exhibitor pipeline', 'Applications', 'application', FilePlus2],
  exhibitors: ['Participation network', 'Exhibitors', 'exhibitor', Store],
  attendees: ['Registration operations', 'Attendees', 'attendee', Users],
  products: ['Company catalogue', 'Products and services', 'product or service', PackageOpen],
  staff: ['Booth operations', 'Booth staff', 'staff member', Users],
  registrations: ['Your participation', 'My registrations', 'registration', CalendarDays],
  applicationsMine: ['Participation pipeline', 'My applications', 'application', FilePlus2],
  booths: ['Spatial participation', 'Booths', 'booth', Store],
  myBooths: ['Your participation', 'My booths', 'booth', Store],
}
const statusOptions = {
  events: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
  applications: ['pending', 'approved', 'rejected', 'withdrawn'],
  applicationsMine: ['pending', 'approved', 'rejected', 'withdrawn'],
  exhibitors: ['active', 'inactive'],
  attendees: ['active', 'inactive'],
  products: ['published', 'draft'],
  staff: ['active', 'inactive'],
  registrations: ['confirmed', 'cancelled', 'attended'],
  booths: ['available', 'reserved', 'allocated', 'unavailable'],
  myBooths: ['pending', 'confirmed'],
}

export function ResourcePage(props) {
  const [searchParams] = useSearchParams()
  const selectedExpoId = props.type === 'applications' ? searchParams.get('expoId') : null
  const accountId = ['attendees', 'exhibitors'].includes(props.type) ? searchParams.get('accountId') : null
  return <ResourcePageContents key={`${props.type}:${selectedExpoId || ''}:${accountId || ''}`} {...props} selectedExpoId={selectedExpoId} accountId={accountId} />
}

function ResourcePageContents({ type, role = 'admin', selectedExpoId, accountId }) {
  const { eventId } = useParams()
  const client = useQueryClient()
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])
  const [status, setStatus] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [page, setPage] = useState(1)
  const [downloadingTicket, setDownloadingTicket] = useState(null)
  const [eyebrow, title, singular, , createPath] = config[type]
  const boothQuery = useQuery({
    queryKey: ['my-allocated-booths'],
    queryFn: () => boothService.getMyAllocated(),
    enabled: role === 'exhibitor' && ['products', 'staff'].includes(type),
  })
  const expoQuery = useQuery({
    queryKey: ['event', selectedExpoId],
    queryFn: () => eventService.getById(selectedExpoId),
    enabled: Boolean(selectedExpoId),
  })
  const resourceQuery = useQuery({
    queryKey: ['resources', type, page, eventId, selectedExpoId, accountId, search, status],
    queryFn: () =>
      resourceService.list(type, {
        limit: 100,
        page,
        search,
        status,
        ...(type === 'booths' && eventId ? { expoId: eventId } : {}),
        ...(selectedExpoId ? { expoId: selectedExpoId } : {}),
        ...(accountId ? { accountId } : {}),
      }),
  })
  const rows = (resourceQuery.data?.data || []).map((item) => resourceRow(type, item))
  const filtered = rows
  const create = useMutation({
    mutationFn: (form) => {
      const values = Object.fromEntries(new FormData(form))
      const payload =
        type === 'staff'
          ? {
              fullName: values.name,
              designation: values.secondary,
              email: values.email,
              phone: values.phone,
              boothId: values.boothId || null,
              isActive: values.active === 'on',
            }
          : {
              name: values.name,
              description: values.secondary,
              category: values.category,
              type: values.productType,
              boothId: values.boothId || null,
              isPublished: values.published === 'on',
            }
      return editing
        ? resourceService.update(type, editing.id, payload)
        : resourceService.create(type, payload)
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['resources', type] })
      setModalOpen(false)
      setEditing(null)
      toast.success(`${singular} saved`)
    },
    onError: (error) => toast.error(error.message),
  })
  const remove = useMutation({
    mutationFn: (id) => resourceService.remove(type, id),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['resources', type] })
      toast.success(`${singular} removed`)
    },
    onError: (error) => toast.error(error.message),
  })
  const rowLink = (row) =>
    type === 'events'
      ? `/admin/events/${row.id}`
      : type === 'applications'
        ? `/admin/applications/${row.id}`
        : type === 'applicationsMine'
          ? `/exhibitor/applications/${row.id}`
          : type === 'registrations' && row.eventId
            ? `/events/${row.eventId}`
            : null
  const canCreate = ['products', 'staff'].includes(type)
  const downloadTicket = async (row) => {
    setDownloadingTicket(row.id)
    try {
      const pdf = await apiClient.get(`/registrations/events/${row.id}/ticket`, { responseType: 'blob' })
      const url = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = url
      link.download = `eventsphere-${row.secondary || 'ticket'}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      toast.error('Unable to download this ticket. Check that your registration is active and try again.')
    } finally {
      setDownloadingTicket(null)
    }
  }
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={
          selectedExpoId
            ? `Applications for ${expoQuery.data?.data?.title || 'the selected expo'}.`
            : ['attendees', 'exhibitors'].includes(type)
            ? 'Registered user accounts, including users who have not joined an expo yet.'
            : type === 'registrations'
              ? 'View your expo registrations and download your tickets.'
              : 'Browse and manage your records.'
        }
        actions={
          createPath ? (
            <Link className="button button--primary" to={createPath}>
              <Plus size={16} /> Create {singular}
            </Link>
          ) : canCreate ? (
            <Button
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              <Plus size={16} /> Add {singular}
            </Button>
          ) : null
        }
      />
      {selectedExpoId && <p><Link className="back-link" to={`/admin/events/${encodeURIComponent(selectedExpoId)}`}>← Back to expo</Link></p>}
      {accountId && <p><Link className="back-link" to={`/admin/${type}`}>← View all {title.toLowerCase()}</Link></p>}
      <section className={`resource-panel${type === 'registrations' ? ' resource-panel--registrations' : ''}`}>
        <div className="resource-toolbar">
          <SearchField
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
            placeholder={`Search ${title.toLowerCase()}`}
          />
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                setPage(1)
              }}
            >
              <option value="all">All statuses</option>
              {(statusOptions[type] || []).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>
        {resourceQuery.isError ? (
          <EmptyState
            title="Unable to load records"
            description={resourceQuery.error?.message || 'Please try again.'}
            action={<Button onClick={() => resourceQuery.refetch()}>Try again</Button>}
          />
        ) : filtered.length ? (
          <div className={`resource-list${['registrations', 'applicationsMine'].includes(type) ? ' resource-list--registrations' : ''}`}>
            {filtered.map((row) => (
              <article key={row.id}>
                <span className="avatar avatar--square">
                  {row.primary.slice(0, 2).toUpperCase()}
                </span>
                <div className="resource-list__primary">
                  <strong>{row.primary}</strong>
                  <small>{type === 'registrations' && row.secondary ? `Ticket ${row.secondary}` : row.secondary}</small>
                  {type === 'booths' && row.exhibitorName && (
                    <small className="resource-list__exhibitor">Exhibitor: {row.exhibitorName}</small>
                  )}
                </div>
                {!['registrations', 'applicationsMine'].includes(type) && <span className="resource-list__context">{row.meta}</span>}
                <StatusBadge status={row.status} />
                {!['registrations', 'applicationsMine'].includes(type) && <span className="mono resource-list__id">{row.id}</span>}
                <div className="resource-list__actions">
                  {type === 'registrations' && ['confirmed', 'attended'].includes(row.status) && (
                    <Button size="sm" variant="secondary" disabled={Boolean(downloadingTicket)} onClick={() => downloadTicket(row)}>
                      <Download size={16} /> {downloadingTicket === row.id ? 'Preparing…' : 'Download ticket'}
                    </Button>
                  )}
                  {['products', 'staff'].includes(type) && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditing(resourceQuery.data.data.find((item) => item.id === row.id))
                        setModalOpen(true)
                      }}
                    >
                      Edit
                    </Button>
                  )}
                  {rowLink(row) && (
                    <Link className="button button--ghost button--sm" to={rowLink(row)}>
                      {type === 'registrations' ? 'View expo' : 'View'}
                    </Link>
                  )}
                  {((role === 'admin' && ['attendees', 'exhibitors'].includes(type)) ||
                    (role !== 'attendee' && ['events', 'products', 'staff'].includes(type))) && (
                    <button
                      className="icon-button icon-button--danger"
                      type="button"
                      onClick={() => {
                        const isAccount = ['attendees', 'exhibitors'].includes(type)
                        const message = isAccount
                          ? `Delete ${row.primary}'s account (${row.secondary})? They will lose access and must register again. Existing expo records will remain.`
                          : `Remove ${row.primary}?`
                        if (window.confirm(message)) remove.mutate(row.id)
                      }}
                      aria-label={`${['attendees', 'exhibitors'].includes(type) ? 'Delete account for' : 'Remove'} ${row.primary}`}
                      disabled={remove.isPending}
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          !resourceQuery.isLoading && (
            <EmptyState
              icon={SearchX}
              title={`No ${title.replace(/^My /, '').toLowerCase()} found`}
              description="Try changing your filters or check back later."
            />
          )
        )}
      </section>
      {resourceQuery.data?.pagination?.pages > 1 && (
        <nav aria-label="Record pages">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>{' '}
          <span>
            Page {page} of {resourceQuery.data.pagination.pages}
          </span>{' '}
          <Button
            variant="secondary"
            disabled={page >= resourceQuery.data.pagination.pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </nav>
      )}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${editing ? 'Edit' : 'Add'} ${singular}`}
        description={
          type === 'staff'
            ? 'Add the people who represent your company at your booth.'
            : 'Showcase the products and services your company offers.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="live-resource-create" disabled={role === 'exhibitor' && (boothQuery.isLoading || boothQuery.isError)}>
              Save record
            </Button>
          </>
        }
      >
        <form
          key={editing?.id || 'new'}
          id="live-resource-create"
          className="stacked-form"
          onSubmit={(event) => {
            event.preventDefault()
            create.mutate(event.currentTarget)
          }}
        >
          <label>
            <span>Name</span>
            <input
              name="name"
              required
              defaultValue={type === 'staff' ? editing?.fullName : editing?.name}
            />
          </label>
          {role === 'exhibitor' && (
            <label>
              <span>Allocated booth (optional)</span>
              <select name="boothId" disabled={boothQuery.isLoading || boothQuery.isError} defaultValue={editing?.boothId || ''}>
                <option value="">No booth assigned</option>
                {boothQuery.data?.data
                  ?.filter((booth) => booth.status === 'allocated')
                  .map((booth) => (
                    <option key={booth.id} value={booth.id}>
                      {booth.boothNumber}
                    </option>
                  ))}
              </select>{boothQuery.isLoading && <small>Loading allocated booths…</small>}{boothQuery.isError && <small role="alert">Unable to load booths. <button type="button" onClick={() => boothQuery.refetch()}>Try again</button></small>}
            </label>
          )}
          <label>
            <span>{type === 'staff' ? 'Designation' : 'Description'}</span>
            <input
              name="secondary"
              required
              defaultValue={type === 'staff' ? editing?.designation : editing?.description}
            />
          </label>
          {type === 'staff' ? (
            <>
              <label>
                <span>Email</span>
                <input name="email" type="email" defaultValue={editing?.email} />
              </label>
              <label>
                <span>Phone</span>
                <input name="phone" defaultValue={editing?.phone} />
              </label>
              <label className="checkbox-label">
                <input name="active" type="checkbox" defaultChecked={editing?.isActive ?? true} />
                <span>Active</span>
              </label>
            </>
          ) : (
            <>
              <label>
                <span>Category</span>
                <input name="category" defaultValue={editing?.category} />
              </label>
              <label>
                <span>Type</span>
                <select name="productType" defaultValue={editing?.type || 'product'}>
                  <option value="product">Product</option>
                  <option value="service">Service</option>
                </select>
              </label>
              <label className="checkbox-label">
                <input
                  name="published"
                  type="checkbox"
                  defaultChecked={editing?.isPublished || false}
                />
                <span>Publish in exhibitor profile</span>
              </label>
            </>
          )}
        </form>
      </Modal>
    </div>
  )
}
