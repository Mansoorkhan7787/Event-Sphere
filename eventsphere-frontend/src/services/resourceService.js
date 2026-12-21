import { apiClient } from '../api/axiosClient'

const paths = {
  events: '/events', applications: '/applications', applicationsMine: '/applications', exhibitors: '/exhibitors',
  booths: '/booths', products: '/products', staff: '/staff', registrations: '/registrations/events', attendees: '/registrations/events',
}

export const resourceService = {
  list: (type, params) => apiClient.get(paths[type], { params }),
  create: (type, payload) => apiClient.post(paths[type], payload),
  update: (type, id, payload) => apiClient.patch(`${paths[type]}/${id}`, payload),
  remove: (type, id) => apiClient.delete(`${paths[type]}/${id}`),
}

export const resourceRow = (type, item) => {
  const id = item.id || item._id
  if (type === 'events') return { id, primary: item.title, secondary: `${item.startDate ? new Date(item.startDate).toLocaleDateString() : 'Date TBA'} · ${item.city}`, meta: item.venue, status: item.status }
  if (type === 'exhibitors') return { id, primary: item.companyName, secondary: item.industry, meta: item.contactEmail || 'Private contact', status: 'approved' }
  if (type === 'applications' || type === 'applicationsMine') return { id, primary: item.companyDetails?.companyName || 'Exhibitor application', secondary: item.productsDescription, meta: item.expoId, status: item.status }
  if (type === 'products') return { id, primary: item.name, secondary: item.category || item.type, meta: item.boothId || 'Unassigned', status: item.isPublished ? 'published' : 'draft' }
  if (type === 'staff') return { id, primary: item.fullName, secondary: item.designation, meta: item.boothId || 'Unassigned', status: item.isActive ? 'active' : 'inactive' }
  if (type === 'registrations' || type === 'attendees') return { id, primary: item.registrationNumber, secondary: item.expoId, meta: item.attendeeId, status: item.status }
  if (type === 'booths') return { id, primary: `Booth ${item.boothNumber}`, secondary: item.category, meta: item.expoId, status: item.status }
  return { id, primary: item.name || id, secondary: '', meta: '', status: item.status || 'active' }
}
