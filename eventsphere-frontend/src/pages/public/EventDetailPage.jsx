import { useMemo } from 'react'
import { Bookmark, CalendarDays, Clock3, Map, MapPin, Store, TicketCheck, Users } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, StatusBadge } from '../../components/ui'
import { events, exhibitors as mockExhibitors, sessions as mockSessions } from '../../data/mockData'
import { useQuery } from '@tanstack/react-query'
import { eventService, exhibitorService, registrationService, sessionService } from '../../services'
import { env } from '../../config/env'
import { PublicFloorPlan as FloorPlan } from '../../features/floorplan/PublicFloorPlan'
import { useAppStore } from '../../stores/useAppStore'

export function EventDetailPage() {
  const { eventId } = useParams()
  const fallbackEvent = useMemo(() => events.find((item) => item.id === eventId) || events[0], [eventId])
  const { data: eventResponse } = useQuery({ queryKey: ['event', eventId], queryFn: () => eventService.getById(eventId), enabled: !env.useMocks })
  const { data: sessionResponse } = useQuery({ queryKey: ['sessions', eventId], queryFn: () => sessionService.getByEvent(eventId), enabled: !env.useMocks })
  const { data: exhibitorResponse } = useQuery({ queryKey: ['exhibitors'], queryFn: () => exhibitorService.getAll(), enabled: !env.useMocks })
  const event = eventResponse?.data || (env.useMocks ? fallbackEvent : null)
  const sessions = sessionResponse?.data || (env.useMocks ? mockSessions : [])
  const exhibitors = exhibitorResponse?.data || (env.useMocks ? mockExhibitors : [])
  const currentUser = useAppStore((state) => state.currentUser)
  const registrations = useAppStore((state) => state.registrations)
  const registerEvent = useAppStore((state) => state.registerEvent)
  const registered = registrations.includes(event?.id)
  if (!event) return <div className="route-loader"><span /><p>Loading expo…</p></div>
  const action = async () => {
    if (!currentUser) return toast.info('Sign in to continue')
    if (currentUser.role === 'attendee') { if (env.useMocks) registerEvent(event.id); else await registrationService.registerEvent({ expoId: event.id }); toast.success('Event registration confirmed') }
    if (currentUser.role === 'exhibitor') toast.success('Exhibitor application started')
    if (currentUser.role === 'admin') toast.info('Opening event management')
  }
  return <article className="event-detail"><header className="event-detail__hero"><img src={event.image} alt="Contemporary industry expo" /><div className="event-detail__veil" /><div className="event-detail__content"><div><StatusBadge status={event.status} /><span className="event-detail__category">{event.category}</span></div><h1>{event.title}</h1><p>{event.description}</p><div className="event-detail__facts"><span><CalendarDays />{event.date}</span><span><Clock3 />{event.time}</span><span><MapPin />{event.venue}, {event.city}</span></div><div className="event-detail__actions"><Button size="lg" onClick={action}>{registered ? 'Registration confirmed' : currentUser?.role === 'exhibitor' ? 'Apply as exhibitor' : currentUser?.role === 'admin' ? 'Manage this expo' : 'Register as attendee'}</Button><a className="button button--glass button--lg" href="#floor-plan">View floor plan</a></div></div></header><div className="event-detail__body"><main><section><span className="eyebrow">About this expo</span><h2>A focused meeting point for ambitious industries.</h2><p>{event.description} EventSphere brings the programme, participating companies, spatial plan, and attendee journey into one coordinated experience.</p><p>Registration and application deadlines shown in this development build are representative until the organizer’s backend data is connected.</p></section><section><div className="section-heading"><div><span className="eyebrow">Programme highlights</span><h2>Sessions and workshops</h2></div><Link className="text-link" to={`/attendee/events/${event.id}/schedule`}>Full schedule</Link></div><div className="session-list">{sessions.slice(0, 3).map((session) => <article key={session.id}><time className="mono">{session.time}</time><div><StatusBadge status={session.type === 'Workshop' ? 'reserved' : 'published'}>{session.type}</StatusBadge><h3>{session.title}</h3><p>{session.speaker} · {session.location}</p></div><button className="icon-button" onClick={() => toast.success('Session bookmarked')} aria-label="Bookmark session"><Bookmark size={17} /></button></article>)}</div></section><section><div className="section-heading"><div><span className="eyebrow">Participating companies</span><h2>Exhibitors to discover</h2></div><Link className="text-link" to="/exhibitors">Browse directory</Link></div><div className="compact-exhibitors">{exhibitors.slice(0, 3).map((item) => <Link key={item.id} to={`/exhibitors/${item.id}`}><span>{item.initials}</span><div><h3>{item.name}</h3><p>{item.industry}</p></div><small className="mono">{item.booth}</small></Link>)}</div></section><section id="floor-plan"><span className="eyebrow">Hall A preview</span><h2>Find your way before you arrive.</h2><FloorPlan mode="attendee" /></section></main><aside><div className="event-detail__info-card"><h3>Event information</h3><dl><div><dt>Organizer</dt><dd>EventSphere Management</dd></div><div><dt>Registration deadline</dt><dd>12 March 2027</dd></div><div><dt>Venue</dt><dd>{event.venue}</dd></div><div><dt>Availability</dt><dd>{event.availability}</dd></div></dl></div><div className="event-detail__numbers"><article><Users /><strong>{event.attendees.toLocaleString()}</strong><span>expected attendees</span></article><article><Store /><strong>{event.exhibitors}</strong><span>participating exhibitors</span></article><article><Map /><strong>3</strong><span>exhibition halls</span></article><article><TicketCheck /><strong>28</strong><span>programme sessions</span></article></div></aside></div></article>
}
