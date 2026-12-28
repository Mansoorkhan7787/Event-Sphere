import { apiClient } from '../api/axiosClient'

const paths = {
  events: '/events',
  applications: '/applications',
  applicationsMine: '/applications',
  exhibitors: '/users',
  booths: '/booths',
  myBooths: '/booths/mine',
  products: '/products',
  staff: '/staff',
  registrations: '/registrations/events',
  attendees: '/users',
}

export const resourceService = {
  list: (type, params = {}) => {
    const { status, ...rest } = params
    const statusFilter =
      !status || status === 'all'
        ? {}
        : type === 'products'
          ? { isPublished: status === 'published' }
          : type === 'staff'
            ? { isActive: status === 'active' }
            : { status }
    return apiClient.get(paths[type], {
      params: {
        ...rest,
        ...statusFilter,
        ...(type === 'attendees'
          ? { role: 'attendee' }
          : type === 'exhibitors'
            ? { role: 'exhibitor' }
            : {}),
      },
    })
  },
  create: (type, payload) => apiClient.post(paths[type], payload),
  update: (type, id, payload) => apiClient.patch(`${paths[type]}/${id}`, payload),
  remove: (type, id) => apiClient.delete(`${paths[type]}/${id}`),
}

export const resourceRow = (type, item) => {
  const id = item.id || item._id
  if (type === 'events')
    return {
      id,
      primary: item.title,
      secondary: `${item.startDate ? new Date(item.startDate).toLocaleDateString() : 'Date TBA'} · ${item.city}`,
      meta: item.venue,
      status: item.status,
    }
  if (type === 'exhibitors' || type === 'attendees')
    return {
      id,
      primary: item.fullName,
      secondary: item.email,
      meta: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '',
      status: item.isActive ? 'active' : 'inactive',
    }
  if (type === 'applications' || type === 'applicationsMine')
    return {
      id,
      primary: item.companyDetails?.companyName || 'Exhibitor application',
      secondary: [item.expoTitle, item.productsDescription].filter(Boolean).join(' · '),
      meta: item.expoId,
      status: item.status,
    }
  if (type === 'products')
    return {
      id,
      primary: item.name,
      secondary: item.category || item.type,
      meta: item.boothId || 'Unassigned',
      status: item.isPublished ? 'published' : 'draft',
    }
  if (type === 'staff')
    return {
      id,
      primary: item.fullName,
      secondary: item.designation,
      meta: item.boothId || 'Unassigned',
      status: item.isActive ? 'active' : 'inactive',
    }
  if (type === 'registrations')
    return {
      id,
      primary: item.expoTitle || 'Event registration',
      secondary: item.registrationNumber,
      meta: '',
      status: item.status,
      eventId: item.expoId,
    }
  if (type === 'booths' || type === 'myBooths')
    return {
      id,
      primary: `Booth ${item.boothNumber}`,
      secondary: item.category,
      exhibitorName: item.exhibitorName,
      meta: item.expoId,
      status: item.reservationStatus || item.status,
      reservationId: item.reservationId,
    }
  return { id, primary: item.name || id, secondary: '', meta: '', status: item.status || 'active' }
}
