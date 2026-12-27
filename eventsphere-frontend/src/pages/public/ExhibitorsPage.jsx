import { useEffect, useMemo, useState } from 'react'
import { SearchX } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, EmptyState, SearchField } from '../../components/ui'
import { exhibitors } from '../../data/mockData'
import { useQuery } from '@tanstack/react-query'
import { exhibitorService } from '../../services'
import { env } from '../../config/env'

export function ExhibitorsPage({ portal = false }) {
  const [params] = useSearchParams()
  const eventId = params.get('eventId') || ''
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [industry, setIndustry] = useState('')
  const [page, setPage] = useState(1)
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])
  const listing = useQuery({
    queryKey: ['exhibitors', 'directory', eventId, search, industry, page],
    queryFn: () =>
      exhibitorService.getAll({
        ...(eventId ? { eventId } : {}),
        ...(search ? { search } : {}),
        ...(industry ? { industry } : {}),
        page,
        limit: 12,
      }),
  })
  const rows = useMemo(() => {
    const records = listing.data?.data || (env.useMocks ? exhibitors : [])
    return env.useMocks
      ? records.filter(
          (item) =>
            `${item.name} ${(item.products || []).join(' ')}`
              .toLowerCase()
              .includes(search.toLowerCase()) &&
            (!industry || item.industry === industry),
        )
      : records
  }, [listing.data, search, industry])
  const industries =
    listing.data?.pagination?.industries ||
    [...new Set(rows.map((item) => item.industry).filter(Boolean))].sort()
  const pagination = listing.data?.pagination
  const changeSearch = (value) => {
    setQuery(value)
    setPage(1)
  }
  const clear = () => {
    changeSearch('')
    setIndustry('')
    setPage(1)
  }
  const eventSuffix = eventId ? `?eventId=${encodeURIComponent(eventId)}` : ''
  return (
    <section className={portal ? 'portal-page' : 'listing-page'}>
      <div className={portal ? 'page-header' : 'listing-page__intro'}>
        <div>
          <span className="eyebrow">
            {eventId ? 'Event exhibitor directory' : 'Exhibitor directory'}
          </span>
          <h1>
            {eventId
              ? 'Meet the exhibitors at this expo.'
              : 'Discover the companies behind the ideas.'}
          </h1>
          <p>
            {eventId
              ? 'Browse companies approved for this event and products assigned to their allocated booths.'
              : 'Explore exhibitor company profiles and their published products across EventSphere.'}
          </p>
          {eventId && (
            <Link className="text-link" to={`/events/${encodeURIComponent(eventId)}`}>
              Back to event
            </Link>
          )}
        </div>
      </div>
      <div className="filter-panel filter-panel--compact">
        <div className="filter-panel__search">
          <span>Search exhibitors</span>
          <SearchField
            value={query}
            onChange={(e) => changeSearch(e.target.value)}
            placeholder="Company, product, or booth"
          />
        </div>
        <label>
          <span>Industry</span>
          <select
            value={industry}
            onChange={(e) => {
              setIndustry(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All industries</option>
            {industries.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>
      {listing.isLoading ? (
        <p role="status">Loading exhibitors…</p>
      ) : listing.isError ? (
        <EmptyState
          title="Unable to load exhibitors"
          description={listing.error?.message || 'Please try again.'}
          action={<Button onClick={() => listing.refetch()}>Try again</Button>}
        />
      ) : rows.length ? (
        <>
          <div className="result-toolbar">
            <span>{pagination?.total ?? rows.length} exhibitors found</span>
            <Button variant="ghost" size="sm" onClick={clear}>
              Clear filters
            </Button>
          </div>
          <div className="directory-grid">
            {rows.map((item) => (
              <article key={item.id} className="directory-card">
                <div className="directory-card__top">
                  <span className="directory-card__logo">{item.initials}</span>
                  {eventId && item.booth !== 'TBA' && (
                    <span className="mono directory-card__booth">BOOTH {item.booth}</span>
                  )}
                </div>
                <span className="eyebrow">{item.industry}</span>
                <h2>{item.name}</h2>
                <p>{item.description}</p>
                <div className="tag-row">
                  {(item.products || []).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <Link
                  className="button button--secondary"
                  to={`/exhibitors/${item.id}${eventSuffix}`}
                >
                  View company profile
                </Link>
              </article>
            ))}
          </div>
          {pagination?.pages > 1 && (
            <nav className="event-history__pagination" aria-label="Exhibitor pages">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <span>
                Page {page} of {pagination.pages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= pagination.pages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState
          icon={SearchX}
          title="No exhibitors found"
          description="Try a broader search or check back later."
          action={<Button onClick={clear}>Clear filters</Button>}
        />
      )}
    </section>
  )
}
