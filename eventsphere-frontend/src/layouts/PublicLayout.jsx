import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, NavLink } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { AnimatedOutlet } from '../components/motion/MotionSystem'
import { ThemeToggle } from '../components/ThemeToggle'
import { useAppStore } from '../stores/useAppStore'

const links = [
  ['Expos', '/events'],
  ['Exhibitors', '/exhibitors'],
  ['About', '/about'],
  ['Contact', '/contact'],
]

export function PublicLayout() {
  const currentUser = useAppStore((state) => state.currentUser)
  const dashboard = ['admin', 'attendee', 'exhibitor'].includes(currentUser?.role)
    ? `/${currentUser.role}/dashboard`
    : null
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 28)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <div className="public-shell">
      <header className={`public-nav ${scrolled ? 'public-nav--scrolled' : ''}`}>
        <Brand />
        <nav
          className={open ? 'public-nav__links is-open' : 'public-nav__links'}
          aria-label="Primary navigation"
        >
          {links.map(([label, to]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
          {dashboard ? (
            <Link className="mobile-nav-auth" to={dashboard} onClick={() => setOpen(false)}>My dashboard</Link>
          ) : <>
            <Link className="mobile-nav-auth" to="/login" onClick={() => setOpen(false)}>Log in</Link>
            <Link className="mobile-nav-auth" to="/register" onClick={() => setOpen(false)}>Create account</Link>
          </>}
        </nav>
        <div className="public-nav__actions">
          <ThemeToggle />
          {dashboard ? <Link className="button button--primary button--sm hide-mobile" to={dashboard}>My dashboard</Link> : <>
            <Link className="button button--ghost button--sm hide-mobile" to="/login">Log in</Link>
            <Link className="button button--primary button--sm hide-mobile" to="/register">Get started</Link>
          </>}
          <button
            type="button"
            className="icon-button nav-toggle"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
            aria-expanded={open}
          >
            <AnimatePresence mode="wait" initial={false}>
              {open ? (
                <motion.span
                  key="close"
                  initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                >
                  <X size={20} />
                </motion.span>
              ) : (
                <motion.span
                  key="menu"
                  initial={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -45, scale: 0.7 }}
                >
                  <Menu size={20} />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </header>
      <main>
        <AnimatedOutlet />
      </main>
      <footer className="public-footer">
        <div className="public-footer__brand">
          <Brand />
          <p>One intelligent operating system for exhibitions, expos, and industry events.</p>
        </div>
        <div>
          <h3>Platform</h3>
          <Link to="/events">Explore expos</Link>
          <Link to="/exhibitors">Exhibitors</Link>
          <Link to="/register">Create account</Link>
        </div>
        <div>
          <h3>Company</h3>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/faq">FAQ</Link>
        </div>
        <div>
          <h3>Legal</h3>
          <Link to="/privacy-policy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
        <div className="public-footer__bottom">
          <span>© EventSphere Management</span>
          <span>Connecting exhibitions and people</span>
        </div>
      </footer>
    </div>
  )
}
