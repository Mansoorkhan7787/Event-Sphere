import { badRequest } from '../errors/AppError.js'

export function parsePagination(
  query,
  {
    defaultLimit = 12,
    maxLimit = 100,
    allowedSort = ['createdAt'],
    defaultSort = 'createdAt',
  } = {},
) {
  const page = Math.max(1, Number.parseInt(query.page || '1', 10))
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number.parseInt(query.limit || String(defaultLimit), 10)),
  )
  const sortBy = query.sortBy || defaultSort
  if (!allowedSort.includes(sortBy)) throw badRequest('Unsupported sort field', 'INVALID_SORT')
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1
  return { page, limit, skip: (page - 1) * limit, sort: { [sortBy]: sortOrder } }
}

export const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
})
