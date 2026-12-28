import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../api/axiosClient'
import {
  Archive,
  BarChart3,
  Bell,
  Bookmark,
  Boxes,
  Building2,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Store,
  TicketCheck,
  Users,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { AnimatedOutlet } from '../components/motion/MotionSystem'
import { ThemeToggle } from '../components/ThemeToggle'
import { env } from '../config/env'
import { useAppStore } from '../stores/useAppStore'
import { mediaUrl } from '../utils/mediaUrl'
import { connectSocket } from '../sockets/socketClient'
import { toast } from 'sonner'

const menu = {
  admin: [
    ['Overview', '/admin/dashboard', LayoutDashboard],
    ['Expos', '/admin/events', CalendarDays],
    ['Event history', '/admin/history', Archive],
    ['Applications', '/admin/applications', ClipboardCheck],
    ['Exhibitors', '/admin/exhibitors', Store],
    ['Attendees', '/admin/attendees', Users],
    ['Analytics', '/admin/analytics', BarChart3],
    ['Messages', '/admin/messages', MessageSquare],
    ['Notifications', '/admin/notifications', Bell],
    ['Support', '/admin/support', CircleHelp],
    ['Settings', '/admin/settings', Settings],
  ],
  exhibitor: [
    ['Overview', '/exhibitor/dashboard', LayoutDashboard],
    ['Discover expos', '/exhibitor/events', CalendarDays],
    ['Event history', '/exhibitor/history', Archive],
    ['Applications', '/exhibitor/applications', ClipboardCheck],
    ['My booths', '/exhibitor/booths', Boxes],
    ['Products', '/exhibitor/products', Package],
    ['Booth staff', '/exhibitor/staff', Users],
    ['Company profile', '/exhibitor/company-profile', Building2],
    ['Messages', '/exhibitor/messages', MessageSquare],
    ['Notifications', '/exhibitor/notifications', Bell],
    ['Support', '/exhibitor/support', CircleHelp],
    ['Settings', '/exhibitor/settings', Settings],
  ],
  attendee: [
    ['Overview', '/attendee/dashboard', LayoutDashboard],
    ['Discover expos', '/attendee/events', CalendarDays],
    ['My registrations', '/attendee/registrations', TicketCheck],
    ['Event history', '/attendee/history', Archive],
    ['Exhibitors', '/attendee/exhibitors', Store],
    ['Bookmarks', '/attendee/bookmarks', Bookmark],
    ['Messages', '/attendee/messages', MessageSquare],
    ['Notifications', '/attendee/notifications', Bell],
    ['Support', '/attendee/support', CircleHelp],
    ['Settings', '/attendee/settings', Settings],
  ],
}

export function DashboardLayout({ allowedRole }) {
  const location = useLocation()
  const navigate = useNavigate()
  const currentUser = useAppStore((state) => state.currentUser)
  const sidebarOpen = useAppStore((state) => state.sidebarOpen)
  const toggleSidebar = useAppStore((state) => state.toggleSidebar)
  const logout = useAppStore((state) => state.logout)
  const loginAs = useAppStore((state) => state.loginAs)
  const mockUnread = useAppStore((state) => state.notifications.filter((item) => !item.read).length)
  const notificationQuery = useQuery({
    queryKey: ['notifications', 'summary'],
    queryFn: () => apiClient.get('/notifications', { params: { limit: 1 } }),
    enabled: !env.useMocks && Boolean(currentUser),
    refetchInterval: 60000,
  })
  const unread = env.useMocks ? mockUnread : (notificationQuery.data?.pagination?.unreadCount ?? 0)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('')
  const [liveStatus, setLiveStatus] = useState('connecting')
  const accountMenu = useRef(null)
  useEffect(() => {
    if (env.useMocks || !currentUser?.id) return undefined
    const socket = connectSocket()
    const connected = () => setLiveStatus('live')
    const disconnected = () => setLiveStatus('reconnecting')
    const notification = () => {
      if (currentUser.preferences?.pushNotifications === false) return
      toast('You have a new notification', {
        description: 'Open your notification centre to see the update.',
        action: { label: 'View', onClick: () => navigate(`/${allowedRole}/notifications`) },
      })
    }
    if (socket.connected) connected()
    socket.on('connect', connected)
    socket.on('disconnect', disconnected)
    socket.on('connect_error', disconnected)
    socket.on('notification:new', notification)
    return () => {
      socket.off('connect', connected)
      socket.off('disconnect', disconnected)
      socket.off('connect_error', disconnected)
      socket.off('notification:new', notification)
    }
  }, [currentUser?.id, currentUser?.preferences?.pushNotifications, allowedRole, navigate])
  useEffect(() => {
    if (!accountOpen) return undefined
    const closeOutside = (event) => {
      if (!accountMenu.current?.contains(event.target)) setAccountOpen(false)
    }
    const closeEscape = (event) => {
      if (event.key === 'Escape') {
        setAccountOpen(false)
        accountMenu.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeEscape)
    }
  }, [accountOpen])
  const signOut = async () => {
    setAccountOpen(false)
    await logout()
    navigate('/', { replace: true })
  }
  const items = menu[allowedRole] || []
  const initials =
    currentUser?.initials ||
    (currentUser?.name || currentUser?.fullName || 'User')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
  const currentLabel =
    items.find(([, path]) => location.pathname === path)?.[0] ||
    location.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ') ||
    'Overview'

  if (!currentUser) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (currentUser.role !== allowedRole) return <Navigate to="/unauthorized" replace />

  return (
    <div className={`dashboard-shell ${sidebarOpen ? '' : 'dashboard-shell--collapsed'}`}>
      <AnimatePresence>
        {mobileOpen && (
          <motion.button
            className="sidebar-backdrop"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>
      <aside className={`dashboard-sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <div className="dashboard-sidebar__brand">
          <Brand />
          <button
            type="button"
            className="icon-button sidebar-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>
        <div className="workspace-label">
          <span>Workspace</span>
          <strong>
            {allowedRole === 'admin'
              ? 'EventSphere HQ'
              : currentUser.company || 'Personal portal'}
          </strong>
          <ChevronDown size={15} />
        </div>
        <nav aria-label={`${allowedRole} navigation`}>
          {items.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} onClick={() => setMobileOpen(false)} title={label}>
              <Icon size={19} />
              <span>{label}</span>
              {label === 'Notifications' && unread > 0 && <b>{unread}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="dashboard-sidebar__footer">
          {env.useMocks && sidebarOpen && (
            <label className="demo-role">
              <span>Demo role</span>
              <select
                value={allowedRole}
                onChange={(event) => {
                  const role = event.target.value
                  loginAs(role)
                  window.location.href = `/${role}/dashboard`
                }}
              >
                <option value="admin">Organizer</option>
                <option value="exhibitor">Exhibitor</option>
                <option value="attendee">Attendee</option>
              </select>
            </label>
          )}
          <button type="button" onClick={signOut}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar__left">
            <button
              type="button"
              className="icon-button desktop-sidebar-toggle"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}
            </button>
            <button
              type="button"
              className="icon-button mobile-sidebar-toggle"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <span className="breadcrumb">
                <Link to="/">Home</Link> / {allowedRole} /
              </span>
              <strong className="capitalize">{currentLabel}</strong>
            </div>
          </div>
          <div className="dashboard-topbar__right">
            {!env.useMocks && (
              <span
                className={`live-status live-status--${liveStatus}`}
                role="status"
                aria-label={
                  liveStatus === 'live' ? 'Live updates connected' : 'Live updates reconnecting'
                }
              >
                <i aria-hidden="true" />{' '}
                <span>{liveStatus === 'live' ? 'Live' : 'Reconnecting'}</span>
              </span>
            )}
            <Link to="/" className="icon-button" aria-label="Public home">
              <Home size={18} />
            </Link>
            <ThemeToggle />
            <Link
              to={`/${allowedRole}/notifications`}
              className="icon-button notification-button"
              aria-label={`${unread} unread notifications`}
            >
              <Bell size={18} />
              {unread > 0 && <i>{unread}</i>}
            </Link>
            <div className="account-menu" ref={accountMenu}>
              <button
                type="button"
                className="user-chip"
                aria-label="Account menu"
                aria-expanded={accountOpen}
                aria-controls="account-menu-actions"
                onClick={() => setAccountOpen((open) => !open)}
              >
                <span aria-hidden="true">
                  {currentUser.avatarUrl && currentUser.avatarUrl !== failedAvatarUrl ? (
                    <img
                      src={mediaUrl(currentUser.avatarUrl)}
                      alt=""
                      onError={() => setFailedAvatarUrl(currentUser.avatarUrl)}
                    />
                  ) : (
                    initials
                  )}
                </span>
                <div>
                  <strong>{currentUser.name || currentUser.fullName}</strong>
                  <small>{currentUser.role}</small>
                </div>
                <ChevronDown size={14} className="user-chip__chevron" aria-hidden="true" />
              </button>
              {accountOpen && (
                <div className="account-menu__dropdown" id="account-menu-actions">
                  <div className="account-menu__identity">
                    <strong>{currentUser.name || currentUser.fullName}</strong>
                    <small>{currentUser.email}</small>
                  </div>
                  <button type="button" onClick={signOut}>
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="dashboard-content">
          <AnimatedOutlet />
        </main>
      </div>
    </div>
  )
}
