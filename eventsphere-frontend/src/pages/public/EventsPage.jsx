import { useEffect, useMemo, useState } from 'react'
import { CalendarRange, SlidersHorizontal } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { EventCard } from '../../components/EventCard'
import { Button, EmptyState, PageHeader, SearchField } from '../../components/ui'
import { eventService } from '../../services'
import { env } from '../../config/env'

export function EventsPage({ portal = false }) {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('soonest')
  const [page, setPage] = useState(1)
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])
  const params = { search, category, city, status, sort, page, limit: 12 }
  const result = useQuery({
    queryKey: ['event-catalogue', params],
    queryFn: () => eventService.getCatalogue(params),
  })
  const allRows = useMemo(() => result.data?.data || [], [result.data])
  const rows = useMemo(
    () =>
      env.useMocks
        ? allRows
            .filter(
              (event) =>
                (!search ||
                  [event.title, event.category, event.city].some((value) =>
                    value?.toLowerCase().includes(search.toLowerCase()),
                  )) &&
                (!category || event.category === category) &&
                (!city || event.city === city) &&
                ['published', 'ongoing'].includes(event.status) &&
                (!status || event.status === status),
            )
            .sort((a, b) =>
              sort === 'name' ? a.title.localeCompare(b.title) : a.isoDate.localeCompare(b.isoDate),
            )
        : allRows,
    [allRows, search, category, city, status, sort],
  )
  const meta = result.data?.pagination || {}
  const categories = meta.categories || [
    ...new Set(allRows.map((item) => item.category).filter(Boolean)),
  ]
  const cities = meta.cities || [...new Set(allRows.map((item) => item.city).filter(Boolean))]
  const total = env.useMocks ? rows.length : (meta.total ?? rows.length)
  const clear = () => {
    setQuery('')
    setSearch('')
    setCategory('')
    setCity('')
    setStatus('')
    setSort('soonest')
    setPage(1)
  }
  return (
    <section className={portal ? 'portal-page' : 'listing-page'}>
      {portal ? (
        <PageHeader
          eyebrow="Discover"
          title="Expos worth showing up for"
          description="Search the published programme and take the next eligible action."
        />
      ) : (
        <div className="listing-page__intro">
          <span className="eyebrow">Explore the programme</span>
          <h1>Find the expo that moves your work forward.</h1>
          <p>Search by sector, city, or status. Explore the latest published events.</p>
        </div>
      )}
      <div className="filter-panel">
        <div className="filter-panel__search">
          <span>Search expos</span>
          <SearchField
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Search by event, category, or city"
          />
        </div>
        <label>
          <span>Category</span>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Location</span>
          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All locations</option>
            {cities.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Status</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="ongoing">Ongoing</option>
          </select>
        </label>
        <label>
          <span>Sort</span>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(1)
            }}
          >
            <option value="soonest">Soonest</option>
            <option value="name">A–Z</option>
          </select>
        </label>
      </div>
      <div className="result-toolbar">
        <span>
          <SlidersHorizontal size={16} /> {total} expos found
        </span>
        <Button variant="ghost" size="sm" onClick={clear}>
          Clear all filters
        </Button>
      </div>
      {result.isLoading ? (
        <p>Loading expos…</p>
      ) : result.isError ? (
        <EmptyState
          title="Unable to load expos"
          description="Please try again."
          action={<Button onClick={() => result.refetch()}>Try again</Button>}
        />
      ) : rows.length ? (
        <div className="event-grid">
          {rows.map((event) => (
            <EventCard event={event} key={event.id} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CalendarRange}
          title="No expos match these filters"
          description="Try another title, category, location, or status."
          action={<Button onClick={clear}>Clear filters</Button>}
        />
      )}
      {!env.useMocks && meta.pages > 1 && (
        <div className="result-toolbar">
          <Button variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span>
            Page {page} of {meta.pages}
          </span>
          <Button variant="ghost" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </section>
  )
}
