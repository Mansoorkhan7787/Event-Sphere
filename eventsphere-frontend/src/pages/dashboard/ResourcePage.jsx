import { useMemo, useState } from 'react'
import {
  CalendarDays,
  FilePlus2,
  MoreHorizontal,
  PackageOpen,
  Plus,
  SearchX,
  Store,
  Trash2,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Button,
  DemoDataNote,
  EmptyState,
  Modal,
  PageHeader,
  SearchField,
  StatusBadge,
} from '../../components/ui'
import { events, exhibitors, resourceRows } from '../../data/mockData'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { env } from '../../config/env'
import { resourceRow, resourceService } from '../../services/resourceService'

const config = {
  events: {
    eyebrow: 'Expo management',
    title: 'Expos',
    description:
      'Create, publish, update, and monitor the exhibitions you are authorized to manage.',
    singular: 'expo',
    icon: CalendarDays,
    create: '/admin/events/create',
  },
  applications: {
    eyebrow: 'Exhibitor pipeline',
    title: 'Applications',
    description: 'Review company submissions, supporting details, and decision history.',
    singular: 'application',
    icon: FilePlus2,
  },
  exhibitors: {
    eyebrow: 'Participation network',
    title: 'Exhibitors',
    description: 'View approved companies, assigned booths, and current participation status.',
    singular: 'exhibitor',
    icon: Store,
  },
  attendees: {
    eyebrow: 'Registration operations',
    title: 'Attendees',
    description: 'Review authorized attendee registrations and session participation.',
    singular: 'attendee',
    icon: Users,
  },
  products: {
    eyebrow: 'Company catalogue',
    title: 'Products and services',
    description: 'Manage what your company is presenting at each allocated booth.',
    singular: 'product or service',
    icon: PackageOpen,
  },
  staff: {
    eyebrow: 'Booth operations',
    title: 'Booth staff',
    description: 'Assign active team members to the booths they will support.',
    singular: 'staff member',
    icon: Users,
  },
  registrations: {
    eyebrow: 'Your participation',
    title: 'My registrations',
    description: 'Keep event and session references, statuses, and next actions together.',
    singular: 'registration',
    icon: CalendarDays,
  },
  applicationsMine: {
    eyebrow: 'Participation pipeline',
    title: 'My applications',
    description: 'Track submitted information, approval status, and available next steps.',
    singular: 'application',
    icon: FilePlus2,
  },
  booths: {
    eyebrow: 'Spatial participation',
    title: 'My booths',
    description: 'Review reserved and allocated spaces, staff assignments, and event details.',
    singular: 'booth',
    icon: Store,
  },
}

const mapRows = (type) => {
  if (type === 'events')
    return events.map((item) => ({
      id: item.id,
      primary: item.title,
      secondary: `${item.date} · ${item.city}`,
      meta: `${item.exhibitors} exhibitors`,
      status: item.status,
    }))
  if (type === 'exhibitors')
    return exhibitors.map((item) => ({
      id: item.id,
      primary: item.name,
      secondary: item.industry,
      meta: `Booth ${item.booth}`,
      status: 'approved',
    }))
  if (type === 'applicationsMine')
    return resourceRows.applications.map((item) => ({
      ...item,
      primary: item.secondary,
      secondary: item.primary,
    }))
  if (type === 'booths')
    return [
      {
        id: 'A-14',
        primary: 'Booth A-14',
        secondary: 'Global Tech Nexus 2027',
        meta: 'Hall A · Premium',
        status: 'allocated',
      },
      {
        id: 'C-07',
        primary: 'Booth C-07',
        secondary: 'Sustainable Build Asia',
        meta: 'Hall C · Corner',
        status: 'reserved',
      },
    ]
  return resourceRows[type] || []
}

export function ResourcePage({ type, role = 'admin' }) {
  const queryClient = useQueryClient()
  const meta = config[type]
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [localRows, setRows] = useState(() => mapRows(type))
  const { data: liveResponse } = useQuery({
    queryKey: ['resources', type],
    queryFn: () => resourceService.list(type),
    enabled: !env.useMocks,
  })
  const rows =
    !env.useMocks && liveResponse?.data
      ? liveResponse.data.map((item) => resourceRow(type, item))
      : localRows
  const filtered = useMemo(
    () =>
      rows.filter(
        (row) =>
          `${row.primary} ${row.secondary} ${row.meta}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (status === 'all' || row.status === status),
      ),
    [rows, query, status],
  )
  const createPath = meta.create
  const add = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (env.useMocks)
      setRows((current) => [
        {
          id: `${type}-${Date.now()}`,
          primary: form.get('name'),
          secondary: form.get('secondary') || 'Development record',
          meta: 'Created just now',
          status: 'draft',
        },
        ...current,
      ])
    else {
      const name = form.get('name'),
        secondary = form.get('secondary') || 'Created from EventSphere dashboard'
      const payload =
        type === 'staff'
          ? { fullName: name, designation: secondary }
          : { name, description: secondary, type: 'product' }
      await resourceService.create(type, payload)
      await queryClient.invalidateQueries({ queryKey: ['resources', type] })
    }
    setModalOpen(false)
    toast.success(`${meta.singular} created`)
  }
  const rowLink = (row) =>
    type === 'events'
      ? `/admin/events/${row.id}`
      : type === 'applications'
        ? `/admin/applications/${row.id}`
        : type === 'applicationsMine'
          ? `/exhibitor/applications/${row.id}`
          : null
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={meta.eyebrow}
        title={meta.title}
        description={meta.description}
        actions={
          type === 'registrations' ||
          type === 'booths' ||
          type === 'applicationsMine' ? null : createPath ? (
            <Link className="button button--primary" to={createPath}>
              <Plus size={16} /> Create {meta.singular}
            </Link>
          ) : (
            <Button onClick={() => setModalOpen(true)}>
              <Plus size={16} /> Add {meta.singular}
            </Button>
          )
        }
      />
      <DemoDataNote />
      <section className="resource-panel">
        <div className="resource-toolbar">
          <SearchField
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${meta.title.toLowerCase()}`}
          />
          <label>
            <span className="sr-only">Filter by status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option>
              {[...new Set(rows.map((row) => row.status))].map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
        {filtered.length ? (
          <>
            <div className="resource-list">
              <div className="resource-list__head">
                <span>{meta.singular}</span>
                <span>Context</span>
                <span>Status</span>
                <span>Reference</span>
                <span />
              </div>
              {filtered.map((row) => (
                <article key={row.id}>
                  <span className="avatar avatar--square">
                    {row.primary.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="resource-list__primary">
                    <strong>{row.primary}</strong>
                    <small>{row.secondary}</small>
                  </div>
                  <span className="resource-list__context">{row.meta}</span>
                  <StatusBadge status={row.status} />
                  <span className="mono resource-list__id">{row.id}</span>
                  <div className="resource-list__actions">
                    {rowLink(row) && (
                      <Link className="button button--ghost button--sm" to={rowLink(row)}>
                        View
                      </Link>
                    )}
                    {role !== 'attendee' && type !== 'registrations' && (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => toast.info(`Actions opened for ${row.primary}`)}
                        aria-label={`Actions for ${row.primary}`}
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    )}
                    {['products', 'staff'].includes(type) && (
                      <button
                        type="button"
                        className="icon-button icon-button--danger"
                        onClick={() => {
                          setRows((current) => current.filter((item) => item.id !== row.id))
                          toast.success('Removed from mock data')
                        }}
                        aria-label={`Remove ${row.primary}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <div className="pagination">
              <span>
                Showing {filtered.length} of {rows.length}
              </span>
              <div>
                <button disabled>Previous</button>
                <button className="is-active">1</button>
                <button disabled>Next</button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            icon={SearchX}
            title={`No ${meta.title.toLowerCase()} found`}
            description="Try changing the search or status filter."
            action={
              <Button
                onClick={() => {
                  setQuery('')
                  setStatus('all')
                }}
              >
                Clear filters
              </Button>
            }
          />
        )}
      </section>
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Add ${meta.singular}`}
        description="This record will be stored only in local mock state."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="resource-create-form">
              Create record
            </Button>
          </>
        }
      >
        <form id="resource-create-form" className="stacked-form" onSubmit={add}>
          <label>
            <span>Name</span>
            <input name="name" required placeholder={`New ${meta.singular}`} />
          </label>
          <label>
            <span>Context</span>
            <input name="secondary" placeholder="Related expo or description" />
          </label>
        </form>
      </Modal>
    </div>
  )
}
