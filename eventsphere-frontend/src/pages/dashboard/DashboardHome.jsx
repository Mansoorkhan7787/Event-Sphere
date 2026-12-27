import {
  Activity,
  ArrowUpRight,
  Blocks,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileCheck2,
  MapPinned,
  MessageSquare,
  Store,
  TicketCheck,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { DemoDataNote, MetricCard, PageHeader, StatusBadge } from '../../components/ui'
import { analyticsSeries, events, resourceRows, sessions } from '../../data/mockData'
import { useAppStore } from '../../stores/useAppStore'

const roleContent = {
  admin: {
    eyebrow: 'Organizer command center',
    title: 'Good morning, Areeba.',
    description: 'Here is the operational picture across your authorized expos.',
    metrics: [
      ['Total expos', '12', '+2 this quarter', CalendarDays, 'cyan'],
      ['Active exhibitors', '384', '+18 this month', Store, 'green'],
      ['Pending applications', '27', 'Needs review', FileCheck2, 'amber'],
      ['Registered attendees', '8,642', '+12.4%', Users, 'blue'],
    ],
  },
  exhibitor: {
    eyebrow: 'Exhibitor workspace',
    title: 'Welcome back, Hassan.',
    description: 'Your applications, booth readiness, and conversations in one view.',
    metrics: [
      ['Applications', '4', '2 approved', FileCheck2, 'cyan'],
      ['Allocated booths', '2', 'Across 2 expos', Blocks, 'green'],
      ['Profile completion', '86%', '3 items remaining', CheckCircle2, 'amber'],
      ['Unread inquiries', '7', 'From attendees', MessageSquare, 'blue'],
    ],
  },
  attendee: {
    eyebrow: 'Attendee agenda',
    title: 'Plan a day worth showing up for.',
    description: 'Your registrations, saved sessions, and the next useful update.',
    metrics: [
      ['Registered expos', '2', 'Next in 104 days', TicketCheck, 'cyan'],
      ['Saved sessions', '6', '3 on your agenda', CalendarDays, 'green'],
      ['Featured exhibitors', '28', 'Across your events', Store, 'amber'],
      ['Unread updates', '3', 'Review before arrival', Activity, 'blue'],
    ],
  },
}

export function DashboardHome({ role }) {
  const content = roleContent[role]
  const currentUser = useAppStore((state) => state.currentUser)
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={content.eyebrow}
        title={
          role === 'admin'
            ? `Good morning, ${currentUser?.name?.split(' ')[0] || 'Organizer'}.`
            : content.title
        }
        description={content.description}
        actions={
          <Link
            className="button button--primary"
            to={
              role === 'admin'
                ? '/admin/events/create'
                : role === 'exhibitor'
                  ? '/exhibitor/events'
                  : '/attendee/events'
            }
          >
            {role === 'admin' ? 'Create expo' : 'Explore expos'} <ArrowUpRight size={16} />
          </Link>
        }
      />
      <DemoDataNote />
      <section className="metrics-grid">
        {content.metrics.map(([label, value, change, Icon, tone]) => (
          <MetricCard
            key={label}
            label={label}
            value={value}
            change={change}
            icon={Icon}
            tone={tone}
          />
        ))}
      </section>
      <div className="dashboard-grid dashboard-grid--main">
        <section className="panel panel--chart">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Last 7 days</span>
              <h2>
                {role === 'admin'
                  ? 'Registration momentum'
                  : role === 'exhibitor'
                    ? 'Profile engagement'
                    : 'Programme activity'}
              </h2>
            </div>
            <select aria-label="Chart period">
              <option>7 days</option>
              <option>30 days</option>
            </select>
          </div>
          <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analyticsSeries}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id={`area-${role}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={role === 'admin' ? 'registrations' : 'engagement'}
                  stroke="var(--accent)"
                  fill={`url(#area-${role})`}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Action queue</span>
              <h2>
                {role === 'admin'
                  ? 'Needs your attention'
                  : role === 'exhibitor'
                    ? 'Participation checklist'
                    : 'Your next actions'}
              </h2>
            </div>
          </div>
          <div className="action-list">
            {(role === 'admin'
              ? resourceRows.applications
              : role === 'exhibitor'
                ? [
                    {
                      id: '1',
                      primary: 'Complete company profile',
                      secondary: 'Add two public contact preferences',
                      status: 'pending',
                    },
                    {
                      id: '2',
                      primary: 'Review booth A-14 details',
                      secondary: 'Global Tech Nexus 2027',
                      status: 'approved',
                    },
                    {
                      id: '3',
                      primary: 'Assign booth staff',
                      secondary: '2 staff still unassigned',
                      status: 'pending',
                    },
                  ]
                : [
                    {
                      id: '1',
                      primary: 'Build your Thursday agenda',
                      secondary: '3 bookmarked sessions',
                      status: 'pending',
                    },
                    {
                      id: '2',
                      primary: 'Review event update',
                      secondary: 'Hall A entrance changed',
                      status: 'published',
                    },
                    {
                      id: '3',
                      primary: 'Explore featured exhibitors',
                      secondary: '12 recommendations',
                      status: 'approved',
                    },
                  ]
            ).map((item) => (
              <article key={item.id}>
                <span className="avatar avatar--square">
                  {item.primary.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <strong>{item.primary}</strong>
                  <small>{item.secondary}</small>
                </div>
                <StatusBadge status={item.status} />
              </article>
            ))}
          </div>
          <Link
            className="panel__footer-link"
            to={
              role === 'admin'
                ? '/admin/applications'
                : role === 'exhibitor'
                  ? '/exhibitor/applications'
                  : '/attendee/bookmarks'
            }
          >
            View full queue <ArrowUpRight size={15} />
          </Link>
        </section>
      </div>
      <div className="dashboard-grid dashboard-grid--secondary">
        <section className="panel">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Coming up</span>
              <h2>{role === 'attendee' ? 'Your registered expos' : 'Upcoming exhibitions'}</h2>
            </div>
          </div>
          <div className="upcoming-list">
            {events.slice(0, 3).map((event) => (
              <Link to={`/events/${event.id}`} key={event.id}>
                <time>
                  <strong>{event.date.slice(0, 2)}</strong>
                  <span>{event.date.slice(3, 6)}</span>
                </time>
                <div>
                  <h3>{event.title}</h3>
                  <p>
                    <MapPinned size={14} /> {event.city} · {event.venue}
                  </p>
                </div>
                <ArrowUpRight size={17} />
              </Link>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Schedule</span>
              <h2>Today’s programme</h2>
            </div>
          </div>
          <div className="timeline-list">
            {sessions.slice(0, 3).map((session) => (
              <article key={session.id}>
                <time className="mono">{session.time}</time>
                <i />
                <div>
                  <h3>{session.title}</h3>
                  <p>
                    <Clock3 size={14} /> {session.location} · {session.speaker}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="panel quick-actions">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Shortcuts</span>
              <h2>Move the work forward</h2>
            </div>
          </div>
          {(role === 'admin'
            ? [
                ['Create an expo', '/admin/events/create', CalendarDays],
                ['Edit a floor plan', '/admin/events/global-tech-2027/floor-plan', MapPinned],
                ['Open analytics', '/admin/analytics', Activity],
              ]
            : role === 'exhibitor'
              ? [
                  ['Discover expos', '/exhibitor/events', CalendarDays],
                  ['Manage products', '/exhibitor/products', Blocks],
                  ['Message organizer', '/exhibitor/messages', MessageSquare],
                ]
              : [
                  ['Find an expo', '/attendee/events', CalendarDays],
                  ['View schedule', '/attendee/events/global-tech-2027/schedule', Clock3],
                  ['Browse exhibitors', '/attendee/exhibitors', Store],
                ]
          ).map(([label, path, Icon]) => (
            <Link key={label} to={path}>
              <Icon size={18} />
              <span>{label}</span>
              <ArrowUpRight size={15} />
            </Link>
          ))}
        </section>
      </div>
    </div>
  )
}
