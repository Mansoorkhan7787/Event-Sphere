import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck, MessageSquare, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Link, useLocation } from 'react-router-dom'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState, PageHeader } from '../../components/ui'
import { useAppStore } from '../../stores/useAppStore'

export function MessagesPage() {
  const currentUser = useAppStore((state) => state.currentUser)
  const location = useLocation()
  const client = useQueryClient()
  const [selected, setSelected] = useState(location.state?.conversationId || '')
  const [recipient, setRecipient] = useState('')
  const [draft, setDraft] = useState('')
  const conversations = useQuery({
    queryKey: ['conversations'],
    queryFn: () => apiClient.get('/conversations'),
  })
  const recipients = useQuery({
    queryKey: ['conversation-recipients'],
    queryFn: () => apiClient.get('/conversations/recipients'),
  })
  const rows = conversations.data?.data || []
  const activeId = selected || rows[0]?.id
  const active = rows.find((item) => item.id === activeId)
  const messages = useQuery({
    queryKey: ['conversations', activeId, 'messages'],
    queryFn: () => apiClient.get(`/conversations/${activeId}/messages`),
    enabled: Boolean(activeId),
  })
  const create = useMutation({
    mutationFn: () => apiClient.post('/conversations', { participantId: recipient }),
    onSuccess: (result) => {
      setSelected(result.data.id)
      setRecipient('')
      client.invalidateQueries({ queryKey: ['conversations'] })
    },
    onError: (error) => toast.error(error.message),
  })
  const send = useMutation({
    mutationFn: (content) => apiClient.post(`/conversations/${activeId}/messages`, { content }),
    onSuccess: () => {
      setDraft('')
      client.invalidateQueries({ queryKey: ['conversations'] })
    },
    onError: (error) => toast.error(error.message),
  })
  const otherPerson = (conversation) =>
    conversation.participants?.find((person) => person.id !== currentUser?.id)
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Communication"
        title="Messages"
        description="Contact organizers or eligible participants."
      />
      <section className="messages-shell">
        <aside>
          <div className="messages-sidebar-heading">
            <div>
              <strong>Conversations</strong>
              <p>Your messages in one place</p>
            </div>
            <MessageSquare size={19} />
          </div>
          <div className="messages-search">
            <label>
              <span>Start a conversation</span>
              <select value={recipient} onChange={(event) => setRecipient(event.target.value)}>
                <option value="">Choose a participant</option>
                {recipients.data?.data?.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.fullName} ({person.role})
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              size="sm"
              disabled={!recipient}
              loading={create.isPending}
              onClick={() => create.mutate()}
            >
              Start
            </Button>
          </div>
          {recipients.isError && <p>Could not load participants.</p>}
          <div className="conversation-list">
            {!conversations.isLoading && !conversations.isError && !rows.length && (
              <p className="messages-list-empty">
                No conversations yet. Choose a participant above to get started.
              </p>
            )}
            {conversations.isError && (
              <p className="messages-list-empty">Could not load conversations. Please try again.</p>
            )}
            {rows.map((conversation) => {
              const other = otherPerson(conversation)
              return (
                <button
                  type="button"
                  key={conversation.id}
                  className={activeId === conversation.id ? 'is-active' : ''}
                  onClick={() => setSelected(conversation.id)}
                >
                  <span className="avatar">
                    {(other?.fullName || 'ES').slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <strong>{other?.fullName || 'Conversation'}</strong>
                    <small>{other?.role}</small>
                  </div>
                </button>
              )
            })}
          </div>
        </aside>
        {active ? (
          <main>
            <header>
              <div>
                <strong>{otherPerson(active)?.fullName || 'Conversation'}</strong>
                <small>{otherPerson(active)?.role}</small>
              </div>
            </header>
            <div className="message-thread">
              {messages.data?.data?.map((message) => (
                <div
                  className={
                    message.senderId === currentUser?.id ? 'message message--mine' : 'message'
                  }
                  key={message.id}
                >
                  <p>{message.content}</p>
                  <span>{new Date(message.createdAt).toLocaleString()}</span>
                </div>
              ))}
              {messages.isError && <p>Could not load messages.</p>}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                if (draft.trim()) send.mutate(draft.trim())
              }}
            >
              <input
                value={draft}
                maxLength={5000}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Write a message"
                aria-label="Message"
              />
              <button
                className="send-button"
                type="submit"
                disabled={send.isPending || !draft.trim()}
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </form>
          </main>
        ) : (
          <div className="messages-welcome">
            <span>
              <MessageSquare size={25} />
            </span>
            <h2>Start a conversation</h2>
            <p>
              Connect with event organizers and participants. Choose a contact to begin, or select
              an existing conversation.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

function adminNotificationTarget(item) {
  const id = item.relatedEntityId && encodeURIComponent(String(item.relatedEntityId))
  if (item.type === 'applicationSubmitted' || item.relatedEntityType === 'ExhibitorApplication')
    return { to: id ? `/admin/applications/${id}` : '/admin/applications' }
  if (item.type === 'accountRegistered') {
    const role = item.relatedEntityType === 'ExhibitorAccount' ? 'exhibitors'
      : item.relatedEntityType === 'AttendeeAccount' ? 'attendees'
        : /exhibitor/i.test(item.message || '') ? 'exhibitors'
          : /attendee/i.test(item.message || '') ? 'attendees' : null
    return role ? { to: `/admin/${role}${id ? `?accountId=${id}` : ''}` } : null
  }
  if (item.type === 'message' || item.relatedEntityType === 'Conversation')
    return { to: '/admin/messages', state: id ? { conversationId: item.relatedEntityId } : undefined }
  return null
}

export function NotificationsPage() {
  const client = useQueryClient()
  const location = useLocation()
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ['notifications', 'list', filter, page],
    queryFn: () => apiClient.get('/notifications', { params: { page, limit: 20, filter } }),
  })
  const notifications = query.data?.data || []
  const read = useMutation({
    mutationFn: (id) => apiClient.patch(`/notifications/${id}/read`),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (error) => toast.error(error.message),
  })
  const readAll = useMutation({
    mutationFn: () => apiClient.patch('/notifications/read-all'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (error) => toast.error(error.message),
  })
  const pagination = query.data?.pagination
  const chooseFilter = (value) => {
    setFilter(value)
    setPage(1)
  }
  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="Your messages, application updates and reminders."
        actions={
          <Button variant="secondary" onClick={() => readAll.mutate()} loading={readAll.isPending}>
            <CheckCheck size={16} /> Mark all read
          </Button>
        }
      />
      <div className="notification-layout">
        <aside>
          <button
            type="button"
            className={filter === 'all' ? 'is-active' : ''}
            onClick={() => chooseFilter('all')}
          >
            All {filter === 'all' && pagination && <span>{pagination.total}</span>}
          </button>
          <button
            type="button"
            className={filter === 'unread' ? 'is-active' : ''}
            onClick={() => chooseFilter('unread')}
          >
            Unread {pagination && <span>{pagination.unreadCount}</span>}
          </button>
        </aside>
        <main>
          {notifications.map((item) => {
            const target = location.pathname.startsWith('/admin/') ? adminNotificationTarget(item) : null
            const content = <><div className="notification-icon"><Bell /></div><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small>{target && <span className="notification-open__hint">View details →</span>}</div></>
            return (
            <article key={item.id} className={item.isRead ? '' : 'is-unread'}>
              {target ? <Link className="notification-open" to={target.to} state={target.state} onClick={() => { if (!item.isRead) read.mutate(item.id) }}>{content}</Link> : <div className="notification-open">{content}</div>}
                {!item.isRead && (
                  <Button size="sm" variant="ghost" onClick={() => read.mutate(item.id)}>
                    Mark read
                  </Button>
                )}
            </article>
          )})}
          {query.isError ? (
            <EmptyState title="Unable to load notifications" description={query.error.message} />
          ) : query.isLoading ? (
            <p role="status">Loading notifications...</p>
          ) : (
            !notifications.length && (
              <EmptyState
                icon={Bell}
                title="No notifications on this page"
                description="Updates will appear here."
              />
            )
          )}
          {pagination && (pagination.pages > 1 || page > 1) && (
            <div className="notification-pagination">
              <Button
                type="button"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <span>
                Page {page} of {Math.max(pagination.pages, 1)}
              </span>
              <Button
                type="button"
                variant="secondary"
                disabled={page >= pagination.pages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
