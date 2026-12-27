import { Download, Eye, MousePointerClick, Store, TicketCheck, Users } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { DemoDataNote, MetricCard, PageHeader } from '../../components/ui'
import { analyticsSeries } from '../../data/mockData'

const boothData = [
  { name: 'Allocated', value: 62, fill: '#ef4444' },
  { name: 'Reserved', value: 18, fill: '#f59e0b' },
  { name: 'Available', value: 20, fill: '#10b981' },
]
const sessionData = [
  { name: 'Keynotes', value: 82 },
  { name: 'Workshops', value: 68 },
  { name: 'Panels', value: 56 },
  { name: 'Networking', value: 44 },
]

export function AnalyticsPage() {
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Analytics and reporting"
        title="Expo performance, explained clearly."
        description="Recorded digital engagement is kept separate from physical attendance and booth traffic."
        actions={
          <button
            className="button button--secondary"
            onClick={() => toast.success('Demo report prepared')}
          >
            <Download size={16} /> Export report
          </button>
        }
      />
      <DemoDataNote />
      <div className="analytics-filters">
        <label>
          <span>Expo</span>
          <select>
            <option>Global Tech Nexus 2027</option>
            <option>Sustainable Build Asia</option>
          </select>
        </label>
        <label>
          <span>Date range</span>
          <select>
            <option>Last 30 days</option>
            <option>Last 7 days</option>
            <option>Event lifetime</option>
          </select>
        </label>
      </div>
      <section className="metrics-grid">
        <MetricCard
          label="Registrations"
          value="4,286"
          change="+12.4% from prior period"
          icon={TicketCheck}
        />
        <MetricCard
          label="Profile views"
          value="18,904"
          change="Recorded digital views"
          icon={Eye}
          tone="green"
        />
        <MetricCard
          label="Session saves"
          value="2,148"
          change="50.1% of registrants"
          icon={MousePointerClick}
          tone="amber"
        />
        <MetricCard
          label="Exhibitors"
          value="146"
          change="92% profile completion"
          icon={Store}
          tone="blue"
        />
      </section>
      <div className="dashboard-grid dashboard-grid--analytics">
        <section className="panel panel--chart">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Registration activity</span>
              <h2>Confirmed attendee registrations</h2>
            </div>
          </div>
          <div className="chart-frame">
            <ResponsiveContainer>
              <AreaChart data={analyticsSeries} margin={{ top: 10, right: 10, left: -20 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="registrations"
                  stroke="#22d3ee"
                  fill="#22d3ee22"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-summary">
            Accessible summary: registrations increased each day in the displayed period, from 180
            on Monday to 720 on Sunday.
          </p>
        </section>
        <section className="panel panel--chart">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Booth occupancy</span>
              <h2>Published floor-plan status</h2>
            </div>
          </div>
          <div className="chart-frame chart-frame--donut">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={boothData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                />
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-summary">
            62% allocated, 18% reserved, and 20% available. These are mock occupancy values.
          </p>
        </section>
        <section className="panel panel--chart">
          <div className="panel__header">
            <div>
              <span className="eyebrow">Session interest</span>
              <h2>Bookmarks by programme type</h2>
            </div>
          </div>
          <div className="chart-frame">
            <ResponsiveContainer>
              <BarChart data={sessionData} margin={{ top: 10, right: 10, left: -20 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#0e7490" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-summary">
            Keynotes are the most bookmarked programme type, followed by workshops.
          </p>
        </section>
        <section className="panel analytics-definition">
          <Users />
          <span className="eyebrow">Metric definition</span>
          <h2>Physical attendance is not inferred.</h2>
          <p>
            Profile views, bookmarks, and message activity are digital engagement. Physical booth
            visits and attendance require authorized recorded sources from the backend.
          </p>
        </section>
      </div>
    </div>
  )
}
