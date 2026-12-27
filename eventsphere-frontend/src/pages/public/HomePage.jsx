import { motion } from 'motion/react'
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  CircleCheck,
  Globe2,
  LayoutDashboard,
  Map,
  MessageSquare,
  ShieldCheck,
  Store,
  TicketCheck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Brand } from '../../components/Brand'
import { EventCard } from '../../components/EventCard'
import { SectionHeading } from '../../components/ui'
import { events as mockEvents, exhibitors as mockExhibitors } from '../../data/mockData'
import { PublicFloorPlan as FloorPlan } from '../../features/floorplan/PublicFloorPlan'
import { useQuery } from '@tanstack/react-query'
import { eventService, exhibitorService } from '../../services'
import { env } from '../../config/env'

const features = [
  {
    icon: LayoutDashboard,
    title: 'One operating view',
    text: 'Coordinate events, exhibitors, registrations, schedules, and decisions from a calm command center.',
    className: 'bento--wide',
  },
  {
    icon: Map,
    title: 'Living floor plans',
    text: 'Design, allocate, reserve, and explore every booth in context.',
    className: 'bento--tall',
  },
  {
    icon: MessageSquare,
    title: 'Connected conversations',
    text: 'Keep organizer, exhibitor, and attendee communication attached to the work.',
  },
  {
    icon: BarChart3,
    title: 'Evidence, not noise',
    text: 'Understand registration, occupancy, and engagement with readable analytics.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-aware by design',
    text: 'Focused journeys for organizers, exhibitors, and attendees.',
  },
]

export function HomePage() {
  const { data: eventResponse } = useQuery({
    queryKey: ['events', 'featured'],
    queryFn: () => eventService.getAll({ status: 'published', limit: 3 }),
  })
  const { data: exhibitorResponse } = useQuery({
    queryKey: ['exhibitors', 'featured'],
    queryFn: () => exhibitorService.getAll({ limit: 4 }),
  })
  const events = eventResponse?.data || (env.useMocks ? mockEvents : [])
  const exhibitors = exhibitorResponse?.data || (env.useMocks ? mockExhibitors : [])
  return (
    <>
      <section className="hero-section">
        <img
          className="hero-section__image"
          src="/images/eventsphere-hero.png"
          alt="Professionals networking at a contemporary technology exhibition"
          fetchPriority="high"
          decoding="async"
        />
        <div className="hero-section__veil" />
        <div className="hero-section__grid" />
        <motion.div
          className="hero-section__content"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
        >
          <div className="hero-kicker">
            <span>Built for every side of the exhibition</span>
            <i />
          </div>
          <h1>
            Where industries connect.
            <br />
            <em>Where opportunities begin.</em>
          </h1>
          <p>
            Discover, organize, and experience world-class exhibitions through one intelligent event
            management platform.
          </p>
          <div className="hero-section__actions">
            <Link className="button button--primary button--lg" to="/events">
              Explore upcoming expos
            </Link>
            <Link className="button button--glass button--lg" to="/register">
              Become an exhibitor
            </Link>
          </div>
          <div className="hero-proof">
            <div>
              <strong>Discover</strong>
              <span>upcoming expos</span>
            </div>
            <div>
              <strong>Connect</strong>
              <span>with exhibitors</span>
            </div>
            <div>
              <strong>Attend</strong>
              <span>events and sessions</span>
            </div>
          </div>
        </motion.div>
        <div className="hero-section__aside">
          <span className="mono">EXPLORE EVENTS</span>
          <h2>Find your next expo</h2>
          <p>Discover upcoming events and connect with exhibitors.</p>
          <Link to="/events">
            Browse events <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
      <section className="trust-strip">
        <span>Purpose-built for</span>
        <div>
          <Building2 /> Organizers
        </div>
        <div>
          <Store /> Exhibitors
        </div>
        <div>
          <TicketCheck /> Attendees
        </div>
        <div>
          <Globe2 /> Industry communities
        </div>
      </section>
      <section className="home-section home-section--events">
        <SectionHeading
          eyebrow="Upcoming calendar"
          title="The rooms where progress happens"
          description="Explore a carefully curated programme spanning technology, infrastructure, healthcare, mobility, and commerce."
          action={
            <Link className="text-link" to="/events">
              See every expo
            </Link>
          }
        />
        <div className="event-grid">
          {events.slice(0, 3).map((event) => (
            <EventCard event={event} key={event.id} />
          ))}
        </div>
      </section>
      <section className="home-section story-section">
        <div className="story-section__copy">
          <span className="eyebrow">A better exhibition experience</span>
          <h2>
            Every moving part.
            <br />
            One considered system.
          </h2>
          <p>
            EventSphere replaces manual handoffs and scattered updates with a shared digital space
            that stays useful before, during, and after the doors open.
          </p>
          <ul>
            <li>
              <CircleCheck /> Build and publish complete expo programmes
            </li>
            <li>
              <CircleCheck /> Review exhibitors and allocate booths visually
            </li>
            <li>
              <CircleCheck /> Keep attendees informed in real time
            </li>
          </ul>
          <Link className="button button--secondary" to="/about">
            See how EventSphere works
          </Link>
        </div>
        <div className="story-section__steps">
          <article>
            <span>01</span>
            <div>
              <h3>Shape the experience</h3>
              <p>Create the expo, programme, halls, deadlines, and public story.</p>
            </div>
          </article>
          <article>
            <span>02</span>
            <div>
              <h3>Bring the ecosystem in</h3>
              <p>Approve exhibitors, open registration, and coordinate conversations.</p>
            </div>
          </article>
          <article>
            <span>03</span>
            <div>
              <h3>Operate with clarity</h3>
              <p>Track the schedule, occupancy, engagement, and every relevant update.</p>
            </div>
          </article>
        </div>
      </section>
      <section className="home-section floorplan-showcase">
        <SectionHeading
          eyebrow="Signature capability"
          title="A floor plan people can actually use"
          description="One shared spatial model, adapted to each role: editable for organizers, reservable for exhibitors, and effortless to explore for attendees."
        />
        <FloorPlan embedded mode="attendee" />
      </section>
      <section className="home-section home-section--surface">
        <SectionHeading
          eyebrow="Platform capabilities"
          title="Depth without the clutter"
          description="Tools designed around the decisions each person needs to make, with context carried across the entire experience."
        />
        <div className="bento-grid">
          {features.map(({ icon: Icon, title, text, className = '' }) => (
            <article className={`bento ${className}`} key={title}>
              <Icon />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="home-section exhibitor-feature">
        <div className="exhibitor-feature__header">
          <div>
            <span className="eyebrow">Featured exhibitors</span>
            <h2>Meet the teams moving industries forward</h2>
          </div>
          <Link className="text-link" to="/exhibitors">
            Browse the directory
          </Link>
        </div>
        <div className="exhibitor-row">
          {exhibitors.slice(0, 4).map((item) => (
            <Link to={`/exhibitors/${item.id}`} key={item.id} className="exhibitor-tile">
              <span>{item.initials}</span>
              <div>
                <h3>{item.name}</h3>
                <p>{item.industry}</p>
              </div>
              <small className="mono">{item.booth}</small>
            </Link>
          ))}
        </div>
      </section>
      <section className="home-section roles-section">
        <SectionHeading
          eyebrow="One platform, three focused journeys"
          title="Designed for the people doing the work"
        />
        <div className="roles-grid">
          <article>
            <Building2 />
            <span>For organizers</span>
            <h3>Lead the whole event without losing the details.</h3>
            <ul>
              <li>
                <Check /> Expo and schedule management
              </li>
              <li>
                <Check /> Exhibitor approvals and booth allocation
              </li>
              <li>
                <Check /> Registration and engagement analytics
              </li>
            </ul>
          </article>
          <article>
            <Store />
            <span>For exhibitors</span>
            <h3>Turn participation into a real business presence.</h3>
            <ul>
              <li>
                <Check /> Application and booth reservation
              </li>
              <li>
                <Check /> Products, staff, and company profile
              </li>
              <li>
                <Check /> Direct organizer and attendee inquiries
              </li>
            </ul>
          </article>
          <article>
            <Users />
            <span>For attendees</span>
            <h3>Plan a day that is worth showing up for.</h3>
            <ul>
              <li>
                <Check /> Event and session registration
              </li>
              <li>
                <Check /> Interactive booth discovery
              </li>
              <li>
                <Check /> Bookmarks, reminders, and inquiries
              </li>
            </ul>
          </article>
        </div>
      </section>
      <section className="home-section home-faq">
        <div>
          <span className="eyebrow">Frequently asked</span>
          <h2>Everything you need to enter with confidence.</h2>
          <p>Still deciding? Our team can help map EventSphere to your programme.</p>
          <Link className="button button--secondary" to="/contact">
            Talk to us
          </Link>
        </div>
        <div className="faq-list">
          {[
            [
              'Can I use EventSphere for a multi-day expo?',
              'Yes. Events can span multiple days, halls, schedules, sessions, and registration windows.',
            ],
            [
              'How are booths reserved?',
              'Approved exhibitors select eligible available booths. The backend remains the final authority for conflict-safe confirmation.',
            ],
            [
              'Is the platform ready for real-time updates?',
              'The frontend is prepared for authorized Socket.IO events covering schedules, booths, messages, and notifications.',
            ],
            [
              'Does EventSphere replace my event team?',
              'No. It gives your team a clearer operating system for work they already own.',
            ],
          ].map(([q, a], index) => (
            <details key={q} open={index === 0}>
              <summary>
                {q}
                <span>+</span>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="final-cta">
        <div className="final-cta__orb" />
        <Brand />
        <span className="eyebrow">Your next expo starts here</span>
        <h2>Bring every participant into the same clear experience.</h2>
        <p>
          Discover upcoming exhibitions, connect with participants, and manage your event experience
          in one place.
        </p>
        <div>
          <Link className="button button--primary button--lg" to="/register">
            Create your account
          </Link>
          <Link className="button button--glass button--lg" to="/events">
            Explore events
          </Link>
        </div>
      </section>
    </>
  )
}
