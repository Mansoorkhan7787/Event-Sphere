import { useMemo, useState } from 'react'
import { SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, EmptyState, SearchField } from '../../components/ui'
import { exhibitors } from '../../data/mockData'
import { useQuery } from '@tanstack/react-query'
import { exhibitorService } from '../../services'
import { env } from '../../config/env'

export function ExhibitorsPage({ portal = false }) {
  const { data: response } = useQuery({ queryKey: ['exhibitors'], queryFn: () => exhibitorService.getAll({ limit: 100 }) })
  const exhibitorRows = useMemo(() => response?.data || (env.useMocks ? exhibitors : []), [response])
  const [query, setQuery] = useState('')
  const [industry, setIndustry] = useState('All industries')
  const filtered = useMemo(() => exhibitorRows.filter((item) => `${item.name} ${(item.products || []).join(' ')}`.toLowerCase().includes(query.toLowerCase()) && (industry === 'All industries' || item.industry === industry)), [exhibitorRows, query, industry])
  return <section className={portal ? 'portal-page' : 'listing-page'}><div className={portal ? 'page-header' : 'listing-page__intro'}><div><span className="eyebrow">Exhibitor directory</span><h1>Discover the companies behind the ideas.</h1><p>Search companies, products, services, and booth locations across the EventSphere programme.</p></div></div><div className="filter-panel filter-panel--compact"><div className="filter-panel__search"><span>Search exhibitors</span><SearchField value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Company, product, or service" /></div><label><span>Industry</span><select value={industry} onChange={(e) => setIndustry(e.target.value)}><option>All industries</option>{[...new Set(exhibitorRows.map((item) => item.industry).filter(Boolean))].map((value) => <option key={value}>{value}</option>)}</select></label></div>{filtered.length ? <div className="directory-grid">{filtered.map((item) => <article key={item.id} className="directory-card"><div className="directory-card__top"><span className="directory-card__logo">{item.initials}</span><span className="mono directory-card__booth">BOOTH {item.booth}</span></div><span className="eyebrow">{item.industry}</span><h2>{item.name}</h2><p>{item.description}</p><div className="tag-row">{(item.products || []).map((tag) => <span key={tag}>{tag}</span>)}</div><Link className="button button--secondary" to={`/exhibitors/${item.id}`}>View company profile</Link></article>)}</div> : <EmptyState icon={SearchX} title="No exhibitors found" description="Try a broader company, product, or category search." action={<Button onClick={() => { setQuery(''); setIndustry('All industries') }}>Clear search</Button>} />}</section>
}
