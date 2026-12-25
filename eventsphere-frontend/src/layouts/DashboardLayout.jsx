import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../api/axiosClient'
import { BarChart3, Bell, Bookmark, Boxes, Building2, CalendarDays, ChevronDown, CircleHelp, ClipboardCheck, Home, LayoutDashboard, LogOut, Menu, MessageSquare, Package, PanelLeftClose, PanelLeftOpen, Settings, Store, TicketCheck, Users, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, NavLink, Navigate, useLocation } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { AnimatedOutlet } from '../components/motion/MotionSystem'
import { ThemeToggle } from '../components/ThemeToggle'
import { env } from '../config/env'
import { useAppStore } from '../stores/useAppStore'
import { mediaUrl } from '../utils/mediaUrl'

const menu = {
  admin: [
    ['Overview', '/admin/dashboard', LayoutDashboard], ['Expos', '/admin/events', CalendarDays], ['Applications', '/admin/applications', ClipboardCheck],
    ['Exhibitors', '/admin/exhibitors', Store], ['Attendees', '/admin/attendees', Users], ['Analytics', '/admin/analytics', BarChart3],
    ['Messages', '/admin/messages', MessageSquare], ['Notifications', '/admin/notifications', Bell], ['Support', '/admin/support', CircleHelp], ['Settings', '/admin/settings', Settings],
  ],
  exhibitor: [
    ['Overview', '/exhibitor/dashboard', LayoutDashboard], ['Discover expos', '/exhibitor/events', CalendarDays], ['Applications', '/exhibitor/applications', ClipboardCheck],
    ['My booths', '/exhibitor/booths', Boxes], ['Products', '/exhibitor/products', Package], ['Booth staff', '/exhibitor/staff', Users],
    ['Company profile', '/exhibitor/company-profile', Building2], ['Messages', '/exhibitor/messages', MessageSquare], ['Notifications', '/exhibitor/notifications', Bell], ['Support', '/exhibitor/support', CircleHelp], ['Settings', '/exhibitor/settings', Settings],
  ],
  attendee: [
    ['Overview', '/attendee/dashboard', LayoutDashboard], ['Discover expos', '/attendee/events', CalendarDays], ['My registrations', '/attendee/registrations', TicketCheck],
    ['Exhibitors', '/attendee/exhibitors', Store], ['Bookmarks', '/attendee/bookmarks', Bookmark], ['Messages', '/attendee/messages', MessageSquare],
    ['Notifications', '/attendee/notifications', Bell], ['Support', '/attendee/support', CircleHelp], ['Settings', '/attendee/settings', Settings],
  ],
}

export function DashboardLayout({ allowedRole }) {
  const location = useLocation()
  const currentUser = useAppStore((state) => state.currentUser)
  const sidebarOpen = useAppStore((state) => state.sidebarOpen)
  const toggleSidebar = useAppStore((state) => state.toggleSidebar)
  const logout = useAppStore((state) => state.logout)
  const loginAs = useAppStore((state) => state.loginAs)
  const mockUnread = useAppStore((state) => state.notifications.filter((item) => !item.read).length)
  const notificationQuery = useQuery({ queryKey: ['notifications'], queryFn: () => apiClient.get('/notifications'), enabled: !env.useMocks && Boolean(currentUser) })
  const unread = env.useMocks ? mockUnread : (notificationQuery.data?.data || []).filter((item) => !item.isRead).length
  const [mobileOpen, setMobileOpen] = useState(false)
  const items = menu[allowedRole] || []
  const initials = currentUser?.initials || (currentUser?.name || currentUser?.fullName || 'User').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const currentLabel = items.find(([, path]) => location.pathname === path)?.[0] || location.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ') || 'Overview'

  if (!currentUser) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (currentUser.role !== allowedRole) return <Navigate to="/unauthorized" replace />

  return <div className={`dashboard-shell ${sidebarOpen ? '' : 'dashboard-shell--collapsed'}`}>
    <AnimatePresence>{mobileOpen && <motion.button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
    <aside className={`dashboard-sidebar ${mobileOpen ? 'is-open' : ''}`}>
      <div className="dashboard-sidebar__brand"><Brand compact={!sidebarOpen} /><button type="button" className="icon-button sidebar-mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={19} /></button></div>
      <div className="workspace-label">{sidebarOpen && <><span>Workspace</span><strong>{allowedRole === 'admin' ? 'EventSphere HQ' : currentUser.company || 'Personal portal'}</strong></>}<ChevronDown size={15} /></div>
      <nav aria-label={`${allowedRole} navigation`}>{items.map(([label, path, Icon]) => <NavLink key={path} to={path} onClick={() => setMobileOpen(false)} title={label}><Icon size={19} /><span>{label}</span>{label === 'Notifications' && unread > 0 && <b>{unread}</b>}</NavLink>)}</nav>
      <div className="dashboard-sidebar__footer">
        {env.useMocks && sidebarOpen && <label className="demo-role"><span>Demo role</span><select value={allowedRole} onChange={(event) => { const role = event.target.value; loginAs(role); window.location.href = `/${role}/dashboard` }}><option value="admin">Organizer</option><option value="exhibitor">Exhibitor</option><option value="attendee">Attendee</option></select></label>}
        <button type="button" onClick={() => { logout(); window.location.href = '/' }}><LogOut size={18} /><span>Sign out</span></button>
      </div>
    </aside>
    <div className="dashboard-main">
      <header className="dashboard-topbar">
        <div className="dashboard-topbar__left">
          <button type="button" className="icon-button desktop-sidebar-toggle" onClick={toggleSidebar} aria-label="Toggle sidebar">{sidebarOpen ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}</button>
          <button type="button" className="icon-button mobile-sidebar-toggle" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div><span className="breadcrumb"><Link to="/">Home</Link> / {allowedRole} /</span><strong className="capitalize">{currentLabel}</strong></div>
        </div>
        <div className="dashboard-topbar__right">
          <Link to="/" className="icon-button" aria-label="Public home"><Home size={18} /></Link>
          <ThemeToggle />
          <Link to={`/${allowedRole}/notifications`} className="icon-button notification-button" aria-label={`${unread} unread notifications`}><Bell size={18} />{unread > 0 && <i>{unread}</i>}</Link>
          <div className="user-chip"><span aria-hidden="true">{currentUser.avatarUrl ? <img src={mediaUrl(currentUser.avatarUrl)} alt="" /> : initials}</span><div><strong>{currentUser.name || currentUser.fullName}</strong><small>{currentUser.role}</small></div></div>
        </div>
      </header>
      <main className="dashboard-content"><AnimatedOutlet /></main>
    </div>
  </div>
}
