import { useMemo, useState } from 'react'
import { CalendarRange, SlidersHorizontal } from 'lucide-react'
import { EventCard } from '../../components/EventCard'
import { Button, EmptyState, PageHeader, SearchField } from '../../components/ui'
import { events } from '../../data/mockData'
import { useQuery } from '@tanstack/react-query'
import { eventService } from '../../services'
import { env } from '../../config/env'

export function EventsPage({ portal = false }) {
  const { data: response } = useQuery({ queryKey: ['events'], queryFn: () => eventService.getAll() })
  const eventRows = useMemo(() => response?.data || (env.useMocks ? events : []), [response])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All categories')
  const [city, setCity] = useState('All locations')
  const [status, setStatus] = useState('All statuses')
  const [sort, setSort] = useState('Soonest')
  const filtered = useMemo(() => eventRows.filter((event) =>
    event.title.toLowerCase().includes(query.toLowerCase()) &&
    (category === 'All categories' || event.category === category) &&
    (city === 'All locations' || event.city === city) &&
    (status === 'All statuses' || event.status === status)
  ).sort((a, b) => sort === 'A–Z' ? a.title.localeCompare(b.title) : a.isoDate.localeCompare(b.isoDate)), [eventRows, query, category, city, status, sort])
  const clear = () => { setQuery(''); setCategory('All categories'); setCity('All locations'); setStatus('All statuses') }
  return <section className={portal ? 'portal-page' : 'listing-page'}>{portal ? <PageHeader eyebrow="Discover" title="Expos worth showing up for" description="Search the published programme and take the next eligible action." /> : <div className="listing-page__intro"><span className="eyebrow">Explore the programme</span><h1>Find the expo that moves your work forward.</h1><p>Search by sector, city, date, or status. Explore the latest published events.</p></div>}<div className="filter-panel"><div className="filter-panel__search"><span>Search expos</span><SearchField value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by event title" /></div><label><span>Category</span><select value={category} onChange={(e) => setCategory(e.target.value)}><option>All categories</option>{[...new Set(eventRows.map((item) => item.category))].map((item) => <option key={item}>{item}</option>)}</select></label><label><span>Location</span><select value={city} onChange={(e) => setCity(e.target.value)}><option>All locations</option>{[...new Set(eventRows.map((item) => item.city))].map((item) => <option key={item}>{item}</option>)}</select></label><label><span>Status</span><select value={status} onChange={(e) => setStatus(e.target.value)}><option>All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="completed">Completed</option></select></label><label><span>Sort</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option>Soonest</option><option>A–Z</option></select></label></div><div className="result-toolbar"><span><SlidersHorizontal size={16} /> {filtered.length} expos found</span><Button variant="ghost" size="sm" onClick={clear}>Clear all filters</Button></div>{filtered.length ? <div className="event-grid">{filtered.map((event) => <EventCard event={event} key={event.id} />)}</div> : <EmptyState icon={CalendarRange} title="No expos match these filters" description="Try another title, category, location, or status." action={<Button onClick={clear}>Clear filters</Button>} />}</section>
}
