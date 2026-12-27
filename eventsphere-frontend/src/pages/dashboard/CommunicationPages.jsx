import {
  Bell,
  Building2,
  CheckCheck,
  CircleHelp,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  Settings2,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button, DemoDataNote, EmptyState, PageHeader, StatusBadge } from '../../components/ui'
import { useAppStore } from '../../stores/useAppStore'
import { env } from '../../config/env'
import { communicationService } from '../../services/communicationService'

export function MessagesPage() {
  const mockConversations = useAppStore((state) => state.conversations)
  const currentUser = useAppStore((state) => state.currentUser)
  const sendMockMessage = useAppStore((state) => state.sendMessage)
  const [liveConversations, setLiveConversations] = useState([])
  const conversations = env.useMocks ? mockConversations : liveConversations
  const [activeId, setActiveId] = useState(conversations[0]?.id)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  useEffect(() => {
    if (env.useMocks) return
    communicationService
      .conversations()
      .then(async (response) => {
        const rows = await Promise.all(
          response.data.map(async (conversation) => {
            const other =
              conversation.participants.find((person) => person.id !== currentUser?.id) ||
              conversation.participants[0]
            const messages = await communicationService.messages(conversation.id)
            return {
              id: conversation.id,
              name: other?.fullName || 'Conversation',
              initials: (other?.fullName || 'ES')
                .split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2),
              role: other?.role || 'participant',
              unread: 0,
              messages: messages.data.map((message) => ({
                id: message.id,
                text: message.content,
                mine: message.senderId === currentUser?.id,
                time: new Date(message.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              })),
            }
          }),
        )
        setLiveConversations(rows)
        setActiveId((value) => value || rows[0]?.id)
      })
      .catch((error) => toast.error(error.message))
  }, [currentUser?.id])
  const active = conversations.find((item) => item.id === activeId)
  const filtered = conversations.filter((item) =>
    item.name.toLowerCase().includes(query.toLowerCase()),
  )
  const send = async (event) => {
    event.preventDefault()
    if (!draft.trim()) return
    if (env.useMocks) sendMockMessage(activeId, draft.trim())
    else {
      const response = await communicationService.send(activeId, draft.trim())
      setLiveConversations((rows) =>
        rows.map((conversation) =>
          conversation.id === activeId
            ? {
                ...conversation,
                messages: [
                  ...conversation.messages,
                  { id: response.data.id, text: response.data.content, mine: true, time: 'Now' },
                ],
              }
            : conversation,
        ),
      )
    }
    setDraft('')
    toast.success('Message sent')
  }
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Communication"
        title="Messages"
        description="Only conversations returned as eligible by the backend will appear in production."
      />
      <DemoDataNote />
      <section className="messages-shell">
        <aside>
          <div className="messages-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
            />
          </div>
          <div className="conversation-list">
            {filtered.map((conversation) => (
              <button
                type="button"
                key={conversation.id}
                className={activeId === conversation.id ? 'is-active' : ''}
                onClick={() => setActiveId(conversation.id)}
              >
                <span className="avatar">{conversation.initials}</span>
                <div>
                  <strong>{conversation.name}</strong>
                  <small>{conversation.messages.at(-1)?.text}</small>
                </div>
                <span>
                  {conversation.unread > 0 && <b>{conversation.unread}</b>}
                  <small>{conversation.messages.at(-1)?.time}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>
        {active ? (
          <main>
            <header>
              <span className="avatar">{active.initials}</span>
              <div>
                <strong>{active.name}</strong>
                <small>{active.role} · Available in this conversation</small>
              </div>
              <button
                className="icon-button"
                onClick={() => toast.info('Conversation details opened')}
                aria-label="Conversation settings"
              >
                <Settings2 size={18} />
              </button>
            </header>
            <div className="message-thread">
              {active.messages.map((message) => (
                <div
                  className={message.mine ? 'message message--mine' : 'message'}
                  key={message.id}
                >
                  <p>{message.text}</p>
                  <span>
                    {message.time}
                    {message.mine && <CheckCheck size={13} />}
                  </span>
                </div>
              ))}
            </div>
            <form onSubmit={send}>
              <button
                type="button"
                className="icon-button"
                onClick={() => toast.info('Attachment picker opened')}
                aria-label="Attach file"
              >
                <Paperclip size={18} />
              </button>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message"
                aria-label="Message"
              />
              <button className="send-button" type="submit" aria-label="Send message">
                <Send size={18} />
              </button>
            </form>
          </main>
        ) : (
          <EmptyState
            icon={MessageSquare}
            title="Choose a conversation"
            description="Select an eligible conversation to read and respond."
          />
        )}
      </section>
    </div>
  )
}

export function NotificationsPage() {
  const mockNotifications = useAppStore((state) => state.notifications)
  const markMockRead = useAppStore((state) => state.markRead)
  const markAllMockRead = useAppStore((state) => state.markAllRead)
  const [liveNotifications, setLiveNotifications] = useState([])
  const notifications = env.useMocks ? mockNotifications : liveNotifications
  useEffect(() => {
    if (!env.useMocks)
      communicationService
        .notifications()
        .then((response) =>
          setLiveNotifications(
            response.data.map((item) => ({
              ...item,
              read: item.isRead,
              body: item.message,
              time: new Date(item.createdAt).toLocaleString(),
              type: item.type.toLowerCase().includes('application')
                ? 'application'
                : item.type.toLowerCase().includes('message')
                  ? 'message'
                  : 'schedule',
            })),
          ),
        )
        .catch((error) => toast.error(error.message))
  }, [])
  const markRead = async (id) => {
    if (env.useMocks) markMockRead(id)
    else {
      await communicationService.readNotification(id)
      setLiveNotifications((rows) =>
        rows.map((item) => (item.id === id ? { ...item, read: true } : item)),
      )
    }
  }
  const markAllRead = async () => {
    if (env.useMocks) markAllMockRead()
    else {
      await communicationService.readAllNotifications()
      setLiveNotifications((rows) => rows.map((item) => ({ ...item, read: true })))
    }
  }
  const [filter, setFilter] = useState('all')
  const filtered = notifications.filter(
    (item) => filter === 'all' || (filter === 'unread' ? !item.read : item.type === filter),
  )
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="Application decisions, event changes, messages, and reminders in one traceable feed."
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              markAllRead()
              toast.success('All notifications marked as read')
            }}
          >
            <CheckCheck size={16} /> Mark all read
          </Button>
        }
      />
      <DemoDataNote />
      <div className="notification-layout">
        <aside>
          <button className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>
            All notifications <span>{notifications.length}</span>
          </button>
          <button
            className={filter === 'unread' ? 'is-active' : ''}
            onClick={() => setFilter('unread')}
          >
            Unread <span>{notifications.filter((item) => !item.read).length}</span>
          </button>
          <button
            className={filter === 'application' ? 'is-active' : ''}
            onClick={() => setFilter('application')}
          >
            Applications
          </button>
          <button
            className={filter === 'schedule' ? 'is-active' : ''}
            onClick={() => setFilter('schedule')}
          >
            Schedule
          </button>
          <button
            className={filter === 'message' ? 'is-active' : ''}
            onClick={() => setFilter('message')}
          >
            Messages
          </button>
        </aside>
        <main>
          {filtered.map((item) => (
            <article
              key={item.id}
              className={item.read ? '' : 'is-unread'}
              onClick={() => markRead(item.id)}
            >
              <div className={`notification-icon notification-icon--${item.type}`}>
                {item.type === 'message' ? (
                  <MessageSquare />
                ) : item.type === 'application' ? (
                  <Building2 />
                ) : (
                  <Bell />
                )}
              </div>
              <div>
                <div>
                  <strong>{item.title}</strong>
                  {!item.read && <span>New</span>}
                </div>
                <p>{item.body}</p>
                <small>{item.time}</small>
              </div>
            </article>
          ))}
          {!filtered.length && (
            <EmptyState
              icon={Bell}
              title="Nothing in this view"
              description="New eligible notifications will appear here."
            />
          )}
        </main>
      </div>
    </div>
  )
}

export function SupportPage({ admin = false }) {
  const [submitted, setSubmitted] = useState(false)
  if (admin)
    return (
      <div className="dashboard-page">
        <PageHeader
          eyebrow="Support operations"
          title="Feedback and support requests"
          description="Review the current queue, respond, and update the recorded status."
        />
        <DemoDataNote />
        <section className="support-queue">
          <div className="resource-toolbar">
            <label>
              <span className="sr-only">Status</span>
              <select>
                <option>All statuses</option>
                <option>Open</option>
                <option>In progress</option>
                <option>Resolved</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Category</span>
              <select>
                <option>All categories</option>
                <option>Technical issue</option>
                <option>Registration</option>
                <option>Floor plan</option>
              </select>
            </label>
          </div>
          {[
            ['SUP-2026', 'Booth document preview does not open', 'Technical issue', 'open'],
            ['SUP-2018', 'Question about session capacity', 'Registration', 'in progress'],
            ['SUP-1994', 'Hall B entrance label', 'Floor plan', 'resolved'],
          ].map(([id, title, category, status]) => (
            <article key={id}>
              <span className="mono">{id}</span>
              <div>
                <strong>{title}</strong>
                <small>{category} · Updated today</small>
              </div>
              <StatusBadge status={status} />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => toast.info('Support request opened')}
              >
                Review
              </Button>
            </article>
          ))}
        </section>
      </div>
    )
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Help and feedback"
        title="Tell us what you need."
        description="Submit a product issue, event question, or suggestion to the authorized support queue."
      />
      <DemoDataNote />
      {submitted ? (
        <section className="workflow-success workflow-success--compact">
          <CircleHelp />
          <h2>Your request is recorded.</h2>
          <p>
            Reference <span className="mono">SUP-DEMO-2104</span> is available only in this local
            demo.
          </p>
          <Button onClick={() => setSubmitted(false)}>Create another request</Button>
        </section>
      ) : (
        <form
          className="support-form"
          onSubmit={(e) => {
            e.preventDefault()
            setSubmitted(true)
            toast.success('Support request recorded')
          }}
        >
          <div className="field-row">
            <label>
              <span>Subject</span>
              <input required placeholder="Short summary" />
            </label>
            <label>
              <span>Category</span>
              <select required defaultValue="">
                <option value="" disabled>
                  Select category
                </option>
                <option>Technical issue</option>
                <option>Registration</option>
                <option>Floor plan</option>
                <option>Suggestion</option>
              </select>
            </label>
          </div>
          <label>
            <span>Related expo</span>
            <select>
              <option>Not event-specific</option>
              <option>Global Tech Nexus 2027</option>
              <option>Sustainable Build Asia</option>
            </select>
          </label>
          <label>
            <span>Description</span>
            <textarea rows="7" required placeholder="Describe what happened or what you need." />
          </label>
          <div className="field-row">
            <label>
              <span>Optional rating</span>
              <select>
                <option>No rating</option>
                <option>5 — Excellent</option>
                <option>4 — Good</option>
                <option>3 — Neutral</option>
                <option>2 — Poor</option>
                <option>1 — Very poor</option>
              </select>
            </label>
            <label>
              <span>Attachment</span>
              <input type="file" />
            </label>
          </div>
          <Button type="submit" size="lg">
            Submit request
          </Button>
        </form>
      )}
    </div>
  )
}

export function SettingsPage({ company = false }) {
  const [saved, setSaved] = useState(false)
  const currentUser = useAppStore((state) => state.currentUser)
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={company ? 'Public exhibitor presence' : 'Account preferences'}
        title={company ? 'Company profile' : 'Settings'}
        description={
          company
            ? 'Manage the information and consent preferences visible on your public profile.'
            : 'Update your profile, notification preferences, password workflow, and interface choices.'
        }
      />
      <DemoDataNote />
      <form
        className="settings-layout"
        onSubmit={(e) => {
          e.preventDefault()
          setSaved(true)
          toast.success('Preferences saved locally')
        }}
      >
        <nav>
          <button type="button" className="is-active">
            <UserRound />
            Profile
          </button>
          <button type="button">
            <Bell />
            Notifications
          </button>
          <button type="button">
            <Settings2 />
            Preferences
          </button>
        </nav>
        <main>
          <section>
            <span className="eyebrow">
              {company ? 'Company information' : 'Profile information'}
            </span>
            <h2>{company ? 'How your company appears' : 'How EventSphere identifies you'}</h2>
            <div className="profile-avatar-row">
              <span>{company ? 'NX' : currentUser?.initials}</span>
              <div>
                <Button type="button" size="sm" variant="secondary">
                  Upload image
                </Button>
                <small>PNG or JPG · up to 3 MB</small>
              </div>
            </div>
            <div className="field-row">
              <label>
                <span>{company ? 'Company name' : 'Full name'}</span>
                <input defaultValue={company ? 'Nexora Systems' : currentUser?.name} />
              </label>
              <label>
                <span>{company ? 'Industry' : 'Email'}</span>
                <input defaultValue={company ? 'Enterprise Technology' : currentUser?.email} />
              </label>
            </div>
            {company && (
              <>
                <label>
                  <span>Company description</span>
                  <textarea
                    rows="5"
                    defaultValue="Secure operational intelligence for complex, fast-moving organizations."
                  />
                </label>
                <div className="field-row">
                  <label>
                    <span>Website</span>
                    <input defaultValue="https://example.test" />
                  </label>
                  <label>
                    <span>Public contact email</span>
                    <input defaultValue="hello@example.test" />
                  </label>
                </div>
                <label className="checkbox-label">
                  <input type="checkbox" defaultChecked />
                  <span>Allow authenticated attendees to send inquiries through EventSphere.</span>
                </label>
              </>
            )}
          </section>
          <section>
            <span className="eyebrow">Notifications</span>
            <h2>Choose the updates that matter</h2>
            {[
              'Application and registration decisions',
              'Event and schedule changes',
              'New messages and inquiries',
              'Session reminders',
            ].map((label) => (
              <label className="switch-row" key={label}>
                <span>
                  <strong>{label}</strong>
                  <small>Delivered in the notification center</small>
                </span>
                <input type="checkbox" defaultChecked />
                <i />
              </label>
            ))}
          </section>
          <section>
            <span className="eyebrow">Security</span>
            <h2>Password and active session</h2>
            <p>
              Password changes are handed to the backend through a dedicated authenticated endpoint.
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => toast.info('Password change form opened')}
            >
              Change password
            </Button>
          </section>
          <footer>
            <span>{saved ? 'Saved just now' : 'Changes are not yet saved'}</span>
            <Button type="submit">Save preferences</Button>
          </footer>
        </main>
      </form>
    </div>
  )
}
