export const normalizeEntity = (raw = {}) => ({
  ...raw,
  id: raw.id || raw._id,
  createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : undefined,
  updatedAt: raw.updatedAt ? new Date(raw.updatedAt).toISOString() : undefined,
})

export const normalizeCollection = (payload) => {
  const rows = Array.isArray(payload) ? payload : payload?.data || []
  return {
    data: rows.map(normalizeEntity),
    pagination: payload?.pagination || {
      page: 1,
      limit: rows.length,
      total: rows.length,
      totalPages: 1,
    },
  }
}

export const expoView = (raw = {}) => ({
  ...normalizeEntity(raw),
  image: raw.coverImageUrl || '/favicon.svg',
  date: raw.startDate
    ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(raw.startDate),
      )
    : 'Date TBA',
  isoDate: raw.startDate || '',
  time: [raw.openingTime, raw.closingTime].filter(Boolean).join(' – ') || 'Schedule TBA',
  exhibitors: raw.exhibitorCount ?? null,
  attendees: raw.registrationCount || 0,
  availability: raw.maxAttendees
    ? `${Math.max(raw.maxAttendees - (raw.registrationCount || 0), 0)} places remaining`
    : 'Available',
})

export const exhibitorView = (raw = {}) => ({
  ...normalizeEntity(raw),
  name: raw.companyName || raw.name,
  initials: (raw.companyName || raw.name || 'ES')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
  products: raw.products || [],
  booth: raw.boothNumber || 'TBA',
})

export const floorPlanAdapter = {
  fromApi: (payload = {}) => ({
    halls: payload.halls || [],
    booths: (payload.booths || []).map(normalizeEntity),
  }),
  toApi: (plan) => ({
    halls: plan.halls,
    booths: plan.booths.map(({ id, ...booth }) => ({ _id: id, ...booth })),
  }),
}
